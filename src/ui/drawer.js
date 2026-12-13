'use strict';

function createLessonDrawer({ $, esc, session, levelGuides, choose, save, applyFilters, maybeOpenLevelGuide }) {
  const { data: DATA, state, completed, getCourse, navigation, firstUnfinished } = session;
  const sceneThemes = [{ id: 'all', label: 'すべての場面' }, ...DATA.themes];
  function synchronizeFilters() {
    $('levelChoices').querySelector(`input[value="${state.level}"]`).checked = true;
    $('level2Size').hidden = state.level !== 2;
    $('level2Size').querySelector(state.extraLevel2 ? '[value="extra"]' : '[value="standard"]').checked = true;
    $('levelMenuLabel').textContent = 'レベル' + state.level.toLocaleString('ja-JP-u-nu-fullwide') +
      (state.level === 2 ? (state.extraLevel2 ? '（たっぷり）' : '（標準）') : '');
    $('courseOrder').querySelector(state.shuffleSeed ? '[value="random"]' : '[value="ordered"]').checked = true;
  }
  function completionCount(lessons) {
    return lessons.filter(q => completed.has(q.id)).length;
  }
  function renderCourse({ setIndex }) {
    const { mini, byTheme, sets } = getCourse();
    $('unfinishedOnly').checked = state.unfinishedOnly;
    $('miniView').checked = mini;
    $('courseTheme').innerHTML = sceneThemes.map(theme => {
      const items = byTheme.get(theme.id);
      if (state.group === 'tense-pictures' && !items.length) return '';
      const count = items.length ? `${completionCount(items)}/${items.length}問` : '0問';
      return `<button type="button" data-theme="${esc(theme.id)}" aria-pressed="${theme.id === state.sceneTheme}">${esc(theme.label)}（${count}）</button>`;
    }).join('');
    $('themeMenuLabel').textContent = sceneThemes.find(theme => theme.id === state.sceneTheme).label;
    const setName = i => 'ミニセット' + (i + 1).toLocaleString('ja-JP-u-nu-fullwide');
    $('setMenu').disabled = !mini || !sets.length;
    $('setMenuLabel').textContent = !mini ? 'ミニセット' : sets.length ? setName(setIndex) : '該当するミニセットなし';
    $('courseSet').innerHTML = sets.map((set, i) =>
      `<button type="button" data-set-index="${i}" aria-pressed="${i === setIndex}">${setName(i)}（${completionCount(set)}/${set.length}問）</button>`
    ).join('');
  }
  // The position slider is visible even when the full lesson list is closed.
  function renderPosition({ lessons, index }) {
    const { matching } = getCourse();
    $('reshuffle').hidden = !state.shuffleSeed || matching.length < 2 || matching.at(-1).id !== state.current;
    const bar = $('examplePosition');
    bar.max = Math.max(1, lessons.length);
    bar.value = Math.max(1, index + 1);
    bar.disabled = lessons.length < 2;
    showPosition(index + 1, lessons.length);
  }
  function showPosition(position, total) {
    const bar = $('examplePosition');
    const remaining = total - position;
    const lesson = navigation().lessons[position - 1];
    const review = lesson?.level < state.level ? `レベル${lesson.level}の復習　` : '';
    $('examplePositionText').textContent = position ? `${review}残り ${remaining} 問` : '';
    const description = position ? `${review}${total}問中${position}問目（残り${remaining}問）` : '表示する例文はありません';
    bar.setAttribute('aria-valuetext', description);
    bar.title = description;
  }
  $('examplePosition').addEventListener('input', ({ target }) => {
    showPosition(target.valueAsNumber, Number(target.max));
  });
  $('examplePosition').addEventListener('change', ({ target }) => {
    const lesson = navigation().lessons[target.valueAsNumber - 1];
    if (lesson && lesson.id !== state.current) choose(lesson.id);
  });
  function updateLessonScrollbar() {
    const list = $('lessons');
    list.classList.toggle('list-fits', list.clientHeight > 0 && list.scrollHeight <= list.clientHeight);
  }
  function listedLessons(lessons) {
    return Construction.listedLessons(lessons, state.unfinishedOnly, completed);
  }
  function renderNav({ lessons }) {
    const listed = listedLessons(lessons);
    let emptyMessage = 'この組み合わせの問題はありません。ほかの場面かレベルをえらんでね。';
    if (state.unfinishedOnly && getCourse().matching.length) {
      emptyMessage = getCourse().mini ? 'このミニセットには、未クリアの問題はありません。' : 'この範囲には、未クリアの問題はありません。';
    }
    $('lessons').innerHTML = listed.length ? listed.map((q, i) => {
      const heading = q.unit && q.unit !== listed[i - 1]?.unit
        ? `<h3 class="lesson-unit">${esc(DATA.units[q.unit])}</h3>` : '';
      const reviewMark = q.needsReview ? ' <span class="muted">［要見直し］</span>' : '';
      const review = q.level < state.level ? '<span class="muted">復習 ・ </span>' : '';
      return `${heading}<button data-lesson="${esc(q.id)}" aria-current="${state.current === q.id}">${completed.has(q.id) ? '✓ ' : ''}${review}${esc(q.ja)}${reviewMark}</button>`;
    }).join('') : `<p class="muted">${emptyMessage}</p>`;
    updateLessonScrollbar();
  }
  $('levelChoices').innerHTML = DATA.levels.map(level => `
    <label>
      <input type="radio" name="level" value="${level.id}" aria-labelledby="levelName-${level.id}" aria-describedby="levelSummary-${level.id}">
      <span>
        <strong class="level-choice-name" id="levelName-${level.id}">${esc(level.label)}</strong>
        <span class="level-choice-summary" id="levelSummary-${level.id}">${esc(levelGuides[level.id].summary)}</span>
      </span>
    </label>`).join('');
  $('levels').addEventListener('change', ({ target }) => {
    if (target.name === 'level') state.level = Number(target.value);
    else state.extraLevel2 = target.value === 'extra';
    state.group = 'all';
    applyFilters(null, true);
  });
  function changeOrder(random) {
    session.startRound(random);
    applyFilters(null, true);
  }
  $('courseOrder').addEventListener('change', event => changeOrder(event.target.value === 'random'));
  $('reshuffle').addEventListener('click', () => changeOrder(true));
  $('unfinishedOnly').addEventListener('change', event => {
    state.unfinishedOnly = event.target.checked;
    save();
    renderNav(navigation());
  });
  $('miniView').addEventListener('change', event => {
    state.courseView = event.target.checked ? 'mini' : 'all';
    applyFilters();
  });
  $('courseTheme').addEventListener('click', event => {
    const choice = event.target.closest('[data-theme]');
    if (!choice) return;
    state.sceneTheme = choice.dataset.theme;
    $('courseTheme').hidePopover();
    $('themeMenu').focus({ preventScroll: true });
    applyFilters(null, true);
  });
  $('courseSet').addEventListener('click', event => {
    const choice = event.target.closest('[data-set-index]');
    if (!choice) return;
    const set = getCourse().sets[Number(choice.dataset.setIndex)];
    $('courseSet').hidePopover();
    $('setMenu').focus({ preventScroll: true });
    choose((state.unfinishedOnly ? firstUnfinished(set) ?? set[0] : set[0]).id);
  });
  const lessonDrawer = $('lessonDrawer');
  function renderDrawer(position) {
    if (!lessonDrawer.open) return;
    position ??= navigation();
    synchronizeFilters();
    renderCourse(position);
    renderNav(position);
  }
  for (const element of [$('openMenu'), lessonDrawer]) {
    element.addEventListener('contextmenu', event => event.preventDefault());
  }
  for (const trigger of lessonDrawer.querySelectorAll('.cascade-trigger')) {
    const panel = trigger.popoverTargetElement;
    function positionPanel() {
      const button = trigger.getBoundingClientRect();
      panel.style.setProperty('--menu-left', (button.right + 4) + 'px');
      panel.style.setProperty('--menu-top', Math.max(6, Math.min(button.top, innerHeight - 320)) + 'px');
    }
    panel.addEventListener('beforetoggle', event => {
      if (event.newState === 'open') positionPanel();
    });
    function repositionIfOpen() {
      if (panel.matches(':popover-open')) positionPanel();
    }
    window.addEventListener('resize', repositionIfOpen);
    lessonDrawer.addEventListener('scroll', repositionIfOpen, true);
    lessonDrawer.addEventListener('animationend', repositionIfOpen);
    trigger.addEventListener('keydown', event => {
      if (event.key !== 'ArrowRight') return;
      event.preventDefault();
      panel.showPopover();
      panel.querySelector('input:checked, [aria-pressed="true"]').focus();
    });
    panel.addEventListener('keydown', event => {
      if (event.key !== 'ArrowLeft') return;
      event.preventDefault();
      panel.hidePopover();
      trigger.focus();
    });
  }
  new ResizeObserver(updateLessonScrollbar).observe($('lessons'));
  let menuOpenedByPointer = false;
  $('openMenu').addEventListener('click', event => {
    menuOpenedByPointer = Boolean(event.pointerType) || event.detail > 0;
    if (menuOpenedByPointer) event.currentTarget.blur();
    lessonDrawer.showModal();
    renderDrawer();
    $('openMenu').setAttribute('aria-expanded', 'true');
    $('lessons').querySelector('[aria-current="true"]')?.scrollIntoView({ block: 'nearest' });
  });
  $('closeMenu').addEventListener('click', () => lessonDrawer.close());
  lessonDrawer.addEventListener('close', () => {
    if (lessonDrawer.open) return;
    lessonDrawer.querySelector('.cascade-panel:popover-open')?.hidePopover();
    const trigger = $('openMenu');
    trigger.setAttribute('aria-expanded', 'false');
    if (menuOpenedByPointer && document.activeElement === trigger) trigger.blur();
    maybeOpenLevelGuide();
  });
  lessonDrawer.addEventListener('click', event => {
    if (event.target !== lessonDrawer) return;
    const bounds = lessonDrawer.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
        event.clientY < bounds.top || event.clientY > bounds.bottom) lessonDrawer.close();
  });

  $('lessons').addEventListener('click', event => {
    const button = event.target.closest('button[data-lesson]');
    if (!button || button.disabled) return;
    lessonDrawer.close();
    choose(button.dataset.lesson);
  });
  return { renderDrawer, renderPosition };
}
