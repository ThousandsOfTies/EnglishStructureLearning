'use strict';

function createExerciseView({ $, esc, session, layout, artwork, speech, result, renderPicture }) {
  const { data: DATA, state, examplesById, getQ, usingLists, listening, picks, attempt, enabledTargets, targetAllowed } = session;
  const { practiceParts, renderPartGroups, seatTitle } = layout;
  const { illustratedScene, visualKey } = artwork;
  const { speak, stopSpeech, hasSpeech } = speech;
  const { renderResult, renderSlotFeedback } = result;
  const listeningSets = new Map();
  const { cancelDrag, suppressCardClick, isDragging } = enableCardDragging({ targetAllowed, moveCard, stopSpeech });

  const seatSlot = `<div class="slot seat" title="${seatTitle}">空席</div>`;

  function poolCardHTML(card, i) {
    return `<button class="card ${session.selected === i ? 'selected' : ''}" data-card="${i}" aria-pressed="${session.selected === i}">${esc(card.text)}</button>`;
  }
  function renderActivity(q) {
    if (!listeningSets.has(q.id)) listeningSets.set(q.id, Construction.listeningChoices(q, DATA.examples, visualKey));
    const options = listeningSets.get(q.id);
    const pick = session.listeningPick();
    $('choiceActivity').innerHTML =
      `<div class="listen-controls"><button data-hear="normal" ${hasSpeech ? '' : 'disabled'}>🔊 聞く</button>
      <button data-hear="slow" ${hasSpeech ? '' : 'disabled'}>🐢 ゆっくり聞く</button></div>` +
      (hasSpeech ? '' : '<p>このブラウザーは音声の読み上げに対応していません。</p>') +
      '<div class="listen-grid">' + options.map((item, i) => {
        const content = illustratedScene(item) + (session.answerResult ? `<span lang="en">${esc(item.en)}</span>` : '');
        return `<button class="activity-option" data-option="${esc(item.id)}" aria-pressed="${item.id === pick}"${session.answerResult ? '' : ` aria-label="絵 ${i + 1}"`}>${content}</button>`;
      }).join('') + '</div>';
  }
  function renderExercise(updateResult = true) {
    cancelDrag();
    const q = getQ();
    const pictureMode = usingLists();
    const activity = listening();
    $('japanese').textContent = q.ja;
    $('japanese').parentElement.hidden = pictureMode;
    $('modeSwitcher').hidden = false;
    $('selectMode').setAttribute('aria-pressed', pictureMode);
    $('pictureScene').hidden = !pictureMode && !(q.image && q.group === 'tense-pictures');
    $('cardsMode').setAttribute('aria-pressed', state.mode === 'cards');
    $('listenMode').setAttribute('aria-pressed', activity);
    $('pool').hidden = activity || pictureMode;
    $('slots').parentElement.hidden = activity;
    $('choiceActivity').hidden = !activity;
    if (activity) {
      $('japanese').parentElement.hidden = true;
      $('pictureScene').hidden = true;
      renderActivity(q);
      renderResult(q);
      return;
    }
    const targets = Construction.targetsFor(q).map((id, index) => ({
      id, index, role: Construction.targetRole(q, id),
      en: q.practiceFormat === 'slots' ? q.slots[id].en : q.blocks[id]?.[1],
    }));
    const visibleTargets = targets.filter(({ role, id }) => role !== '疑問主部２' || Construction.usesTarget(q, id));
    const parts = practiceParts(visibleTargets, q);
    const enabled = new Set(enabledTargets());
    if (pictureMode) {
      renderPictureChoices(q, parts, enabled);
    } else {
      const cards = Construction.cardsFor(q), placements = attempt();
      renderCardPool(q, cards, placements);
      renderCardSlots(q, cards, placements, parts, enabled);
    }
    if (!$('pictureScene').hidden) renderPicture(q);
    if (updateResult) renderResult(q);
    else renderSlotFeedback();
  }
  function renderCardPool(q, cards, placements) {
    const remaining = Construction.cardPoolIndices(q, cards).filter(i => !placements[i]);
    const emptyPool = '使わない欄は空欄のまま。';
    $('pool').innerHTML = `<div class="pool-cards">${remaining.map(i => poolCardHTML(cards[i], i)).join('') || `<span class="muted">${emptyPool}</span>`}</div>`;
  }
  function renderPictureChoices(q, targets, enabled) {
    const values = picks();
    $('slots').innerHTML = renderPartGroups(targets, ({ id, role, label, seat }) => {
      if (seat) return seatSlot;
      const prompt = role === 'question-marker' || role.startsWith('疑問主部＝') ? '疑問主部１' : label;
      const selectable = enabled.has(id);
      const used = Construction.usesTarget(q, id);
      const selectedValue = values[id];
      const choices = used ? Construction.choicesFor(DATA, q, id) : [];
      return `
      <select class="slot list-choice${used ? '' : ' unused-choice'}${selectedValue ? '' : ' placeholder'}" id="choice-${esc(id)}"
        data-choice="${esc(id)}" data-role="${esc(role)}" aria-label="${esc(prompt)}" ${selectable ? '' : 'disabled'}>
        <option value="__unanswered__" ${selectedValue === undefined ? 'selected' : ''}>${esc(prompt)}${used ? 'を選んでね' : ''}</option>
        ${choices.map(text => `<option value="${esc(text)}" ${selectedValue === text ? 'selected' : ''}>${esc(Construction.choiceLabel(q, id, text))}</option>`).join('')}
      </select>`;
    });
  }
  function renderCardSlots(active, cards, placements, targets, enabled) {
    $('slots').innerHTML = renderPartGroups(targets, ({ id: target, role, label, index, seat }) => {
      if (seat) return seatSlot;
      const i = placements.indexOf(target);
      const used = Construction.usesTarget(active, target);
      const slotName = active.practiceFormat === 'modifiers' && role !== 'support' ? `${index + 1}. ${label}` : label;
      const card = cards[i];
      const contents = card?.text;
      const accessibleLabel = contents ? `${slotName}：${contents}` : `${slotName}に置く`;
      const cardState = contents ? ` data-card="${i}" aria-pressed="${session.selected === i}"` : '';
      return `<button type="button" class="slot card-slot${used ? '' : ' unused-choice'}${contents ? ' card' : ''}${session.selected === i ? ' selected' : ''}"
        data-drop="${esc(target)}" data-target="${esc(target)}" data-role="${esc(role)}"${cardState}
        ${enabled.has(target) ? '' : 'disabled'} aria-label="${esc(accessibleLabel)}">${esc(contents || slotName)}</button>`;
    });
  }

  // Keep the native selects in place so Safari can finish dismissing its picker.
  $('slots').addEventListener('change', event => {
    const choice = event.target;
    const hadFeedback = session.answerResult !== null;
    const value = choice.value === '__unanswered__' ? undefined : choice.value;
    if (!session.changeChoice(choice.dataset.choice, value)) return;
    stopSpeech();
    const values = picks();
    const enabled = enabledTargets();
    for (const select of $('slots').querySelectorAll('[data-choice]')) {
      const id = select.dataset.choice;
      select.disabled = !enabled.includes(id);
      select.classList.toggle('placeholder', !values[id]);
    }
    if (hadFeedback) renderResult(getQ());
  });
  function moveCard(index, target, focusSelector = `[data-card="${index}"]`) {
    if (!session.moveCard(index, target)) return;
    stopSpeech();
    renderExercise();
    document.querySelector(focusSelector)?.focus({ preventScroll: true });
  }
  $('choiceActivity').addEventListener('click', event => {
    const button = event.target.closest('button'); if (!button || button.disabled) return;
    if (button.dataset.hear) { speak(getQ().en, button.dataset.hear); return; }
    if (button.hasAttribute('data-option')) {
      if (session.answerResult) {
        if (hasSpeech) speak(examplesById.get(button.dataset.option).en, 'normal');
      } else {
        session.pickPicture(button.dataset.option);
        for (const option of $('choiceActivity').querySelectorAll('[data-option]')) option.setAttribute('aria-pressed', option === button);
        renderResult(getQ());
      }
      return;
    }
  });
  function clickCard(event) {
    const button = event.target.closest('button'); if (!button || button.disabled) return;
    if (button.hasAttribute('data-card') && suppressCardClick(event)) {
      event.preventDefault(); return;
    }
    const i = Number(button.dataset.card);
    if (button.hasAttribute('data-target') && session.selected !== null && i !== session.selected) {
      moveCard(session.selected, button.dataset.target, `[data-target="${button.dataset.target}"]`);
      return;
    }
    if (button.hasAttribute('data-card')) {
      if (session.selected === i) { moveCard(i, ''); return; }
      session.selectCard(i);
      renderExercise(false);
      document.querySelector(`[data-card="${i}"]`)?.focus({ preventScroll: true }); return;
    }
  }
  $('pool').addEventListener('click', clickCard);
  $('slots').addEventListener('click', clickCard);
  $('reset').addEventListener('click', () => {
    stopSpeech();
    session.reset();
    renderExercise();
  });
  function showAnswer() {
    const q = getQ();
    if (listening()) renderActivity(q);
    renderResult(q);
  }
  return { renderExercise, showAnswer, isDragging };
}
