'use strict';

function createResultView({ $, esc, session, labelParts, speech }) {
  const { getQ, listening } = session;
  const { speak, hasSpeech, clearSpeechRange } = speech;
  const { comparisonRows, comparisonParts } = ConstructionComparison;
  const compareDialog = $('compareDialog');
  const sentenceTitle = $('compareTitle').textContent;
  let comparisons = [];

  function pictureComparison(pictures) {
    if (!pictures) return '';
    return `<div class="picture-comparison">${pictures.map(({ file, alt, label, caption }) =>
      `<figure>
        <img src="${esc(file)}" alt="${esc(alt)}" width="860" height="644">
        <figcaption><strong>${esc(label)}</strong>${esc(caption)}</figcaption>
      </figure>`).join('')}</div>`;
  }

  function openComparison() {
    const pictures = getQ().comparisonPictures;
    if (!session.answerResult || !(comparisons.length || pictures)) return;
    speech.stopSpeech();
    $('compareTitle').textContent = pictures ? 'この・それ・あれをくらべる' : sentenceTitle;
    $('compareStatus').textContent = hasSpeech || !comparisons.length ? '' : 'このブラウザーでは音声を再生できません。';
    $('compareRows').innerHTML = comparisons.map((row, index) => {
      const english = comparisonParts(comparisons, row).map(({ text, changed }) =>
        changed ? `<mark>${esc(text)}</mark>` : esc(text)).join('');
      const current = row.id === getQ().id;
      return `<button type="button" data-compare="${index}" aria-current="${current}" ${hasSpeech ? '' : 'disabled'}>
        <span class="muted">${current ? 'この問題　' : ''}${esc(row.ja)}</span>
        <span lang="en">${english}</span></button>`;
    }).join('') + pictureComparison(pictures);
    compareDialog.showModal();
    compareDialog.querySelector('.guide-content').scrollTop = 0;
    $('compareRows').querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'nearest' });
  }
  $('compareRows').addEventListener('click', event => {
    const button = event.target.closest('button[data-compare]');
    if (button) speak(comparisons[button.dataset.compare].en, undefined, []);
  });
  compareDialog.addEventListener('close', () => {
    speech.stopSpeech();
    $('compareRows').replaceChildren();
  });
  const speedLabels = { normal: '普通に読む', slow: 'ゆっくり読む' };
  const speedMenu = createOptionMenu({
    $, id: 'speechSpeedMenu', triggers: $('result'), align: 'right',
    render: () => Object.entries(speedLabels).map(([speed, label]) => `
      <button type="button" class="choice-option" role="option" data-speed-option="${speed}"
        aria-selected="${speech.speed === speed}">${label}</button>`).join(''),
    select(trigger, option) {
      const speed = option.dataset.speedOption;
      speech.setSpeed(speed);
      const main = $('speakSentence');
      if (main) main.textContent = speedLabels[speed] || speedLabels.normal;
      return main;
    },
  });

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
    if (compareDialog.open) compareDialog.close();
    speedMenu.close();
    clearSpeechRange();
    if (!listening()) renderSlotFeedback();
    $('feedback').innerHTML = answerResult === false ?  `<div class="feedback">${listening() ? 'もう一度えらんでみよう。' : 'もう少し。点線の欄を見直してみよう。'}</div>` : '';
    $('answerHint').hidden = answerResult !== null;
    if (!answerResult) {
      $('result').replaceChildren();
      return;
    }
    const parts = labelParts(Construction.answerCardsFor(q).map((card, index) => ({ ...card, index })), q);
    comparisons = comparisonRows(session.data.examples, q);
    const speedLabel = speedLabels[speech.speed] || speedLabels.normal;
    $('result').innerHTML = `
      <div class="result">
        <div class="spoken" role="group" aria-label="英文の対訳カード">${parts.map(({ role, en, text, index, label }) => {
          const content = `
            <span class="answer-label">${esc(label)}</span>
            <span class="answer-ja">${esc(Construction.partLabel(q, role, text, session.showPredicateHint(q)))}</span>`;
          const english = en?.trim();
          if (english) {
            return `<button type="button" class="answer-part" data-role="${esc(role)}" data-speak-part="${index}" ${hasSpeech ? '' : 'disabled'}>${content}<span lang="en">${esc(english)}</span></button>`;
          }
          const cue = renderSilentHint(q, parts, role, text);
          return `<div class="answer-part japanese-only" data-role="${esc(role)}">${content}${cue}</div>`;
        }).join('')}<span class="sentence-ending" lang="en">${q.question ? '?' : '.'}</span></div>
        <div class="result-actions">
          <div class="speech-controls">
            <div class="speech-split" role="group" aria-label="英文の読み上げ">
              <button type="button" id="speakSentence" class="speech-main" ${hasSpeech ? '' : 'disabled'}>${esc(speedLabel)}</button>
              <button type="button" id="speechSpeedToggle" class="speech-speed-toggle" aria-haspopup="listbox" aria-expanded="false" aria-controls="speechSpeedMenu" aria-label="読み上げの速さをえらぶ" ${hasSpeech ? '' : 'disabled'}></button>
            </div>
            ${comparisons.length || q.comparisonPictures ? '<button type="button" id="openCompare" aria-haspopup="dialog" aria-controls="compareDialog">くらべる</button>' : ''}
            <span class="speech-status" id="speechStatus" role="status">${hasSpeech ? esc(speech.status) : '音声非対応'}</span>
          </div>
        </div>
        ${q.base && q.level >= 3 ? `<p class="muted"><span class="result-explanation">もとの文 </span><span lang="en">${esc(q.base)}</span></p>` : ''}
        ${q.note ? `<p class="result-explanation">${esc(q.note)}</p>` : ''}
      </div>`;
  }

  $('result').addEventListener('click', event => {
    const button = event.target.closest('button'); if (!button || button.disabled) return;
    if (button.hasAttribute('data-speak-part')) {
      if (speech.suppressPartClick(event)) { event.preventDefault(); return; }
      speak(Construction.cardsFor(getQ())[Number(button.dataset.speakPart)]?.en, undefined, [button]);
      return;
    }
    if (button.id === 'speakSentence') { speech.speakAtSpeed(speech.speed); return; }
    if (button.id === 'openCompare') openComparison();
  });
  return { renderResult, renderSlotFeedback };
}
