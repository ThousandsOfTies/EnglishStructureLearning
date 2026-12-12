'use strict';

function voiceName(name) {
  return name.split(/\s+[-–—]\s+/)[0]
    .replace(/^(?:Microsoft|Apple|Google)\s+/i, '')
    .replace(/\s*\([^)]*\)/g, '')
    .replace(/\s+(?:Online|Desktop|Natural|Neural|Enhanced|Premium)\b/gi, '')
    .replace(/^(?:US\s+)?English(?:\s+(?:US|United States))?$/i, '')
    .trim() || '標準';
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
    if (hasSpeech) {
      setSpeechStatus('');
      speechSynthesis.cancel();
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
  function rangeCardAt(x, y) {
    const card = document.elementFromPoint(x, y)?.closest('.answer-part');
    return speechRange.cards.indexOf(card);
  }
  function markRange(end) {
    const { cards, start } = speechRange;
    if (end < 0 || end === speechRange.end) return;
    speechRange.end = end;
    cards.forEach((card, i) => card.classList.toggle('range-selected', i >= Math.min(start, end) && i <= Math.max(start, end)));
  }
  // Let a held finger reach the rest of a horizontally scrolling sentence.
  function scrollSpeechRange() {
    const { row, x, y } = speechRange;
    speechRange.frame = 0;
    const rect = row.getBoundingClientRect();
    if (y < rect.top || y > rect.bottom) return;
    const step = Math.max(0, x - rect.right + 25) - Math.max(0, rect.left + 25 - x);
    const before = row.scrollLeft;
    row.scrollLeft += Math.max(-12, Math.min(12, step));
    if (row.scrollLeft === before) return;
    markRange(rangeCardAt(x, y));
    speechRange.frame = requestAnimationFrame(scrollSpeechRange);
  }
  $('result').addEventListener('pointerdown', event => {
    const card = event.target.closest('.spoken > .answer-part');
    if (!hasSpeech || !card || speechRange || !event.isPrimary || event.button !== 0) return;
    const row = card.closest('.spoken');
    const cards = [...row.querySelectorAll('.answer-part')];
    speechRange = { row, cards, start: cards.indexOf(card), pointerId: event.pointerId, startX: event.clientX, frame: 0 };
    // Capture on the row so release produces one range playback, not a second button click.
    row.setPointerCapture(event.pointerId);
    markRange(speechRange.start);
  });
  document.addEventListener('pointermove', event => {
    if (speechRange?.pointerId !== event.pointerId) return;
    speechRange.x = event.clientX;
    speechRange.y = event.clientY;
    markRange(rangeCardAt(event.clientX, event.clientY));
    if (!speechRange.frame && Math.abs(event.clientX - speechRange.startX) > 6) scrollSpeechRange();
  });
  document.addEventListener('pointerup', event => {
    if (speechRange?.pointerId !== event.pointerId) return;
    const { row, cards, start } = speechRange;
    const end = rangeCardAt(event.clientX, event.clientY);
    clearSpeechRange();
    if (end < 0) return;
    const parts = cards.slice(Math.min(start, end), Math.max(start, end) + 1)
      .filter(card => card.hasAttribute('data-speak-part'));
    if (!parts.length) return;
    const text = parts.length > 1 && parts.length === row.querySelectorAll('[data-speak-part]').length ? getQ().en
      : parts.map(part => part.querySelector('[lang="en"]').textContent).join(' ');
    speak(text, undefined, parts);
  });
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
    if (voice) utterance.voice = voice;
    utterance.lang = 'en-US'; utterance.rate = speechRates[exerciseRate || speechSpeed];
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
  return { speak, speakAtSpeed, stopSpeech, hasSpeech, populateVoices, clearSpeechRange, playSuccessSound,
    get status() { return speechStatus; } };
}
if (typeof module !== 'undefined' && module.exports) module.exports = { voiceName };
