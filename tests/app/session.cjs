'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { data, get } = require('./fixtures.cjs');
const { KEY, openProgress, restoreSession, serializeProgress } = require('../../src/core/progress.js');
const { createPracticeSession } = require('../../src/core/session.js');

function start(raw) {
  const session = createPracticeSession(data, restoreSession(data, raw));
  const next = session.refreshCourse();
  if (next) session.choose(next);
  return session;
}

function sharedProgress(initial = null) {
  let saved = JSON.stringify(initial);
  const store = {
    getItem(key) { assert.equal(key, KEY); return saved; },
    setItem(key, value) { assert.equal(key, KEY); saved = value; },
  };
  return () => openProgress(data, () => assert.fail('unexpected storage error'), () => store);
}

test('another tab can navigate and grade without losing completions, guides or the latest answer per exercise', () => {
  const open = sharedProgress();
  const first = open(), second = open();
  const a = createPracticeSession(data, first), b = createPracticeSession(data, second);
  function grade(progress, session, id, correct) {
    session.state.mode = 'listen';
    session.choose(id);
    session.pickPicture(correct ? id : 'intro-flower');
    session.checkAnswer();
    assert.equal(progress.save({ answered: id }), true);
  }
  first.state.seenGuides.push(1);
  grade(first, a, 'intro-swim-i', true);
  second.state.seenGuides.push(2);
  b.choose('intro-student');
  second.save();
  assert.deepEqual(open().snapshot().completed, ['intro-swim-i']);
  assert.deepEqual(open().state.seenGuides, [1, 2]);
  grade(second, b, 'intro-student', false);
  grade(first, a, 'intro-swim-i', false);
  assert.deepEqual(open().state.mistakes, ['intro-student', 'intro-swim-i']);
  grade(second, b, 'intro-swim-i', true);
  a.choose('intro-happy-i');
  first.save();
  assert.deepEqual(open().state.mistakes, ['intro-student']);
  grade(second, b, 'intro-student', true);
  assert.equal(first.sync(), true);
  assert.equal(a.state.current, 'intro-happy-i');
  assert.deepEqual(a.state.mistakes, []);
  assert.deepEqual([...a.completed], ['intro-swim-i', 'intro-student']);
  assert.equal(open().state.current, 'intro-student');
});

test('overlapping writes repair lost check marks without stealing the other tab’s position or repeating writes', () => {
  let text = null, writes = 0;
  const store = { getItem: () => text, setItem(_, value) { text = value; writes++; } };
  const local = openProgress(data, assert.fail, () => store);
  local.completed.add('intro-swim-i');
  local.state.seenGuides.push(1);
  local.save();
  // The other writer read the empty initial snapshot and saved just after us.
  text = JSON.stringify({ ...JSON.parse(text), current: 'intro-student', mode: 'cards',
    completed: ['intro-student'], seenGuides: [2] });
  local.sync({ reconcile: true });
  local.sync({ reconcile: true });
  const saved = JSON.parse(text);
  assert.equal(writes, 2);
  assert.equal(saved.current, 'intro-student');
  assert.equal(saved.mode, 'cards');
  assert.equal(local.state.current, 'intro-swim-i');
  assert.deepEqual(saved.completed, ['intro-swim-i', 'intro-student']);
  assert.deepEqual(saved.seenGuides, [1, 2]);
});

