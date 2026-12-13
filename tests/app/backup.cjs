'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { data } = require('./fixtures.cjs');
const { openProgress } = require('../../src/core/progress.js');
const { exportBackup, readBackup } = require('../../src/ui/backup.js');

function fresh() {
  let value = null;
  const store = { getItem: () => value, setItem: (_, text) => { value = text; } };
  return openProgress(data, assert.fail, () => store);
}

test('portable progress retains both courses and adds to existing completions only once', () => {
  const old = fresh(), current = fresh();
  old.completed.add('intro-swim-i');
  Object.assign(old.state, { current: 'intro-student', mode: 'cards', shuffleSeed: 47 });
  old.switchCourse(true);
  old.state.mode = 'listen';
  const file = exportBackup(old.snapshot());
  current.completed.add('intro-student');
  for (let i = 0; i < 2; i++) assert.ok(current.applyBackup(readBackup(file, data)));
  assert.deepEqual(current.completed, new Set(['intro-swim-i', 'intro-student']));
  assert.equal(current.state.mode, 'cards');
  assert.equal(current.state.current, 'intro-student');
  assert.equal(current.state.shuffleSeed, 47);
  current.switchCourse(true);
  assert.equal(current.state.mode, 'listen');
  assert.equal(current.state.current, old.state.current);
});

test('unrelated JSON, broken history or invalid course settings are rejected before merging', () => {
  const record = fresh().snapshot();
  for (const text of ['{', '{}', 'null', JSON.stringify(record), JSON.stringify(data.levels)]) {
    assert.throws(() => readBackup(text, data));
  }
  for (const changes of [{ version: 4 }, { completed: ['intro-student', false] }, { level: 9 },
    { mistakes: null }, { seenGuides: [false] }, { sceneTheme: 'missing' }, { drill: { level: 2 } },
    { mode: 'invalid' }, { shuffleSeed: -1 }, { current: '' }]) {
    assert.throws(() => readBackup(exportBackup({ ...record, ...changes }), data));
  }
});
