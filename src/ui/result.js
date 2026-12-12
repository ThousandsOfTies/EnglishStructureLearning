'use strict';

function createResultView({ $, esc, session, labelParts, speech }) {
  const { getQ, listening } = session;
  const { speak, hasSpeech, clearSpeechRange, populateVoices } = speech;
  function renderSlotFeedback() {
    const wrong = session.wrongTargets();
    for (const slot of $('slots').querySelectorAll('.slot')) {
      const invalid = wrong.includes(slot.dataset.choice ?? slot.dataset.target);
      slot.classList.toggle('wrong', invalid);
      if (invalid) slot.setAttribute('aria-invalid', 'true');
      else slot.removeAttribute('aria-invalid');
    }
  }
  function renderResult(q) {
    const { answerResult } = session;
    clearSpeechRange();
    if (!listening()) renderSlotFeedback();
    $('feedback').innerHTML = answerResult === false ?  `<div class="feedback">${listening() ? 'もう一度えらんでみよう。' : 'もう少し。点線の欄を見直してみよう。'}</div>` : '';
    $('answerHint').hidden = answerResult !== null;
    if (!answerResult) {
      $('result').replaceChildren();
      return;
    }
    const parts = labelParts(Construction.cardsFor(q).map((card, index) => ({ ...card, index })), q);
    $('result').innerHTML = `
      <div class="result">
        <div class="spoken" role="group" aria-label="英文の対訳カード">${parts.map(({ role, en, text, index, label }) => {
          const content = `
            <span class="answer-label">${esc(label)}</span>
            <span class="answer-ja">${esc(text)}</span>`;
          const english = en?.trim();
          return english
            ? `<button type="button" class="answer-part" data-role="${esc(role)}" data-speak-part="${index}" ${hasSpeech ? '' : 'disabled'}>${content}<span lang="en">${esc(english)}</span></button>`
            : `<div class="answer-part japanese-only" data-role="${esc(role)}">${content}</div>`;
        }).join('')}<span class="sentence-ending" lang="en">${q.question ? '?' : '.'}</span></div>
        <div class="result-actions">
          <div class="speech-controls" role="group" aria-label="英文の読み上げ">
            <select id="voice" aria-label="読み上げる声"></select>
            <div class="speech-buttons">
              <button id="speakNormal" data-speed="normal" ${hasSpeech ? '' : 'disabled'}>普通に読む</button>
              <button id="speakSlow" data-speed="slow" ${hasSpeech ? '' : 'disabled'}>ゆっくり読む</button>
              <span class="speech-status" id="speechStatus" role="status">${hasSpeech ? esc(speech.status) : '音声非対応'}</span>
            </div>
          </div>
        </div>
        ${q.base && q.level >= 3 ? `<p class="muted"><span class="result-explanation">もとの文 </span><span lang="en">${esc(q.base)}</span></p>` : ''}
        ${q.note ? `<p class="result-explanation">${esc(q.note)}</p>` : ''}
      </div>`;
    populateVoices();
  }

  $('result').addEventListener('click', event => {
    const button = event.target.closest('button'); if (!button || button.disabled) return;
    if (button.hasAttribute('data-speak-part')) {
      if (speech.suppressPartClick(event)) { event.preventDefault(); return; }
      speak(Construction.cardsFor(getQ())[Number(button.dataset.speakPart)]?.en, undefined, [button]);
      return;
    }
    if (button.dataset.speed) speech.speakAtSpeed(button.dataset.speed);
  });
  return { renderResult, renderSlotFeedback };
}