test('normal and picture drill tabs share learning history but resume their own settings', () => {
  const open = sharedProgress({ version: 3, level: 4, current: 'level3-06', mode: 'cards', shuffleSeed: 197 });
  const main = open(), special = open();
  const session = createPracticeSession(data, special);
  special.switchCourse(true);
  session.refreshCourse();
  assert.equal(session.getCourse().matching.length, 40);
  assert.equal(session.getQ().id, 'tense-bicycle');
  assert.equal(session.state.mode, 'select');
  assert.equal(session.state.courseView, 'all');
  assert.equal(session.state.shuffleSeed, 0);
  assert.equal(session.state.group, 'tense-pictures');
  assert.equal(session.state.extraLevel2, true);
  Object.assign(session.state, { current: 'tense-kite-past', mode: 'listen', courseView: 'mini',
    shuffleSeed: 842, sceneTheme: 'theme-play', unfinishedOnly: true });
  session.pickPicture('tense-kite-past');
  session.checkAnswer();
  special.save({ answered: session.state.current });
  assert.equal(open().state.current, 'level3-06');
  main.state.current = 'level3-04';
  main.save();
  special.state.seenGuides.push(2);
  special.save();
  const saved = special.snapshot();
  assert.equal(saved.current, 'level3-04');
  assert.equal(saved.mode, 'cards');
  assert.equal(saved.level, 4);
  assert.equal(saved.shuffleSeed, 197);
  assert.deepEqual(saved.completed, ['tense-kite-past']);
  assert.deepEqual(saved.drill, { current: 'tense-kite-past', mode: 'listen', courseView: 'mini',
    shuffleSeed: 842, sceneTheme: 'theme-play', unfinishedOnly: true, level: 2, extraLevel2: true });
  special.switchCourse(false);
  assert.equal(session.state.current, 'level3-04');
  assert.equal(session.state.group, 'all');
  assert.equal(session.state.mode, 'cards');
  assert.ok(session.completed.has('tense-kite-past'));
  const reopened = open();
  reopened.switchCourse(true);
  assert.deepEqual(reopened.state, { ...saved.drill, group: 'tense-pictures', search: '', seenGuides: [2], mistakes: [] });
  assert.deepEqual(reopened.snapshot(), saved);
});

test('invalid drill values cannot reopen a different level or an empty picture theme', () => {
  const progress = sharedProgress({ version: 3, level: 4, current: 'level3-06',
    drill: { current: 'level3-06', level: 4, sceneTheme: 'nature', mode: 'invalid', shuffleSeed: -1 } })();
  progress.switchCourse(true);
  assert.equal(progress.state.level, 2);
  assert.equal(progress.state.current, 'tense-bicycle');
  assert.equal(progress.state.mode, 'select');
  assert.equal(progress.state.sceneTheme, 'all');
  assert.equal(progress.state.shuffleSeed, 0);
});

test('import keeps local answer outcomes and applies both resume points while keeping the active course', () => {
  const open = sharedProgress({ version: 3, completed: ['intro-swim-i'], mistakes: ['intro-student'], seenGuides: [1] });
  const progress = open(), { state, completed } = progress;
  progress.switchCourse(true);
  const backup = { version: 3, current: 'level3-06', level: 4, mode: 'cards', seenGuides: [3],
    completed: ['intro-student', 'intro-flower'], mistakes: ['intro-swim-i', 'intro-happy-i', 'intro-flower'],
    drill: { current: 'tense-pony', mode: 'listen' } };
  assert.equal(progress.applyBackup(backup), true);
  assert.equal(state.current, 'tense-pony');
  assert.equal(state.group, 'tense-pictures');
  assert.equal(state.mode, 'listen');
  assert.deepEqual([...completed], ['intro-swim-i', 'intro-student', 'intro-flower']);
  assert.deepEqual(state.seenGuides, [1, 3]);
  assert.deepEqual(state.mistakes, ['intro-student', 'intro-happy-i', 'intro-flower']);
  const normal = open();
  assert.equal(normal.state.current, 'level3-06');
  assert.equal(normal.state.mode, 'cards');
  assert.deepEqual(normal.snapshot(), progress.snapshot());
  normal.applyBackup({ version: 3, current: 'intro-happy-i', level: 1 });
  assert.equal(normal.state.current, 'intro-happy-i');
  normal.switchCourse(true);
  assert.equal(normal.state.current, 'tense-pony');
});

test('blocked storage keeps imports and grades in memory, and a later save retries them', () => {
  let stored = null, blocked = true, errors = 0;
  const store = {
    getItem() { return stored; },
    setItem(key, value) { if (blocked) throw new Error('quota'); stored = value; },
  };
  const progress = openProgress(data, () => errors++, () => store);
  assert.equal(progress.applyBackup({ version: 3, current: 'intro-flower', completed: ['intro-flower'],
    mistakes: ['intro-student'] }), false);
  assert.equal(progress.state.current, 'intro-flower');
  assert.ok(progress.completed.has('intro-flower'));
  progress.state.mistakes.push('intro-happy-i');
  assert.equal(progress.save({ answered: 'intro-happy-i' }), false);
  assert.equal(errors, 2);
  blocked = false;
  stored = JSON.stringify({ version: 3, completed: ['intro-swim-i'] });
  assert.equal(progress.save(), true);
  assert.deepEqual(JSON.parse(stored).completed, ['intro-flower', 'intro-swim-i']);
  assert.deepEqual(JSON.parse(stored).mistakes, ['intro-student', 'intro-happy-i']);
});

