'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { app, data, get } = require('./fixtures.cjs');

test('all curriculum exercises can be completed by moving cards into their intended targets', () => {
  for (const q of data.examples) {
    const cards = app.cardsFor(q);
    assert.equal(new Set(cards.map(card => card.text)).size, cards.length, q.id);
    const pool = app.cardPoolIndices(q);
    assert.deepEqual([...pool].sort((a, b) => a - b), cards.map((_, i) => i), q.id);
    assert.equal(app.isCorrect(q, []), false, q.id);
    let placements = [];
    for (const i of pool) {
      assert.ok(cards[i].text, q.id);
      placements = app.place(q, placements, i, app.expectedTarget(q, i));
    }
    assert.ok(app.isCorrect(q, placements), q.id);
    const spoken = cards.map(card => card.en).filter(Boolean);
    assert.equal(spoken.join(' ') + (q.question ? '?' : '.'), q.en, q.id);
  }
});

test('Japanese cards follow the wording of each prompt across the four levels', () => {
  for (const [id, expected] of [
    ['intro-like-i', '私 いちご 好き する'],
    ['intro-school-by-bus', 'あなた バスで 学校 行く する'],
    ['intro-put', '私 コップ 机の上に 置く する'],
    ['build-put-2', '私 机の上に コップ 置く する'],
    ['build-play-1', 'あなた 放課後に 公園で 友だちと サッカー 遊ぶ する'],
    ['tense-flowers-experience', '私 花 水をやる もっている'],
    ['level2-can-cook-2', '彼 台所で お父さんと スープ 作る 〜できる（可能だと言える）'],
    ['level2-09', '私たち 家で ときどき 彼女 花 あげる する'],
    ['level2-10', '私 いつも うれしい である 〜できない（可能だとは言えない）'],
    ['level3-01', 'あなた いちご 好き する かどうか'],
    ['level3-05', 'あなた 家で なに（何） 読む する'],
    ['level3-06', '学校で だれ（誰） あなた シール くれる する'],
    ['level3-who-do-like-2', 'パズル 好き する だれ（誰）'],
    ['level3-42', 'あなた なに（何） くだもの 好き する'],
    ['level3-58', 'どれ・どの 女の子 ピアノ ひく 〜できる（可能だと言える）'],
    ['level3-61', '彼 昨日 なぜ（何故） 図書館 行く した'],
    ['level3-66', '昨日 サッカーの試合 どう であった'],
    ['level3-17', 'あなた 紙のぼうし どう 作る する'],
    ['level3-68', '彼 どう 箱 開ける した'],
    ['level3-79', 'ほら、いる・あるのは 昨日 木の下に 一匹の白い猫 であった'],
  ]) {
    const q = get(id), cards = app.cardsFor(q);
    assert.deepEqual(app.cardPoolIndices(q).map(i => cards[i].text), expected.split(' '), q.ja);
  }
});

test('unused slots stay empty and misplaced cards cannot pass', () => {
  const q = get('build-go-1');
  const correct = app.cardsFor(q).map((_, i) => app.expectedTarget(q, i));
  assert.equal(app.isCorrect(q, correct), true);
  assert.ok(!correct.includes('P2'));
  const wrong = app.place(q, correct, 0, 'P2');
  assert.equal(app.isCorrect(q, wrong), false);
  assert.deepEqual(app.wrongCardTargets(q, wrong), ['S', 'P2']);
  assert.equal(app.isCorrect(q, app.place(q, wrong, 0, 'S')), true);
});

