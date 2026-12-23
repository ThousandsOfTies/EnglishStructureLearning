'use strict';

function createExerciseView({ $, esc, session, layout, artwork, speech, result, renderPicture }) {
  const { data: DATA, state, examplesById, getQ, usingLists, listening, picks, attempt, enabledTargets, targetAllowed } = session;
  const { practiceParts, renderPartGroups, seatTitle } = layout;
  const { illustratedScene, visualKey } = artwork;
  const { speak, stopSpeech, hasSpeech } = speech;
  const { renderResult, renderSlotFeedback } = result;
  const { cancelDrag, suppressCardClick, isDragging } = enableCardDragging({ targetAllowed, moveCard, stopSpeech });
  const choiceMenu = createOptionMenu({
    $, id: 'choiceMenu', triggers: $('slots'), render: renderChoiceOptions, select: selectChoiceValue,
  });

  const seatSlot = `<div class="slot seat" title="${seatTitle}">空席</div>`;

  function poolCardHTML(card, i) {
    return `<button class="card ${session.selected === i ? 'selected' : ''}" data-card="${i}" aria-pressed="${session.selected === i}">${esc(Construction.partLabel(getQ(), card.role, card.text, session.showPredicateHint()))}</button>`;
  }
  function renderActivity(q) {
    const options = Construction.listeningChoices(q, DATA.examples, visualKey);
    const pick = session.listeningPick();
    $('choiceActivity').innerHTML =
      `<div class="listen-controls"><button data-hear="normal" ${hasSpeech ? '' : 'disabled'}>🔊 聞く</button>
      <button data-hear="slow" ${hasSpeech ? '' : 'disabled'}>🐢 ゆっくり聞く</button></div>` +
      `<div id="listenStatus" class="speech-status" role="status">${hasSpeech ? esc(speech.status) :
        'このブラウザーでは音声を再生できません。上のボタンで別の練習をえらんでね。'}</div>` +
      '<div class="listen-grid">' + options.map((item, i) => {
        const content = illustratedScene(item) + (session.answerResult ? `<span lang="en">${esc(item.en)}</span>` : '');
        return `<button class="activity-option" data-option="${esc(item.id)}" aria-pressed="${item.id === pick}"${session.answerResult ? '' : ` aria-label="絵 ${i + 1}"`}>${content}</button>`;
      }).join('') + '</div>';
  }
  function renderExercise(updateResult = true) {
    choiceMenu.close();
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
    if (pictureMode) {
      renderPictureChoices(q);
    } else {
      const enabled = new Set(enabledTargets());
      const cards = Construction.cardsFor(q), placements = attempt();
      renderCardPool(q, cards, placements);
      renderCardSlots(q, cards, placements, visibleParts(q, enabled), enabled);
    }
    if (!$('pictureScene').hidden) renderPicture(q);
    if (updateResult) renderResult(q);
    else renderSlotFeedback();
  }
  function visibleParts(q, enabled) {
    const targets = Construction.targetsFor(q).map((id, index) => ({
      id, index, role: Construction.targetRole(q, id),
      en: q.practiceFormat === 'slots' ? q.slots[id].en : q.blocks[id]?.[1],
    }));
    return practiceParts(targets.filter(({ role, id }) => {
      if (role === '疑問主部２') return Construction.usesTarget(q, id);
      // An extra modifier box (ever) would give away Have before it is chosen.
      if (usingLists() && role === '頻度') return enabled.has(id) || Object.hasOwn(picks(), id);
      return true;
    }), q);
  }
  function renderCardPool(q, cards, placements) {
    const remaining = Construction.cardPoolIndices(q, cards).filter(i => !placements[i]);
    const emptyPool = '使わない欄は空欄のまま。';
    $('pool').innerHTML = `<div class="pool-cards">${remaining.map(i => poolCardHTML(cards[i], i)).join('') || `<span class="muted">${emptyPool}</span>`}</div>`;
  }
  function choiceMeta(q, id, role, label) {
    const prompt = role === 'question-marker' || role.startsWith('疑問主部＝') ? '疑問主部１' : label;
    return { prompt };
  }
  function renderPictureChoices(q) {
    const enabled = new Set(enabledTargets());
    const targets = visibleParts(q, enabled);
    const values = picks();
    $('slots').innerHTML = renderPartGroups(targets, ({ id, role, label, seat }) => {
      if (seat) return seatSlot;
      const { prompt } = choiceMeta(q, id, role, label);
      const selectable = enabled.has(id);
      // Yesterday and a blank time slot must look alike until the tense is chosen.
      const hideTimeHint = q.level === 2 && role === 'time' && !values.support;
      const used = hideTimeHint || Construction.usesTarget(q, id);
      const selectedValue = values[id];
      const display = selectedValue !== undefined ? Construction.choiceLabel(q, id, selectedValue, session.showPredicateHint(q)) : prompt;
      const accessibleLabel = selectedValue !== undefined ? `${prompt}：${display}` : prompt;
      return `
      <button type="button" class="slot list-choice${used ? '' : ' unused-choice'}${selectedValue ? '' : ' placeholder'}" id="choice-${esc(id)}"
        data-choice="${esc(id)}" data-role="${esc(role)}" data-prompt="${esc(prompt)}"
        aria-haspopup="listbox" aria-expanded="false" aria-controls="choiceMenu" aria-label="${esc(accessibleLabel)}"
        ${selectable ? '' : 'disabled'}><span class="list-choice-label">${esc(display)}</span></button>`;
    });
  }
  function renderChoiceOptions(trigger, menu) {
    const id = trigger.dataset.choice;
    if (!usingLists() || !targetAllowed(id)) return;
    const q = getQ();
    const prompt = trigger.dataset.prompt || trigger.getAttribute('aria-label') || '';
    const selectedValue = picks()[id];
    const choices = Construction.usesTarget(q, id) ? Construction.choicesFor(DATA, q, id) : [];
    menu.setAttribute('aria-label', prompt);
    return `
      <button type="button" class="choice-option choice-option-clear" role="option"
        data-choice-value="__unanswered__" aria-selected="${selectedValue === undefined}">${esc(prompt)}</button>
      ${choices.map(text => `<button type="button" class="choice-option" role="option"
        data-choice-value="${esc(text)}" aria-selected="${selectedValue === text}">${esc(Construction.choiceLabel(q, id, text, session.showPredicateHint(q)))}</button>`).join('')}`;
  }
  function selectChoiceValue(trigger, option) {
    const role = trigger.dataset.choice;
    const q = getQ();
    const hadFeedback = session.answerResult !== null;
    const value = option.dataset.choiceValue;
    const nextValue = value === '__unanswered__' ? undefined : value;
    if (!session.changeChoice(role, nextValue)) return;
    stopSpeech();
    renderPictureChoices(q);
    if (hadFeedback) renderResult(q);
    return $('choice-' + role);
  }
  function renderCardSlots(active, cards, placements, targets, enabled) {
    $('slots').innerHTML = renderPartGroups(targets, ({ id: target, role, label, index, seat }) => {
      if (seat) return seatSlot;
      const i = placements.indexOf(target);
      const used = Construction.usesTarget(active, target);
      const slotName = active.practiceFormat === 'modifiers' && role !== 'support' ? `${index + 1}. ${label}` : label;
      const card = cards[i];
      const contents = card ? Construction.partLabel(getQ(), card.role, card.text, session.showPredicateHint()) : undefined;
      const accessibleLabel = contents ? `${slotName}：${contents}` : `${slotName}に置く`;
      const cardState = contents ? ` data-card="${i}" aria-pressed="${session.selected === i}"` : '';
      return `<button type="button" class="slot card-slot${used ? '' : ' unused-choice'}${contents ? ' card' : ''}${session.selected === i ? ' selected' : ''}"
        data-drop="${esc(target)}" data-target="${esc(target)}" data-role="${esc(role)}"${cardState}
        ${enabled.has(target) ? '' : 'disabled'} aria-label="${esc(accessibleLabel)}">${esc(contents || slotName)}</button>`;
    });
  }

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
