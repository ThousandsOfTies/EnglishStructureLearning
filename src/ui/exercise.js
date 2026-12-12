'use strict';

function createExerciseView({ $, esc, session, layout, artwork, speech, result, renderPicture }) {
  const { data: DATA, state, examplesById, getQ, usingLists, listening, picks, attempt, enabledTargets, targetAllowed } = session;
  const { practiceParts, renderPartGroups, seatTitle } = layout;
  const { illustratedScene, visualKey } = artwork;
  const { speak, stopSpeech, hasSpeech } = speech;
  const { renderResult, renderSlotFeedback } = result;
  const listeningSets = new Map();
  const { cancelDrag, suppressCardClick, isDragging } = enableCardDragging({ targetAllowed, moveCard, stopSpeech });
  const choiceMenu = $('choiceMenu');
  let activeChoiceTrigger = null;
  let lastClosedChoice = { id: null, time: 0 };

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
    closeChoiceMenu();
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
  function choiceMeta(q, id, role, label) {
    const prompt = role === 'question-marker' || role.startsWith('疑問主部＝') ? '疑問主部１' : label;
    return { prompt };
  }
  function renderPictureChoices(q, targets, enabled) {
    const values = picks();
    $('slots').innerHTML = renderPartGroups(targets, ({ id, role, label, seat }) => {
      if (seat) return seatSlot;
      const { prompt } = choiceMeta(q, id, role, label);
      const selectable = enabled.has(id);
      const used = Construction.usesTarget(q, id);
      const selectedValue = values[id];
      const display = selectedValue !== undefined ? Construction.choiceLabel(q, id, selectedValue) : prompt;
      const accessibleLabel = selectedValue !== undefined ? `${prompt}：${display}` : prompt;
      return `
      <button type="button" class="slot list-choice${used ? '' : ' unused-choice'}${selectedValue ? '' : ' placeholder'}" id="choice-${esc(id)}"
        data-choice="${esc(id)}" data-role="${esc(role)}" data-prompt="${esc(prompt)}"
        aria-haspopup="listbox" aria-expanded="false" aria-controls="choiceMenu" aria-label="${esc(accessibleLabel)}"
        ${selectable ? '' : 'disabled'}><span class="list-choice-label">${esc(display)}</span></button>`;
    });
  }
  function closeChoiceMenu() {
    if (choiceMenu.matches(':popover-open')) choiceMenu.hidePopover();
    if (activeChoiceTrigger) {
      activeChoiceTrigger.setAttribute('aria-expanded', 'false');
      activeChoiceTrigger = null;
    }
  }
  function positionChoiceMenu(trigger) {
    const margin = 8, gap = 6;
    const rect = trigger.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom - gap - margin;
    const spaceAbove = rect.top - gap - margin;
    const placeBelow = spaceBelow >= spaceAbove;
    const maxHeight = Math.max(120, placeBelow ? spaceBelow : spaceAbove);
    choiceMenu.style.setProperty('--choice-max-height', `${Math.floor(maxHeight)}px`);
    const menuRect = choiceMenu.getBoundingClientRect();
    const visibleHeight = Math.min(menuRect.height, maxHeight);
    const top = placeBelow
      ? rect.bottom + gap
      : Math.max(margin, rect.top - gap - visibleHeight);
    const left = Math.max(margin, Math.min(rect.left, window.innerWidth - menuRect.width - margin));
    choiceMenu.style.setProperty('--choice-left', `${Math.round(left)}px`);
    choiceMenu.style.setProperty('--choice-top', `${Math.round(top)}px`);
  }
  function openChoiceMenu(trigger) {
    const id = trigger.dataset.choice;
    const q = getQ();
    if (!usingLists() || trigger.disabled || !targetAllowed(id)) return;
    if (activeChoiceTrigger === trigger && choiceMenu.matches(':popover-open')) {
      closeChoiceMenu();
      return;
    }
    if (lastClosedChoice.id === id && Date.now() - lastClosedChoice.time < 250) {
      lastClosedChoice = { id: null, time: 0 };
      return;
    }
    if (activeChoiceTrigger) activeChoiceTrigger.setAttribute('aria-expanded', 'false');
    const prompt = trigger.dataset.prompt || trigger.getAttribute('aria-label') || '';
    const selectedValue = picks()[id];
    const choices = Construction.usesTarget(q, id) ? Construction.choicesFor(DATA, q, id) : [];
    choiceMenu.setAttribute('aria-label', prompt);
    choiceMenu.innerHTML = `
      <button type="button" class="choice-option choice-option-clear" role="option"
        data-choice-value="__unanswered__" aria-selected="${selectedValue === undefined}">${esc(prompt)}</button>
      ${choices.map(text => `<button type="button" class="choice-option" role="option"
        data-choice-value="${esc(text)}" aria-selected="${selectedValue === text}">${esc(Construction.choiceLabel(q, id, text))}</button>`).join('')}`;
    activeChoiceTrigger = trigger;
    trigger.setAttribute('aria-expanded', 'true');
    if (!choiceMenu.matches(':popover-open')) choiceMenu.showPopover();
    positionChoiceMenu(trigger);
    const current = choiceMenu.querySelector('[aria-selected="true"]') || choiceMenu.querySelector('.choice-option');
    current?.focus({ preventScroll: true });
  }
  function selectChoiceValue(value) {
    if (!activeChoiceTrigger) return;
    const trigger = activeChoiceTrigger;
    const role = trigger.dataset.choice;
    const q = getQ();
    const hadFeedback = session.answerResult !== null;
    const nextValue = value === '__unanswered__' ? undefined : value;
    closeChoiceMenu();
    if (!session.changeChoice(role, nextValue)) {
      trigger.focus({ preventScroll: true });
      return;
    }
    stopSpeech();
    const values = picks();
    const enabled = enabledTargets();
    const prompt = trigger.dataset.prompt || '';
    const display = nextValue !== undefined ? Construction.choiceLabel(q, role, nextValue) : prompt;
    trigger.querySelector('.list-choice-label').textContent = display;
    trigger.setAttribute('aria-label', nextValue !== undefined ? `${prompt}：${display}` : prompt);
    for (const button of $('slots').querySelectorAll('[data-choice]')) {
      const id = button.dataset.choice;
      button.disabled = !enabled.includes(id);
      button.classList.toggle('placeholder', !values[id]);
    }
    if (hadFeedback) renderResult(getQ());
    trigger.focus({ preventScroll: true });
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

  choiceMenu.addEventListener('toggle', event => {
    if (event.newState === 'closed' && activeChoiceTrigger) {
      lastClosedChoice = { id: activeChoiceTrigger.dataset.choice, time: Date.now() };
      activeChoiceTrigger.setAttribute('aria-expanded', 'false');
      activeChoiceTrigger = null;
    }
  });
  choiceMenu.addEventListener('click', event => {
    const option = event.target.closest('[data-choice-value]');
    if (!option) return;
    selectChoiceValue(option.dataset.choiceValue);
  });
  choiceMenu.addEventListener('keydown', event => {
    const options = [...choiceMenu.querySelectorAll('.choice-option')];
    if (!options.length) return;
    const currentIndex = options.indexOf(document.activeElement);
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      const next = (currentIndex + step + options.length) % options.length;
      options[next].focus();
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      options[event.key === 'Home' ? 0 : options.length - 1].focus();
    } else if (event.key === 'Escape' || event.key === 'Tab') {
      const trigger = activeChoiceTrigger;
      closeChoiceMenu();
      if (event.key === 'Escape') {
        event.preventDefault();
        trigger?.focus({ preventScroll: true });
      }
    }
  });
  function repositionChoiceMenu() {
    if (activeChoiceTrigger && choiceMenu.matches(':popover-open')) {
      positionChoiceMenu(activeChoiceTrigger);
    }
  }
  window.addEventListener('resize', repositionChoiceMenu);
  $('practicePane').addEventListener('scroll', repositionChoiceMenu, { passive: true });
  $('slots').addEventListener('keydown', event => {
    const trigger = event.target.closest('button[data-choice]');
    if (!trigger || trigger.disabled) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      openChoiceMenu(trigger);
    }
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
    if (button.hasAttribute('data-choice')) {
      openChoiceMenu(button);
      return;
    }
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
