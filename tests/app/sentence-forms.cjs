'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { app, data, get } = require('./fixtures.cjs');

test('level two past actions keep their Japanese predicate and use the natural English past form', () => {
  for (const q of data.examples.filter(q => q.practiceFormat === 'slots' && q.meaning === 'past' && !q.slots.support.en)) {
    assert.deepEqual(q.slots.support, { ja: 'した', en: '' }, q.id);
    const expectedPredicate = get(q.contrastFamily ?? q.foundationId).slots.predicate.ja;
    assert.equal(q.slots.predicate.ja, expectedPredicate, q.id);
    const choices = ['する', 'した', 'である', 'であった'];
    if (q.contrastFamily) choices.push('もっている');
    assert.deepEqual(app.choicesFor(data, q, 'support'), choices, q.id);
  }
  const q = get('build-eat-1-past');
  assert.deepEqual(q.slots.predicate, { ja: '食べる', en: 'ate' });
  assert.equal(q.en, 'He ate a rice ball at home yesterday.');
  assert.equal(get('build-be-noun-1-past').slots.support.en, 'was');
});

test('level two present perfect grades have or has plus the participle in both modes', () => {
  const experiences = data.examples.filter(q => q.practiceFormat === 'slots' && q.meaning === 'experience');
  assert.equal(experiences.length, 286);
  for (const q of experiences) {
    const auxiliary = ['He', 'She', 'It'].includes(q.slots.S.en) ? 'has' : 'have';
    assert.deepEqual(q.slots.support, { ja: 'もっている', en: auxiliary }, q.id);
    assert.doesNotMatch(q.slots.predicate.ja, /ことがある$/u, q.id);
    assert.doesNotMatch(q.slots.predicate.en, /^(?:have|has) /, q.id);
    assert.ok(app.choicesFor(data, q, 'support').includes('もっている'), q.id);
    const cards = app.cardsFor(q);
    assert.ok(app.isCorrect(q, cards.map((_, i) => app.expectedTarget(q, i))), q.id);
    assert.equal(cards.map(c => c.en).filter(Boolean).join(' ') + '.', q.en, q.id);
    const picks = Object.fromEntries(cards.map(card => [card.role, card.text]));
    assert.ok(app.choicesCorrect(q, picks), q.id);
    assert.equal(app.choicesCorrect(q, { ...picks, support: 'した' }), false, q.id);
  }
  const q = get('tense-bicycle-experience');
  assert.deepEqual(q.slots.predicate, { ja: '乗った', en: 'ridden' });
  assert.deepEqual(app.choicesFor(data, get('build-go-1'), 'support'), app.choicesFor(data, q, 'support'));
  assert.ok(!app.choicesFor(data, get('build-like-1'), 'support').includes('もっている'));
  for (const [id, ambiguous] of [['build-go-1', '歩いた'], ['build-walk-3', '行った'], ['build-write-2', '勉強した'],
    ['build-be-noun-4', 'お手伝い係だった']]) {
    assert.ok(!app.choicesFor(data, get(id + '-experience'), 'predicate').includes(ambiguous), id);
  }
});

test('level one grades be in the support slot and rejects exchanging it with the predicate', () => {
  for (const id of ['build-be-noun-1', 'build-be-adjective-1-past', 'intro-your-bag', 'tense-bicycle-ongoing', 'build-come-1-ongoing']) {
    const q = get(id);
    const picks = Object.fromEntries(app.roles.filter(role => q.slots[role].ja).map(role => [role, q.slots[role].ja]));
    const cards = app.cardsFor(q);
    const targets = cards.map((_, i) => app.expectedTarget(q, i));
    assert.ok(app.choicesCorrect(q, picks), id);
    assert.equal(app.choicesCorrect(q, { ...picks, support: picks.predicate, predicate: picks.support }), false, id);
    assert.equal(app.choicesCorrect(q, { ...picks, support: '' }), false, id);
    assert.ok(app.isCorrect(q, targets), id);
    const beCard = cards.findIndex(card => card.role === 'support');
    assert.equal(app.isCorrect(q, app.place(q, targets, beCard, 'predicate')), false, id);
  }
});

