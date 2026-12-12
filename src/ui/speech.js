'use strict';

function voiceName(name) {
  return name.split(/\s+[-–—]\s+/)[0]
    .replace(/^(?:Microsoft|Apple|Google)\s+/i, '')
    .replace(/\s*\([^)]*\)/g, '')
    .replace(/\s+(?:Online|Desktop|Natural|Neural|Enhanced|Premium)\b/gi, '')
    .replace(/^(?:US\s+)?English(?:\s+(?:US|United States))?$/i, '')
    .trim() || '標準';
}

function cardIndexAtPoint(rects, x, y, verticalTolerance = 48) {
  if (!rects.length) return -1;
  const top = Math.min(...rects.map(r => r.top)) - verticalTolerance;
  const bottom = Math.max(...rects.map(r => r.bottom)) + verticalTolerance;
  if (y < top || y > bottom) return -1;
  let nearest = 0, bestDistance = Infinity;
  for (let i = 0; i < rects.length; i++) {
    const r = rects[i];
    if (x >= r.left && x <= r.right) return i;
    const distance = x < r.left ? r.left - x : x - r.right;
    if (distance < bestDistance) {
      bestDistance = distance;
      nearest = i;
    }
  }
  return nearest;
}

function createSpeech({ $, getQ, listening, answered, onStorageError }) {
  const SPEED_KEY = 'construction-workshop-speech-speed-v1';
  const speechRates = { normal: 1, slow: .6 };
  const VOICE_KEY = 'sentence-workshop-voice-v1';
  let savedVoice = '';
  try { savedVoice = JSON.parse(localStorage.getItem(VOICE_KEY))?.voiceURI || ''; }
  catch (error) { if (error.name !== 'SyntaxError') onStorageError(); }
  let speechSpeed = 'normal', speechRun = 0;
  let speechStatus = '';
  let speechRange = null;
  let suppressClickUntil = 0;
  let activeUtterance = null;
  let feedbackAudio, feedbackSoundEnd = 0;
  try {
    const savedSpeed = localStorage.getItem(SPEED_KEY);
    if (Object.hasOwn(speechRates, savedSpeed)) speechSpeed = savedSpeed;
  }
  catch { onStorageError(); }
  const hasSpeech = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  function setSpeechStatus(text) {
    speechStatus = text;
    const status = $('speechStatus');
    if (status) status.textContent = text;
  }
  let highlightTimers = [];
  function cancelHighlightTimers() {
    highlightTimers.forEach(clearTimeout);
    highlightTimers = [];
  }
  function clearHighlight() {
    cancelHighlightTimers();
    document.querySelector('.answer-part.speaking')?.classList.remove('speaking');
  }
  function stopSpeech() {
    clearHighlight();
    speechRun++;
    activeUtterance = null;
    if (hasSpeech) {
      setSpeechStatus('');
      // Avoid calling cancel() when idle; WebKit/iPadOS Safari can drop the next speak().
      if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel();
    }
  }
  async function playSuccessSound() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    try {
      const audio = feedbackAudio ??= new AudioContext();
      if (audio.state !== 'running') await audio.resume();
      const now = audio.currentTime;
      if (audio.state !== 'running' || now < feedbackSoundEnd) return;

      const tone = audio.createOscillator();
      const envelope = audio.createGain();
      tone.connect(envelope);
      envelope.connect(audio.destination);

      const frequencies = [523.25, 659.25];
      const start = now + 0.01;
      const noteSpacing = 0.115;
      const noteLength = 0.108;
      frequencies.forEach((frequency, index) => {
        const onset = start + index * noteSpacing;
        tone.frequency.setValueAtTime(frequency, onset);
        envelope.gain.setValueAtTime(0, onset);
        envelope.gain.linearRampToValueAtTime(0.10, onset + 0.016);
        envelope.gain.linearRampToValueAtTime(0, onset + noteLength);
      });
      feedbackSoundEnd = start + noteSpacing + noteLength;
      tone.onended = () => {
        tone.disconnect();
        envelope.disconnect();
      };
      tone.start(start);
      tone.stop(feedbackSoundEnd);
    } catch {
      // Grading still works when the browser cannot play audio.
    }
  }
  function englishVoices() {
    return Construction.readingVoices(hasSpeech ? speechSynthesis.getVoices() : [], savedVoice);
  }
  function populateVoices() {
    const picker = $('voice');
    if (!picker) return;
    const { voices, preferred, onlyNovelty } = englishVoices();
    const options = new Map();
    for (const voice of voices) {
      const label = voiceName(voice.name);
      if (!options.has(label) || voice === preferred) options.set(label, voice.voiceURI);
    }
    picker.replaceChildren(...(options.size ? [...options].map(([label, uri]) => new Option(label, uri)) : [new Option(onlyNovelty ? '通常の米国英語音声なし' : '自動', '')]));
    picker.disabled = !preferred;
    if (preferred) picker.value = preferred.voiceURI;
  }
  $('result').addEventListener('change', event => {
    if (event.target.id !== 'voice') return;
    stopSpeech();
    savedVoice = event.target.value;
    try { localStorage.setItem(VOICE_KEY, JSON.stringify({ voiceURI: savedVoice })); } catch { onStorageError(); }
  });
  function clearSpeechRange() {
    if (!speechRange) return;
    const { row, cards, pointerId, frame } = speechRange;
    speechRange = null;
    cancelAnimationFrame(frame);
    cards.forEach(card => card.classList.remove('range-selected'));
    if (row.hasPointerCapture(pointerId)) row.releasePointerCapture(pointerId);
  }
  function rangeCardAt(cards, x, y, verticalTolerance = 48) {
    const direct = document.elementFromPoint(x, y)?.closest('.answer-part');
    const hit = cards.indexOf(direct);
    if (hit >= 0) return hit;
    return cardIndexAtPoint(cards.map(card => card.getBoundingClientRect()), x, y, verticalTolerance);
  }
  function markRange(end) {
    const { cards, start } = speechRange;
    if (end < 0 || end === speechRange.end) return;
    speechRange.end = end;
    cards.forEach((card, i) => card.classList.toggle('range-selected', i >= Math.min(start, end) && i <= Math.max(start, end)));
  }
  // Let a held finger reach the rest of a horizontally scrolling sentence.
  function scrollSpeechRange() {
    if (!speechRange) return;
    const { row, cards, x, y } = speechRange;
    speechRange.frame = 0;
    const rect = row.getBoundingClientRect();
    if (y < rect.top - 48 || y > rect.bottom + 48) return;
    const step = Math.max(0, x - rect.right + 25) - Math.max(0, rect.left + 25 - x);
    const before = row.scrollLeft;
    row.scrollLeft += Math.max(-12, Math.min(12, step));
    if (row.scrollLeft === before) return;
    markRange(rangeCardAt(cards, x, y));
    speechRange.frame = requestAnimationFrame(scrollSpeechRange);
  }
  $('result').addEventListener('pointerdown', event => {
    const row = event.target.closest('.spoken');
    if (!hasSpeech || !row || speechRange || !event.isPrimary || event.button !== 0) return;
    const cards = [...row.querySelectorAll('.answer-part')];
    if (!cards.length) return;
    let start = cards.indexOf(event.target.closest('.spoken > .answer-part'));
    if (start < 0) {
      const rects = cards.map(card => card.getBoundingClientRect());
      if (event.clientX < rects[0].left || event.clientX > rects.at(-1).right) return;
      start = cardIndexAtPoint(rects, event.clientX, event.clientY, 12);
      if (start < 0) return;
    }
    speechRange = { row, cards, start, end: -1, pointerId: event.pointerId, startX: event.clientX, frame: 0 };
    // Capture on the row so release stays paired with pointerdown; click suppression below prevents iPadOS Safari from replaying the first card.
    try { row.setPointerCapture(event.pointerId); } catch { /* ignore if pointer cannot be captured */ }
    markRange(start);
  });
  document.addEventListener('pointermove', event => {
    if (speechRange?.pointerId !== event.pointerId) return;
    speechRange.x = event.clientX;
    speechRange.y = event.clientY;
    markRange(rangeCardAt(speechRange.cards, event.clientX, event.clientY));
    if (!speechRange.frame && Math.abs(event.clientX - speechRange.startX) > 6) scrollSpeechRange();
  });
  document.addEventListener('pointerup', event => {
    if (speechRange?.pointerId !== event.pointerId) return;
    const { row, cards, start, end: lastEnd } = speechRange;
    const hit = rangeCardAt(cards, event.clientX, event.clientY);
    const end = hit >= 0 ? hit : lastEnd;
    clearSpeechRange();
    // Suppress the synthetic click that iPadOS Safari may dispatch on the starting button after release.
    suppressClickUntil = Date.now() + 500;
    if (end < 0) return;
    const parts = cards.slice(Math.min(start, end), Math.max(start, end) + 1)
      .filter(card => card.hasAttribute('data-speak-part'));
    if (!parts.length) return;
    const text = parts.length > 1 && parts.length === row.querySelectorAll('[data-speak-part]').length ? getQ().en
      : parts.map(part => part.querySelector('[lang="en"]').textContent).join(' ');
    speak(text, undefined, parts);
  });
  function suppressPartClick(event) {
    return event.detail !== 0 && Date.now() < suppressClickUntil;
  }
  for (const type of ['pointercancel', 'lostpointercapture']) {
    document.addEventListener(type, event => {
      if (event.pointerId === speechRange?.pointerId) clearSpeechRange();
    });
  }
  window.addEventListener('blur', clearSpeechRange);
  function speak(text, exerciseRate, selectedParts) {
    if ((!answered() && !listening()) || !hasSpeech || !text) return;
    stopSpeech();
    const run = speechRun;
    const { preferred: voice, onlyNovelty } = englishVoices();
    if (onlyNovelty) {
      setSpeechStatus('端末で米国英語の通常の読み上げ音声を追加してください。');
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text); // Never derive speech from the internal question marker.
    activeUtterance = utterance;
    if (voice) utterance.voice = voice;
    utterance.lang = 'en-US'; utterance.rate = speechRates[exerciseRate || speechSpeed];
    if (speechSynthesis.paused) speechSynthesis.resume();
    const parts = selectedParts ?? (text === getQ().en && answered() ? [...document.querySelectorAll('.answer-part[data-speak-part]')] : []);
    let offset = 0;
    const starts = parts.map(part => {
      const start = offset;
      offset += part.querySelector('[lang="en"]').textContent.length + 1;
      return start;
    });
    let highlighted = -1;
    const mark = i => {
      if (run !== speechRun || i <= highlighted || !parts[i]) return;
      parts[highlighted]?.classList.remove('speaking');
      parts[i].classList.add('speaking');
      highlighted = i;
    };
    let measured = false;
    utterance.onstart = () => {
      if (run !== speechRun) return;
      mark(0);
      if (!measured && !highlightTimers.length) {
        // Allow time for the voice to deliver its first word boundaries.
        highlightTimers = starts.slice(1).map((start, i) => setTimeout(() => {
          if (!measured) mark(i + 1);
        }, 300 + start * 66 / utterance.rate));
      }
    };
    utterance.onboundary = event => {
      if (run !== speechRun || event.name !== 'word' || !Number.isInteger(event.charIndex) ||
          event.charIndex < 0 || event.charIndex >= text.length) return;
      if (!measured && event.charIndex > 0) {
        measured = true;
        cancelHighlightTimers();
      }
      mark(starts.findLastIndex(start => start <= event.charIndex));
    };
    const finish = message => {
      if (run !== speechRun) return;
      activeUtterance = null;
      clearHighlight();
      setSpeechStatus(message);
      speechRun++;
    };
    utterance.onend = () => finish('');
    utterance.onerror = event => finish(['canceled', 'interrupted'].includes(event.error) ? '' : '音声エラー');
    try { speechSynthesis.speak(utterance); } catch { finish('音声エラー'); }
  }
  if (hasSpeech) speechSynthesis.addEventListener('voiceschanged', populateVoices);
  function speakAtSpeed(speed) {
    speechSpeed = speed;
    speak(getQ().en);
    try { localStorage.setItem(SPEED_KEY, speed); } catch { onStorageError(); }
  }
  return { speak, speakAtSpeed, stopSpeech, hasSpeech, populateVoices, clearSpeechRange, suppressPartClick, playSuccessSound,
    get status() { return speechStatus; } };
}
if (typeof module !== 'undefined' && module.exports) module.exports = { voiceName, cardIndexAtPoint };