test('cards keep the relation expressed inside each English phrase and drop Japanese sentence particles', () => {
  for (const [id, role, english, label] of [
    ['tense-bicycle', 'S', 'I', '私'], ['build-talk-2', 'P1', 'Mom', 'お母さん'],
    ['level3-q-can-bake-3', 'P2', 'with Mom', 'お母さんと'], ['build-teach-2', 'P2', 'a song', '歌'],
    ['level3-q-ing-touch-3-ongoing', 'P1', 'a leaf', '木の葉'], ['build-keep-1', 'P2', 'clean', 'きれい'],
    ['build-call-3', 'P2', 'Pochi', 'ポチ'], ['build-make-3', 'P2', 'happy', 'うれしい'],
    ['build-pay-1', 'P1', 'a ticket', '切符'], ['build-walk-2', 'P1', 'school', '学校'],
    ['build-dance-1', 'P1', 'the music', '音楽'], ['build-live-1', 'P1', 'in a small house', '小さな家に'],
    ['build-read-3', 'P1', 'a comic', 'まんが'], ['level3-01', 'P1', 'strawberries', 'いちご'],
    ['level2-01', '場所', 'in the park', '公園で'], ['build-wait-2', 'place', 'here', 'ここ'],
    ['build-play-1', 'P1', 'soccer', 'サッカー'], ['build-play-1', 'P2', 'with friends', '友だちと'],
    ['level3-q-ing-play-2-ongoing', 'P1', 'hide-and-seek', 'かくれんぼ'],
    ['level3-q-ing-play-2-ongoing', 'P2', 'with friends', '友だちと'],
    ['pronoun-possessive-3', 'P1', 'his bag', '自分のかばん'], ['level3-19', 'いるもの', 'two birds', '二羽の鳥'],
  ]) {
    assert.deepEqual(app.cardsFor(get(id)).find(card => card.role === role), { role, en: english, text: label }, id);
  }
  assert.match(get('level3-q-ing-touch-3-ongoing').ja, /木の葉にさわって/);
  assert.match(get('build-teach-2').ja, /友だちに歌を教え/);
  for (const q of data.examples) {
    for (const target of app.targetsFor(q)) {
      const role = app.targetRole(q, target);
      if (!['S', 'P1', 'P2', 'place', '場所'].includes(role)) continue;
      const labels = app.choicesFor(data, q, target).map(value => app.choiceLabel(q, target, value));
      assert.equal(new Set(labels).size, labels.length, q.id);
      if (role === 'S') assert.ok(labels.every(text => !/[はが]$/u.test(text)), q.id);
      if (role === 'P1' || role === 'P2') assert.ok(labels.every(text => !text.endsWith('を')), q.id);
      const correct = app.cardsFor(q).find(card => card.role === role);
      if (correct) assert.ok(labels.includes(correct.text), q.id);
    }
  }
});

test('subject unlocks predicate, then support, then the remaining slots used by the sentence', () => {
  const q = get('build-go-1');
  assert.deepEqual(app.enabledTargets(q, []), ['S']);
  assert.deepEqual(app.enabledTargets(q, ['S']), ['S', 'predicate']);
  assert.deepEqual(app.enabledTargets(q, ['S', 'predicate']), ['S', 'predicate', 'support']);
  assert.deepEqual(app.enabledTargets(q, ['S', 'predicate', 'support']), ['S', 'support', 'predicate', 'P1', 'time']);
  assert.deepEqual(app.enabledTargets(q, ['predicate']), ['S']);
  assert.deepEqual(app.enabledTargets(q, ['S', 'support']), ['S', 'predicate']);
  const be = get('build-be-noun-1');
  assert.deepEqual(app.enabledTargets(be, ['S']), ['S', 'predicate']);
  assert.deepEqual(app.enabledTargets(be, ['S', 'predicate']), ['S', 'predicate', 'support']);
  assert.deepEqual(app.enabledTargets(be, ['S', 'predicate', 'support']), ['S', 'support', 'predicate']);
});

test('modifier practice uses the same subject -> predicate -> support -> complements unlock order', () => {
  const cases = [
    ['level2-01', ['3', '4']],
    ['level2-06', ['3']],
  ];
  for (const [id, complements] of cases) {
    const q = get(id);
    assert.deepEqual(app.enabledTargets(q, []), ['0'], id);
    assert.deepEqual(app.enabledTargets(q, ['0']), ['0', '2'], id);
    assert.deepEqual(app.enabledTargets(q, ['0', '2']), ['0', '2', '1'], id);
    assert.deepEqual(app.enabledTargets(q, ['0', '1', '2']), ['0', '1', '2', ...complements], id);
    assert.deepEqual(app.enabledTargets(q, ['1', '2']), ['0'], id);
  }
});