test('level one progressive predicates keep the full Japanese expression with be in support', () => {
  for (const q of data.examples.filter(q => q.practiceFormat === 'slots' && q.meaning === 'ongoing')) {
    assert.equal(q.slots.support.ja, 'である', q.id);
    assert.match(q.slots.support.en, /^(am|is|are)$/);
    assert.match(q.slots.predicate.ja, /[てで]いる$/u, q.id);
  }
  const q = get('build-eat-1-ongoing');
  assert.deepEqual(q.slots.predicate, { ja: '食べている', en: 'eating' });
  assert.ok(app.choicesFor(data, q, 'support').includes('する'));
  assert.ok(!app.choicesFor(data, q, 'support').some(text => /[てで]いる$|途中/u.test(text) && text !== 'もっている'));
  assert.equal(get('build-come-1-ongoing').slots.predicate.ja, '来ている');
});

test('the strawberry question starts with a silent question block followed by do support', () => {
  const q = get('level3-01');
  assert.deepEqual(app.cardsFor(q).map(card => card.text), ['かどうか', 'する', 'あなた', '好き', 'いちご']);
  assert.deepEqual(app.targetsFor(q), ['0', '疑問主部２', '1', '2', '3', '4', 'P2', '場所', '時']);
  assert.deepEqual(app.choicesFor(data, q, '1'), ['する', 'した', 'である', 'であった']);
});

test('level three begins with the four degree modals before negative and frequency exercises', () => {
  const lessons = data.examples.filter(q => q.practiceFormat === 'modifiers');
  assert.deepEqual([...new Set(lessons.map(q => q.unit))],
    ['degree', 'not-routine', 'not-past', 'not-ongoing', 'not-state', 'not-experience', 'frequency']);
  assert.deepEqual([...new Set(data.examples.filter(q => q.level === 4).map(q => q.unit))],
    ['whether', 'what', 'who', 'where', 'when', 'which', 'why', 'how', 'whose']);
  assert.ok(Object.keys(data.units).every(unit => data.units[unit]));
  assert.deepEqual(new Set(lessons.filter(q => q.unit === 'degree').map(q => q.blocks[1][1])),
    new Set(['can', 'might', 'must', 'should']));
  assert.deepEqual(Object.keys(data.level2Choices['助動詞']).sort(), ['can', 'might', 'must', 'should']);
  assert.deepEqual(Object.keys(data.level2Choices['助動詞＋否定']).sort(), ['cannot', 'might not']);
});

test('level three compares modals in consecutive exercises with the same sentence frame', () => {
  const lessons = data.examples.filter(q => q.unit === 'degree');
  const order = ['might', 'can', 'should', 'must'];
  const groups = [...new Set(lessons.map(q => q.base))]
    .map(base => lessons.filter(q => q.base === base))
    .filter(group => group.length > 1);
  assert.equal(groups.length, 15);
  for (const group of groups) {
    const start = lessons.indexOf(group[0]);
    assert.deepEqual(lessons.slice(start, start + group.length), group);
    const modals = group.map(q => q.blocks[1][1]);
    assert.deepEqual(modals, order.filter(word => modals.includes(word)));
    assert.equal(new Set(group.map(q => q.en.replace(/\b(might|can|should|must)\b/, '_'))).size, 1);
  }
});

test('subject and object who use the same starting label and retain their different order', () => {
  assert.deepEqual(app.cardsFor(get('level3-06')).slice(0, 3).map(c => [c.text, c.en]), [['だれ（誰）', 'Who'], ['する', ''], ['くれる', 'gives']]);
  assert.deepEqual(app.cardsFor(get('level3-09')).slice(0, 3).map(c => [c.text, c.en]), [['だれ（誰）', 'Who'], ['する', 'do'], ['あなた', 'you']]);
  for (const q of data.examples.filter(q => q.practiceFormat === 'ordered')) {
    assert.ok(app.cardsFor(q).every(c => !/whether/i.test(c.en)));
    assert.equal(new Set(app.shuffledIndices(q)).size, q.blocks.length);
  }
});

