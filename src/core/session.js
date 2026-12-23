'use strict';

// A session keeps in-progress answers by exercise and mode, separate from saved progress.
function createPracticeSession(data, { state, completed }) {
  const rules = typeof module !== 'undefined' && module.exports ? require('../construction-practice.js') : Construction;
  const examplesById = new Map(data.examples.map(q => [q.id, q]));
  const attempts = new Map(), selections = new Map(), listeningPicks = new Map();
  let selected = null, answerResult = null, course;
  const getQ = () => examplesById.get(state.current);
  const usingLists = () => state.mode === 'select';
  const listening = () => state.mode === 'listen';
  const getCourse = () => course;
  const navigation = (q = getQ()) => rules.coursePosition(course, q);
  const firstUnfinished = lessons => lessons.find(q => !completed.has(q.id));

  function refreshCourse(preferredId, restart = false) {
    course = rules.practiceCourse(data, state);
    const { matching } = course;
    if (preferredId && matching.includes(examplesById.get(preferredId))) return preferredId;
    if (restart && matching.length) return matching[0].id;
    if (matching.length && !matching.includes(getQ())) return (firstUnfinished(matching) ?? matching[0]).id;
  }

  function startRound(random) {
    const seed = 1 + Math.floor(Math.random() * 0xffffffff);
    state.shuffleSeed = !random ? 0 : seed === state.shuffleSeed ? (seed % 0xffffffff) + 1 : seed;
    clearAnswers();
  }

  const predicateHints = new Map();
  function showPredicateHint(q = getQ()) {
    if (q.level === 1) return true;
    if (!predicateHints.has(q.id)) predicateHints.set(q.id, Math.random() < 0.5);
    return predicateHints.get(q.id);
  }

  function clearAnswers() {
    predicateHints.clear();
    attempts.clear();
    selections.clear();
    listeningPicks.clear();
    selected = answerResult = null;
  }

  function choose(id) {
    if (!examplesById.has(id)) return false;
    state.current = id;
    selected = answerResult = null;
    return true;
  }
  function reset() {
    const answers = listening() ? listeningPicks : usingLists() ? selections : attempts;
    answers.delete(state.current);
    selected = answerResult = null;
  }
  const picks = () => selections.get(state.current) ?? {};
  const attempt = () => attempts.get(state.current) ?? [];
  const listeningPick = () => listeningPicks.get(state.current);
  function enabledTargets() {
    return rules.enabledTargets(getQ(), usingLists() ? Object.keys(picks()) : attempt());
  }
  function targetAllowed(target) { return target === '' || enabledTargets().includes(target); }
  function changeChoice(role, value) {
    if (!usingLists() || !enabledTargets().includes(role)) return false;
    const values = picks();
    if (value === undefined) delete values[role];
    else values[role] = value;
    selections.set(state.current, values);
    answerResult = null;
    return true;
  }
  function pickPicture(id) {
    listeningPicks.set(state.current, id);
    answerResult = null;
  }
  function selectCard(index) { selected = index; }
  function moveCard(index, target) {
    if (!targetAllowed(target)) return false;
    attempts.set(state.current, rules.place(getQ(), attempt(), index, target));
    selected = answerResult = null;
    return true;
  }
  function wrongTargets() {
    if (answerResult !== false || listening()) return [];
    const q = getQ();
    if (!usingLists()) return rules.wrongCardTargets(q, attempt());
    const values = picks();
    return rules.targetsFor(q).filter(target => !rules.choiceMatches(q, values, target));
  }
  function checkAnswer() {
    const q = getQ();
    const wasCorrect = answerResult === true;
    answerResult = listening() ? listeningPick() === q.id :
      usingLists() ? rules.choicesCorrect(q, picks()) : rules.isCorrect(q, attempt());
    const firstCompletion = answerResult && !completed.has(q.id);
    if (answerResult) {
      completed.add(q.id);
      state.mistakes = state.mistakes.filter(id => id !== q.id);
    } else if (!state.mistakes.includes(q.id)) state.mistakes.push(q.id);
    return { firstCompletion, becameCorrect: answerResult && !wasCorrect };
  }

  return { data, state, completed, examplesById, getQ, usingLists, listening, getCourse, navigation,
    firstUnfinished, showPredicateHint, refreshCourse, startRound, clearAnswers, choose, reset, picks, attempt, listeningPick, enabledTargets,
    targetAllowed, changeChoice, pickPicture, selectCard, moveCard, wrongTargets, checkAnswer,
    get selected() { return selected; }, get answerResult() { return answerResult; } };
}
if (typeof module !== 'undefined' && module.exports) module.exports = { createPracticeSession };