test('ordered practice uses the same question/subject -> predicate -> support -> complements unlock order', () => {
  const q3 = data.examples.filter(q => q.practiceFormat === 'ordered');
  const mainPredicateRoles = new Set(['述語', '述語の残り', 'いるもの']);
  const isQuestionRole = role => role === 'question-marker' || role === '疑問主部２' || role.startsWith('疑問主部＝');
  for (const q of q3) {
    const targets = app.targetsFor(q);
    const required = q.blocks.map((_, index) => app.expectedTarget(q, index));
    const roleOf = id => app.targetRole(q, id);
    const sequence = [
      ...required.filter(id => isQuestionRole(roleOf(id))),
      ...required.filter(id => roleOf(id) === 'S' || roleOf(id) === 'there'),
      ...required.filter(id => mainPredicateRoles.has(roleOf(id))),
      ...required.filter(id => app.isSupportRole(roleOf(id))),
    ];
    for (let i = 0; i < sequence.length; i++) {
      assert.deepEqual(app.enabledTargets(q, sequence.slice(0, i)), sequence.slice(0, i + 1), q.id);
      assert.deepEqual(app.enabledTargets(q, targets.filter(id => id !== sequence[i])), sequence.slice(0, i + 1), q.id);
    }
    assert.deepEqual(app.enabledTargets(q, sequence), required, q.id);

    const roles = targets.map(id => app.targetRole(q, id));
    if (!q.question) {
      assert.deepEqual(roles.slice(0, 2), ['there', 'be'], q.id);
    } else if (q.question.target === 'S') {
      assert.equal(roles[0], '疑問主部＝S', q.id);
      assert.ok(!roles.includes('S') && !roles.includes('疑問の支え'), q.id);
      assert.equal(roles[1], '疑問主部２', q.id);
      assert.ok(app.isSupportRole(roles[2]), q.id);
      // Who keeps the statement order: supports (and いつも) first, then the predicate.
      assert.equal(roles.find((role, i) => i > 1 && !app.isSupportRole(role)), '述語', q.id);
    } else {
      if (q.question.spoken) assert.match(roles[0], /^疑問主部＝/u, q.id);
      else assert.equal(roles[0], 'question-marker', q.id);
      assert.equal(roles[1], '疑問主部２', q.id);
      assert.ok(app.isSupportRole(roles[2]), q.id);
      assert.equal(roles[3], 'S', q.id);
    }
  }
});

test('only slots with cards can be enabled across the whole curriculum', () => {
  for (const q of data.examples) {
    const required = app.cardsFor(q).map((_, index) => app.expectedTarget(q, index));
    const filled = [];
    while (filled.length < required.length) {
      const enabled = app.enabledTargets(q, filled);
      assert.ok(enabled.every(id => required.includes(id)), q.id);
      const next = enabled.find(id => !filled.includes(id));
      assert.notEqual(next, undefined, q.id);
      filled.push(next);
    }
    assert.deepEqual(new Set(app.enabledTargets(q, app.targetsFor(q))), new Set(required), q.id);
  }
});

test('questions leave the seat of the moved support right after the subject', () => {
  const roles = q => app.targetsFor(q).map(target => app.targetRole(q, target));
  for (const q of data.examples) {
    const order = roles(q);
    const seat = app.seatAfter(order);
    if (q.practiceFormat === 'ordered' && q.question && q.question.target !== 'S') {
      assert.equal(order[seat], 'S', q.id);
      assert.ok(app.isSupportRole(order[seat - 1]), q.id);
    } else {
      // Statements, There and Who as the subject keep every support in place.
      assert.equal(seat, -1, q.id);
    }
  }
});