test('a fresh session opens picture practice and old empty filters recover the open lesson', () => {
  const fresh = start(null);
  assert.equal(fresh.getQ().id, 'intro-swim-i');
  assert.equal(fresh.usingLists(), true);
  assert.equal(fresh.getCourse().mini, true);
  assert.equal(fresh.state.level, 1);
  const empty = start({ version: 2, levels: [], current: 'level3-06' });
  assert.equal(empty.state.level, 4);
  assert.equal(empty.getQ().id, 'level3-06');
  assert.ok(empty.navigation().lessons.includes(empty.getQ()));
});

test('restored exercises survive course filtering when an older record omitted levels', () => {
  for (const current of ['intro-flower', 'build-go-2-past', 'level2-09', 'level3-q-can-ride-2']) {
    const session = start({ version: 2, current, mode: 'reply', completed: [current] });
    assert.equal(session.getQ().id, current);
    assert.equal(session.state.level, get(current).level);
    assert.equal(session.usingLists(), true);
    assert.equal(session.navigation().lessons[session.navigation().index].id, current);
    assert.ok(session.completed.has(current));
  }
  const old = start({ version: 1, current: 'level3-79', levels: [3], mode: 'cards' });
  assert.equal(old.getQ().id, 'level3-79');
  assert.equal(old.state.level, 2);
  assert.equal(old.state.mode, 'cards');
});

test('saved filters, progress and guide history round-trip without transient answers or link filters', () => {
  const current = 'build-go-2-past';
  const session = start({ version: 2, levels: [2, 4, 8], extraLevel2: true, standardLevel2: false,
    sceneTheme: get(current).theme, current, mode: 'listen', courseView: 'all', mistakesOnly: true,
    seenGuides: [1, 2, 2, 9], mistakes: [current, 'gone', current], completed: ['intro-flower', 'gone'] });
  assert.deepEqual(session.state.mistakes, [current]);
  session.pickPicture(current);
  session.checkAnswer();
  session.state.group = 'tense-pictures';
  const record = serializeProgress(session);
  assert.equal(record.version, 3);
  const restored = start(JSON.parse(JSON.stringify(record)));
  assert.equal(restored.getQ().id, current);
  assert.equal(restored.state.level, 2);
  assert.deepEqual(restored.state.seenGuides, [1, 2]);
  assert.deepEqual(restored.state.mistakes, []);
  assert.deepEqual([...restored.completed], ['intro-flower', current]);
  assert.equal(restored.state.extraLevel2, true);
  assert.ok(!Object.hasOwn(record, 'standardLevel2'));
  assert.equal(restored.state.unfinishedOnly, true);
  assert.equal(restored.state.group, 'all');
  assert.equal(restored.state.sceneTheme, get(current).theme);
  assert.equal(restored.state.courseView, 'all');
  assert.equal(restored.listening(), true);
  assert.equal(restored.listeningPick(), undefined);
  assert.equal(restored.answerResult, null);
});

test('storage errors leave practice usable and malformed records fall back to the first lesson', () => {
  let errors = 0;
  const unavailable = openProgress(data, () => errors++, () => { throw new Error('access denied'); });
  unavailable.save();
  assert.equal(errors, 2);
  assert.equal(unavailable.state.current, 'intro-swim-i');
  const writes = [];
  const store = { getItem: () => '{', setItem: (key, value) => writes.push([key, JSON.parse(value)]) };
  const repaired = openProgress(data, () => errors++, () => store);
  repaired.save();
  assert.equal(errors, 2);
  assert.equal(writes[0][0], 'construction-workshop-original-v1');
  assert.deepEqual(writes[0][1], serializeProgress(repaired));
  assert.deepEqual(restoreSession(data, { version: 99, extraLevel2: true, mistakesOnly: true,
    completed: ['intro-flower'], mode: 'listen' }), restoreSession(data, null));
});