test('why, which and how questions place the full question phrase before the support', () => {
  const exercises = [
    ['level3-15', 'why', ['Why', 'are', 'you', 'happy']],
    ['level3-16', 'which', ['Which', 'book', 'do', 'you', 'want']],
    ['level3-42', 'what', ['What', 'fruits', 'do', 'you', 'like']],
    ['level3-48', 'what', ['What', 'kind of animal', 'do', 'you', 'like']],
    ['level3-52', 'which', ['Which', 'do', 'you', 'want']],
    ['level3-64', 'how', ['How', 'are', 'you', 'today']],
    ['level3-70', 'how', ['How', 'big', 'is', 'that dog']],
    ['level3-74', 'how', ['How', 'many books', 'do', 'you', 'have', 'at home']],
    ['level3-17', 'how', ['How', 'do', 'you', 'make', 'a paper hat']],
  ];
  for (const [id, token, parts] of exercises) {
    const q = get(id);
    const cards = app.cardsFor(q);
    assert.equal(q.question.token, token, id);
    assert.deepEqual(cards.map(card => card.en), parts, id);
    const supportIndex = cards[1].role === '疑問主部２' ? 2 : 1;
    assert.ok(app.isSupportRole(cards[supportIndex].role), id);
    assert.equal(app.targetsFor(q)[1], supportIndex === 2 ? '1' : '疑問主部２', id);
    const nextAfterQuestionHead = supportIndex === 2 ? '1' : String(cards.findIndex(card => card.role === 'S'));
    assert.deepEqual(app.enabledTargets(q, ['0']), ['0', nextAfterQuestionHead], id);
    if (supportIndex === 1) assert.equal(app.choicesCorrect(q, { ...Object.fromEntries(cards.map((card, index) => [String(index), card.text])), 疑問主部２: '本' }), false, id);
    const answer = Object.fromEntries(cards.map((card, index) => [String(index), card.text]));
    assert.equal(app.choicesCorrect(q, { ...answer, 0: answer[1] }), false, id);
    assert.ok(app.choicesCorrect(q, answer), id);
  }
});

test('existential statements introduce people or things after There and be', () => {
  const exercises = [
    ['level3-18', 'である', ['There', 'is', 'a cat']],
    ['level3-19', 'である', ['There', 'are', 'two birds', 'in the tree']],
    ['level3-77', 'である', ['There', 'is', 'a ball', 'on the grass']],
    ['level3-78', 'である', ['There', 'are', 'three books', 'on the chair']],
    ['level3-79', 'であった', ['There', 'was', 'a white cat', 'under a tree', 'yesterday']],
  ];
  for (const [id, be, parts] of exercises) {
    const q = get(id);
    const cards = app.cardsFor(q);
    assert.equal(q.question, undefined, id);
    assert.deepEqual(cards.map(card => card.en), parts, id);
    assert.deepEqual(cards.slice(0, 2).map(card => card.text), ['ほら、いる・あるのは', be], id);
    assert.ok(app.choicesFor(data, q, '0').includes(cards[0].text), id);
    const picks = Object.fromEntries(cards.map((card, index) => [String(index), card.text]));
    assert.ok(app.choicesCorrect(q, picks), id);
    assert.deepEqual(app.wrongCardTargets(q, ['2', '1', '0', ...Object.keys(picks).slice(3)]), ['0', '2'], id);
  }
});

test('foundation begins with action and both complements, then changes viewpoint', () => {
  const intro = data.examples.filter(q => q.level === 1);
  assert.deepEqual(intro.slice(0, 5).map(q => q.en),
    ['I swim.', 'I am a student.', 'I am happy.', 'You swim.', 'She swims.']);
  for (const q of intro.filter(q => q.slots)) {
    assert.equal(q.slots.time.en, '');
    assert.deepEqual(new Set(app.choicesFor(data, q, 'support')), new Set(['する', 'である']));
  }
  assert.deepEqual(intro.slice(-4).map(q => q.unit), Array(4).fill('there'));
  assert.equal(get('level3-79').level, 2);
  assert.equal(app.visibleExamples(data, { level: 4, group: 'all', search: '' }).length, data.counts.level4);
});

test('location complements stay in the predicate, and the four flower exchanges can be heard together', () => {
  for (const key of ['here','home','cat-there','ball-chair']) {
    const base = get('intro-' + key), past = get('location-' + key + '-past');
    assert.equal(base.slots.support.ja, 'である');
    assert.equal(past.slots.support.ja, 'であった');
    assert.deepEqual(base.slots.predicate, past.slots.predicate);
    assert.equal(base.slots.place.en + past.slots.place.en, '');
    const negative = get('location-' + key + '-negative'), question = get('location-' + key + '-question');
    for (const q of [past, negative, question]) assert.equal(q.foundationId, base.id);
    assert.equal(negative.blocks.at(-1)[1], base.slots.predicate.en);
    assert.equal(question.blocks.at(-1)[1], base.slots.predicate.en);
  }
  const family = data.examples.filter(q => q.listeningFamily === 'give-flower');
  assert.equal(family.length, 4);
  for (const q of family) assert.deepEqual(new Set(app.listeningChoices(q, data.examples, item => item.id)), new Set(family));
});