test('level four questions with two supports move only the first one', () => {
  const twoSupports = data.examples.filter(q => q.practiceFormat === 'ordered' &&
    q.blocks.filter(([role, en]) => en && ['助動詞', 'be'].includes(role)).length === 2);
  assert.equal(twoSupports.length, 10);
  assert.deepEqual(new Set(twoSupports.map(q => q.question.token)), new Set(['whether', 'why', 'where', 'when', 'who']));
  for (const q of twoSupports) {
    const order = app.targetsFor(q).map(target => app.targetRole(q, target));
    assert.deepEqual(q.blocks.find(([role]) => role === 'be'), ['be', 'be', 'である'], q.id);
    const be = order.indexOf('be');
    const start = q.question.target === 'S' ? order.indexOf('助動詞') : app.seatAfter(order);
    // Only いつも may come between the seat (or the unmoved modal) and be.
    assert.ok(order.slice(start + 1, be).every(role => role === '頻度'), q.id);
  }
  assert.ok(twoSupports.some(q => q.en === 'Can she always be happy at home?'));
});

test('multiple level three supports unlock in order after predicate and use the Level 1 label for be', () => {
  for (const [id, count] of [['level2-03', 2], ['level2-10', 3]]) {
    const q = get(id);
    const ordered = q.blocks.map((_, index) => String(index));
    const predicate = String(count + 1);
    const supports = ordered.slice(1, count + 1);
    const sequence = ['0', predicate, ...supports];
    assert.deepEqual(app.enabledTargets(q, []), ['0'], id);
    for (let i = 1; i < sequence.length; i++) {
      assert.deepEqual(app.enabledTargets(q, sequence.slice(0, i)), sequence.slice(0, i + 1), id);
    }
    assert.deepEqual(app.enabledTargets(q, ['0', predicate, ...supports.slice(1)]), ['0', predicate, '1'], id);
    assert.deepEqual(app.enabledTargets(q, sequence), ordered, id);
    assert.deepEqual(app.choicesFor(data, q, String(count)), ['である'], id);
    assert.deepEqual(q.blocks[count], ['be', 'be', 'である'], id);
  }
});

test('level three simple frequency sentences unlock predicate then silent support before the modifier', () => {
  for (const [id, frequency] of [['level2-07', 'よく'], ['level2-08', 'いつも'], ['level2-09', 'ときどき']]) {
    const q = get(id);
    assert.deepEqual(q.blocks[1], ['support', '', 'する'], id);
    assert.ok(app.choicesFor(data, q, '2').includes(frequency), id);
    assert.deepEqual(app.choicesFor(data, q, '1'), ['する', 'した', 'である', 'であった', 'もっている', '〜しない', '〜しなかった', '〜ではない', '〜ではなかった', 'もっていない'], id);
    assert.deepEqual(app.enabledTargets(q, ['0']), ['0', '3'], id);
    assert.deepEqual(app.enabledTargets(q, ['0', '3']), ['0', '3', '1'], id);
    assert.deepEqual(app.enabledTargets(q, ['0', '3', '1']), ['0', '3', '1', '2'], id);
    const answer = Object.fromEntries(q.blocks.map(([, , japanese], index) => [String(index), japanese]));
    assert.ok(app.choicesCorrect(q, answer), id);
    for (const alternative of ['', 'した', 'です', 'だった']) {
      assert.equal(app.choicesCorrect(q, { ...answer, 1: alternative }), false, id);
    }
  }
});

test('list practice accepts untouched unused slots while requiring every filled slot', () => {
  for (const q of data.examples.filter(q => q.practiceFormat === 'slots')) {
    const picks = {};
    assert.equal(app.choicesCorrect(q, picks), false, q.id);
    for (const role of app.roles) {
      const options = app.choicesFor(data, q, role);
      if (q.slots[role].ja) assert.ok(options.includes(q.slots[role].ja), q.id + ' ' + role);
      assert.ok(!options.includes(''), q.id + ' no explicit empty option');
      assert.equal(new Set(options).size, options.length);
      if (q.slots[role].ja) picks[role] = q.slots[role].ja;
    }
    assert.equal(app.choicesCorrect(q, picks), true, q.id);
    const required = app.roles.find(role => q.slots[role].ja);
    delete picks[required];
    assert.equal(app.choicesCorrect(q, picks), false, q.id + ' unanswered required slot');
  }
  const q = get('build-go-1');
  const picks = Object.fromEntries(app.roles.filter(role => q.slots[role].ja).map(role => [role, q.slots[role].ja]));
  assert.equal(app.choicesCorrect(q, { ...picks, P2: 'シール' }), false);
  assert.equal(app.choicesCorrect(q, { ...picks, support: 'である' }), false);
});