test('checking an exercise updates mistakes and first-completion feedback once', () => {
  const session = start();
  const id = session.getQ().id;
  assert.equal(session.changeChoice('predicate', '泳ぐ'), false);
  session.checkAnswer();
  session.checkAnswer();
  assert.deepEqual(session.state.mistakes, [id]);
  assert.deepEqual(session.wrongTargets(), ['S', 'support', 'predicate']);
  for (const [role, word] of [['S', '私'], ['predicate', '泳ぐ'], ['support', 'する']]) {
    assert.equal(session.changeChoice(role, word), true);
  }
  assert.equal(session.answerResult, null);
  assert.deepEqual(session.checkAnswer(), { firstCompletion: true, becameCorrect: true });
  assert.deepEqual(session.checkAnswer(), { firstCompletion: false, becameCorrect: false });
  assert.deepEqual(session.state.mistakes, []);
  session.changeChoice('S', undefined);
  assert.deepEqual(session.enabledTargets(), ['S']);
  session.checkAnswer();
  assert.deepEqual(session.wrongTargets(), ['S']);
  assert.ok(session.completed.has(id));
});

test('switching modes and pages preserves separate attempts and reset affects only the active mode', () => {
  const session = start();
  const id = session.getQ().id;
  session.changeChoice('S', '私');
  session.state.mode = 'cards';
  session.choose(id);
  assert.equal(session.moveCard(1, 'support'), false);
  for (const [i, role] of [[0, 'S'], [2, 'predicate'], [1, 'support']]) assert.ok(session.moveCard(i, role));
  assert.ok(session.checkAnswer().firstCompletion);
  session.selectCard(1);
  session.choose('intro-flower');
  assert.equal(session.selected, null);
  assert.deepEqual(session.attempt(), []);
  session.choose(id);
  assert.deepEqual(session.attempt(), ['S', 'support', 'predicate']);
  session.reset();
  assert.deepEqual(session.attempt(), []);
  session.state.mode = 'listen';
  session.pickPicture('intro-flower');
  session.checkAnswer();
  assert.equal(session.answerResult, false);
  session.pickPicture(id);
  assert.deepEqual(session.checkAnswer(), { firstCompletion: false, becameCorrect: true });
  session.reset();
  assert.equal(session.listeningPick(), undefined);
  assert.deepEqual(session.picks(), { S: '私' });
  assert.ok(session.completed.has(id));
});

test('old checkbox saves prefer the open lesson and fall back to the highest valid level', () => {
  assert.equal(start({ version: 2, levels: [3, 4], current: 'level2-01' }).state.level, 3);
  assert.equal(start({ version: 2, levels: [3, 4, 8] }).state.level, 4);
  assert.equal(start({ version: 2, levels: [2, 4], current: 'build-go-2' }).state.extraLevel2, true);
});

test('a random round resumes on an earlier lesson without changing levels or losing completions', () => {
  const session = start({ version: 3, level: 4, shuffleSeed: 197, completed: ['level3-06'], mistakes: ['level3-01'] });
  const order = session.getCourse().matching;
  const review = order.find(q => q.level === 1);
  session.choose(review.id);
  const saved = serializeProgress(session);
  const resumed = start(saved);
  assert.equal(resumed.state.level, 4);
  assert.equal(resumed.getQ().id, review.id);
  assert.deepEqual(resumed.getCourse().matching, order);
  assert.deepEqual(resumed.navigation(), session.navigation());
  resumed.startRound(true);
  assert.notEqual(resumed.state.shuffleSeed, saved.shuffleSeed);
  assert.equal(resumed.refreshCourse(null, true), resumed.getCourse().matching[0].id);
  resumed.startRound(false);
  resumed.refreshCourse();
  assert.equal(resumed.state.shuffleSeed, 0);
  assert.deepEqual(resumed.getCourse().matching, start({ version: 3, level: 4 }).getCourse().matching);
  assert.deepEqual([...resumed.completed], saved.completed);
  assert.deepEqual(resumed.state.mistakes, saved.mistakes);
});

test('predicate hints are drawn once per question per round after level one', t => {
  const session = start(null);
  const random = t.mock.method(Math, 'random', () => 0.49);
  assert.equal(session.showPredicateHint(get('intro-like-i')), true);
  assert.equal(random.mock.callCount(), 0);
  for (const level of [2, 3, 4]) {
    const [a, b] = data.examples.filter(q => q.level === level);
    random.mock.mockImplementation(() => 0.49);
    session.choose(a.id);
    assert.equal(session.showPredicateHint(), true);
    random.mock.mockImplementation(() => 0.5);
    session.choose(b.id);
    assert.equal(session.showPredicateHint(), false);
    session.choose(a.id);
    session.reset();
    assert.equal(session.showPredicateHint(), true);
    session.clearAnswers();
    assert.equal(session.showPredicateHint(), false);
  }
});
