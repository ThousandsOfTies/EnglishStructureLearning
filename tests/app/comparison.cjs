'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { data, get } = require('./fixtures.cjs');
const { comparisonRows, comparisonParts } = require('../../src/core/comparison.js');

const rowsFor = id => comparisonRows(data.examples, get(id));
const highlights = rows => rows.map(row => comparisonParts(rows, row).filter(part => part.changed).map(part => part.text));

test('tense comparisons follow time order even from a later prompt, skipping unavailable forms', () => {
  const rows = comparisonRows([...data.examples].reverse(), get('tense-bicycle-past'));
  assert.deepEqual(rows.map(row => row.meaning), ['routine', 'ongoing', 'past', 'experience']);
  assert.deepEqual(highlights(rows), [['ride'], ['am riding'], ['rode'], ['have ridden']]);
  assert.deepEqual(rowsFor('build-be-noun-1').map(row => row.meaning), ['state', 'past', 'experience']);
  assert.deepEqual(rowsFor('build-live-1'), []);
  assert.deepEqual(rowsFor('intro-swim-i'), []);
});

test('standalone tense pairs keep the same subject and objects', () => {
  assert.deepEqual(rowsFor('location-home-past').map(row => row.en), ['She is at home.', 'She was at home yesterday.']);
  assert.deepEqual(rowsFor('pair-scene-22').map(row => row.id), ['pair-scene-08', 'pair-scene-22']);
  assert.deepEqual(rowsFor('pronoun-object-2'), []);
});

test('comparisons use the displayed base and same-level siblings, marking moved words', () => {
  const modal = rowsFor('level2-01');
  assert.deepEqual(highlights(modal), [[], ['might'], ['can'], ['must']]);
  assert.deepEqual(rowsFor('level3-q-have-tense-bicycle-experience')[0],
    { id: 'base', en: 'You have ridden a bike.', ja: 'もとの文' });
  assert.deepEqual(highlights(rowsFor('level3-03')), [['are'], ['Are']]);
  const who = rowsFor('ask-who-call-1-past');
  assert.deepEqual(who, rowsFor('level3-who-did-call-1-past'));
  assert.deepEqual(highlights(who).slice(0, 3), [['He called Grandma'], ['Who called Grandma'], ['Who did he call']]);
});

test('comparisons contain distinct sentences, include the prompt and preserve every spoken line', () => {
  for (const q of data.examples) {
    const rows = comparisonRows(data.examples, q);
    if (q.level >= 3) {
      assert.equal(rows[0].en, q.base, q.id);
      assert.ok(rows.slice(1).every(row => row.level === q.level && row.practiceBaseId === q.practiceBaseId), q.id);
    }
    if (!rows.length) continue;
    assert.ok(rows.length >= 2 && rows.includes(q), q.id);
    assert.equal(new Set(rows.map(row => row.en)).size, rows.length, q.id);
    for (const row of rows) {
      const parts = comparisonParts(rows, row);
      assert.equal(parts.map(part => part.text).join(''), row.en, row.id);
      assert.ok(parts.every(part => typeof part.changed === 'boolean'), row.id);
    }
  }
});
