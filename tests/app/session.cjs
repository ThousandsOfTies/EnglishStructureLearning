'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { data, get } = require('./fixtures.cjs');
const { openProgress, restoreSession, serializeProgress } = require('../../src/core/progress.js');
const { createPracticeSession } = require('../../src/core/session.js');

function start(raw) {
  const session = createPracticeSession(data, restoreSession(data, raw));
  const next = session.refreshCourse();
  if (next) session.choose(next);
  return session;
}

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
  for (const [role, word] of [['S', '私'], ['support', 'する'], ['predicate', '泳ぐ']]) {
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
  for (const [i, role] of ['S', 'support', 'predicate'].entries()) assert.ok(session.moveCard(i, role));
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
