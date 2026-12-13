'use strict';

(() => {
  const $ = id => document.getElementById(id);
  const esc = escapeHtml;
  const DATA = JSON.parse($('curriculum').textContent);
  attachIllustrations(DATA.examples, JSON.parse($('illustrations').textContent));
  function onStorageError() {
    $('storageStatus').textContent = ' このブラウザーでは保存できません。開いている間は練習できます。';
  }
  const progress = ConstructionProgress.openProgress(DATA, onStorageError);
  const { state, save } = progress;
  const session = createPracticeSession(DATA, progress);
  const { examplesById, getQ, usingLists, listening, navigation, getCourse } = session;
  const layout = createPartLayout(Construction, examplesById);
  const artwork = createSceneArtwork();
  const speech = createSpeech({ $, getQ, listening, answered: () => session.answerResult, onStorageError });
  const { stopSpeech, playSuccessSound } = speech;
  const { maybeOpenLevelGuide } = createLevelGuide({ $, esc, levels: DATA.levels, examplesById, state, getQ,
    usingLists, save, stopSpeech, ...layout, ...artwork });
  const { renderDrawer, renderPosition } = createLessonDrawer({ $, esc, session, levelGuides,
    choose, save, applyFilters, maybeOpenLevelGuide });
  const result = createResultView({ $, esc, session, labelParts: layout.labelParts, speech });
  const pages = createPageNavigation({ $, session, choose, preparePicture: artwork.preparePicture });
  const exercise = createExerciseView({ $, esc, session, layout, artwork, speech, result, renderPicture: pages.renderPicture });
  enablePageShortcuts({ $, isDragging: exercise.isDragging });
  enableProgressBackup({ $, progress, data: DATA, onImport() {
    session.clearAnswers();
    applyFilters(state.current);
  } });
  window.addEventListener('storage', event => {
    if (event.key !== ConstructionProgress.KEY) return;
    const count = progress.completed.size;
    progress.sync({ reconcile: true });
    if (progress.completed.size !== count) renderDrawer();
  });

  function checkAnswer() {
    const { firstCompletion, becameCorrect } = session.checkAnswer();
    save({ answered: state.current });
    if (firstCompletion) renderDrawer();
    exercise.showAnswer();
    if (becameCorrect) {
      playSuccessSound();
      $('result').scrollIntoView({ block: 'nearest' });
    }
  }
  function choose(id, keepScroll = false) {
    if (!session.choose(id)) return;
    pages.cancelPendingPage();
    const pane = $('practicePane');
    const scrollTop = keepScroll ? pane.scrollTop : 0;
    stopSpeech();
    save();
    render();
    pane.scrollTop = scrollTop;
    if (usingLists() && !document.querySelector('dialog[open]')) {
      $('slots').focus({ preventScroll: true });
    }
  }
  function render() {
    const position = navigation();
    renderPosition(position);
    renderDrawer(position);
    pages.updatePageButtons(position);
    const available = position.lessons.length > 0;
    $('emptyPractice').hidden = available;
    $('emptyPractice').textContent = getCourse().mini
      ? 'この組み合わせの問題はありません。左上のメニューから、場面かレベルをえらんでね。'
      : '左上のメニューから、練習する例文をえらんでね。';
    $('exercise').hidden = !available;
    $('positionRow').hidden = !available;
    $('reset').hidden = !available;
    $('openGuide').hidden = !available;
    if (available) {
      exercise.renderExercise();
      maybeOpenLevelGuide();
    }
    else $('modeSwitcher').hidden = true;
  }
  function applyFilters(preferredId, restart = false) {
    pages.cancelPendingPage();
    const next = session.refreshCourse(preferredId, restart);
    if (next) return choose(next);
    if (!getCourse().matching.length) stopSpeech();
    save();
    render();
  }
  function openCourse() {
    const drill = location.hash === '#tense-pictures';
    progress.switchCourse(drill);
    $('drawerTitle').textContent = drill ? '時制の絵くらべ' : '例文をえらぶ';
    $('levelMenu').hidden = drill;
    $('backToCourse').hidden = !drill;
    applyFilters(state.current);
  }

  $('modeSwitcher').addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button || button.disabled) return;
    state.mode = button.id.replace('Mode', '');
    choose(state.current);
  });
  $('check').addEventListener('click', checkAnswer);
  $('backToCourse').addEventListener('click', () => {
    location.hash = '';
    $('lessonDrawer').close();
  });
  openCourse();
  window.addEventListener('hashchange', openCourse);
})();
