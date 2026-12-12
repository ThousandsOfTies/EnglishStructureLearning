'use strict';

function createResultView({ $, esc, session, labelParts, speech }) {
  const { getQ, listening } = session;
  const { speak, hasSpeech, clearSpeechRange } = speech;
  const speedLabels = { normal: '普通に読む', slow: 'ゆっくり読む' };
  const speedMenu = $('speechSpeedMenu');
  let lastClosedSpeedAt = 0;

  function closeSpeedMenu() {
    if (speedMenu.matches(':popover-open')) speedMenu.hidePopover();
    $('speechSpeedToggle')?.setAttribute('aria-expanded', 'false');
  }
  function positionSpeedMenu(trigger) {
    const margin = 8, gap = 6;
    const rect = trigger.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom - gap - margin;
    const spaceAbove = rect.top - gap - margin;
    const placeBelow = spaceBelow >= spaceAbove;
    const maxHeight = Math.max(120, placeBelow ? spaceBelow : spaceAbove);
    speedMenu.style.setProperty('--choice-max-height', `${Math.floor(maxHeight)}px`);
    const menuRect = speedMenu.getBoundingClientRect();
    const visibleHeight = Math.min(menuRect.height, maxHeight);
    const top = placeBelow ? rect.bottom + gap : Math.max(margin, rect.top - gap - visibleHeight);
    const left = Math.max(margin, Math.min(rect.right - menuRect.width, window.innerWidth - menuRect.width - margin));
    speedMenu.style.setProperty('--choice-left', `${Math.round(left)}px`);
    speedMenu.style.setProperty('--choice-top', `${Math.round(top)}px`);
  }
  function openSpeedMenu(trigger) {
    if (!hasSpeech || trigger.disabled) return;
    if (speedMenu.matches(':popover-open')) {
      closeSpeedMenu();
      return;
    }
    if (Date.now() - lastClosedSpeedAt < 250) {
      lastClosedSpeedAt = 0;
      return;
    }
    speedMenu.innerHTML = Object.entries(speedLabels).map(([speed, label]) => `
      <button type="button" class="choice-option" role="option" data-speed-option="${speed}"
        aria-selected="${speech.speed === speed}">${label}</button>`).join('');
    trigger.setAttribute('aria-expanded', 'true');
    speedMenu.showPopover();
    positionSpeedMenu(trigger);
    speedMenu.querySelector('[aria-selected="true"]')?.focus({ preventScroll: true });
  }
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
    closeSpeedMenu();
    clearSpeechRange();
    if (!listening()) renderSlotFeedback();
    $('feedback').innerHTML = answerResult === false ?  `<div class="feedback">${listening() ? 'もう一度えらんでみよう。' : 'もう少し。点線の欄を見直してみよう。'}</div>` : '';
    $('answerHint').hidden = answerResult !== null;
    if (!answerResult) {
      $('result').replaceChildren();
      return;
    }
    const parts = labelParts(Construction.cardsFor(q).map((card, index) => ({ ...card, index })), q);
    const speedLabel = speedLabels[speech.speed] || speedLabels.normal;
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
          <div class="speech-controls">
            <div class="speech-split" role="group" aria-label="英文の読み上げ">
              <button type="button" id="speakSentence" class="speech-main" ${hasSpeech ? '' : 'disabled'}>${esc(speedLabel)}</button>
              <button type="button" id="speechSpeedToggle" class="speech-speed-toggle" aria-haspopup="listbox" aria-expanded="false" aria-controls="speechSpeedMenu" aria-label="読み上げの速さをえらぶ" ${hasSpeech ? '' : 'disabled'}></button>
            </div>
            <span class="speech-status" id="speechStatus" role="status">${hasSpeech ? esc(speech.status) : '音声非対応'}</span>
          </div>
        </div>
        ${q.base && q.level >= 3 ? `<p class="muted"><span class="result-explanation">もとの文 </span><span lang="en">${esc(q.base)}</span></p>` : ''}
        ${q.note ? `<p class="result-explanation">${esc(q.note)}</p>` : ''}
      </div>`;
  }

  speedMenu.addEventListener('toggle', event => {
    if (event.newState === 'closed') {
      lastClosedSpeedAt = Date.now();
      $('speechSpeedToggle')?.setAttribute('aria-expanded', 'false');
    }
  });
  speedMenu.addEventListener('click', event => {
    const option = event.target.closest('[data-speed-option]');
    if (!option) return;
    const speed = option.dataset.speedOption;
    closeSpeedMenu();
    speech.setSpeed(speed);
    const main = $('speakSentence');
    if (main) main.textContent = speedLabels[speed] || speedLabels.normal;
    main?.focus({ preventScroll: true });
  });
  speedMenu.addEventListener('keydown', event => {
    const options = [...speedMenu.querySelectorAll('.choice-option')];
    if (!options.length) return;
    const currentIndex = options.indexOf(document.activeElement);
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      options[(currentIndex + step + options.length) % options.length].focus();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      closeSpeedMenu();
      $('speechSpeedToggle')?.focus({ preventScroll: true });
    }
  });
  function repositionSpeedMenu() {
    const trigger = $('speechSpeedToggle');
    if (trigger && speedMenu.matches(':popover-open')) positionSpeedMenu(trigger);
  }
  window.addEventListener('resize', repositionSpeedMenu);
  $('practicePane').addEventListener('scroll', repositionSpeedMenu, { passive: true });

  $('result').addEventListener('click', event => {
    const button = event.target.closest('button'); if (!button || button.disabled) return;
    if (button.hasAttribute('data-speak-part')) {
      if (speech.suppressPartClick(event)) { event.preventDefault(); return; }
      speak(Construction.cardsFor(getQ())[Number(button.dataset.speakPart)]?.en, undefined, [button]);
      return;
    }
    if (button.id === 'speakSentence') { speech.speakAtSpeed(speech.speed); return; }
    if (button.id === 'speechSpeedToggle') { openSpeedMenu(button); }
  });
  return { renderResult, renderSlotFeedback };
}