test('the level one action support is required in Japanese and silent in English', () => {
  for (const [id, label] of [['build-go-1', 'する'], ['build-go-1-past', 'した']]) {
    const q = get(id);
    const cards = app.cardsFor(q);
    const support = cards.findIndex(card => card.role === 'support');
    assert.deepEqual(cards[support], { role: 'support', text: label, en: '' }, id);
    assert.ok(!q.blocks.some(([role]) => role === 'support'), id);
    const placements = cards.map((_, i) => app.expectedTarget(q, i));
    assert.equal(app.isCorrect(q, app.place(q, placements, support, '')), false, id);
    const withoutSupport = Object.fromEntries(app.roles.filter(role => role !== 'support' && q.slots[role].ja).map(role => [role, q.slots[role].ja]));
    assert.equal(app.choicesCorrect(q, withoutSupport), false, id);
    assert.ok(app.choicesCorrect(q, { ...withoutSupport, support: label }), id);
  }
});

test('modifier and ordered exercises keep all four complement slots and grade unused slots as empty', () => {
  const optionalRoles = ['P1', 'P2', '場所', '時'];
  for (const q of data.examples.filter(q => q.practiceFormat !== 'slots')) {
    const targets = app.targetsFor(q);
    assert.deepEqual(targets.slice(-4).map(id => app.targetRole(q, id)), optionalRoles, q.id);
    assert.equal(new Set(targets).size, targets.length, q.id);

    const placements = q.blocks.map((_, index) => app.expectedTarget(q, index));
    const answer = Object.fromEntries(q.blocks.map(([, , text], i) => [placements[i], text]));
    assert.ok(app.choicesCorrect(q, answer), q.id);
    assert.ok(app.isCorrect(q, placements), q.id);
    for (const [index, target] of targets.slice(-4).entries()) {
      const role = optionalRoles[index];
      if (target === role) {
        const options = app.choicesFor(data, q, target);
        assert.ok(options.length > 0 && options.length <= 4, q.id);
        if (q.practiceFormat === 'modifiers') assert.ok(options.every(text => Object.values(data.level2Choices[role]).includes(text)), q.id);
        assert.equal(app.choicesCorrect(q, { ...answer, [target]: options[0] }), false, q.id);
        assert.equal(app.isCorrect(q, app.place(q, placements, 0, target)), false, q.id);
      } else {
        assert.equal(app.choicesCorrect(q, { ...answer, [target]: '' }), false, q.id);
        assert.equal(app.isCorrect(q, app.place(q, placements, Number(target), '')), false, q.id);
      }
    }
  }
});

test('placing onto an occupied slot returns the previous card to the pool', () => {
  const q = get('build-give-1');
  let placements = app.place(q, [], 0, 'S');
  placements = app.place(q, placements, 1, 'S');
  assert.equal(placements[0], '');
  assert.equal(placements[1], 'S');
  assert.equal(app.place(q, placements, 1, '')[1], '');
  assert.deepEqual(app.place(q, placements, 99, 'S'), placements);
});

test('English review uses only spoken blocks and grades their sentence order', () => {
  for (const q of data.examples) {
    const review = app.englishReview(q);
    const cards = app.cardsFor(review);
    assert.notEqual(q.id, review.id);
    const pool = app.cardPoolIndices(review);
    assert.deepEqual([...pool].sort((a, b) => a - b), cards.map((_, i) => i), q.id);
    assert.notDeepEqual(pool, cards.map((_, i) => i), q.id);
    assert.ok(cards.every(card => card.en && card.en === card.text), q.id);
    assert.equal(cards.map(card => card.en).join(' ') + (q.question ? '?' : '.'), q.en, q.id);
    const correct = app.targetsFor(review);
    assert.ok(app.isCorrect(review, correct), q.id);
    assert.equal(app.isCorrect(review, correct.slice(1)), false, q.id);
    assert.equal(app.isCorrect(review, correct.slice().reverse()), false, q.id);
  }
});
