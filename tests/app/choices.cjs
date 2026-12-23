'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { app, data, get } = require('./fixtures.cjs');
const basicSubjects = ['私', 'あなた', '彼', '彼女', '私たち', 'あなたたち', '彼ら', 'それ'];
const nounSubjects = require('../../src/construction-vocab.js').pictureVocabulary.S.flatMap(row => row.split(' '));

test('each used picture menu has one correct answer and distinct visible alternatives except fixed grammar markers', () => {
  for (const q of data.examples) {
    for (const target of app.targetsFor(q)) {
      if (!app.usesTarget(q, target)) continue;
      const role = app.targetRole(q, target);
      const context = q.id + ' ' + role;
      const options = app.choicesFor(data, q, target);
      const labels = options.map(value => app.choiceLabel(q, target, value));
      assert.ok(labels.every(label => label.trim()), context);
      assert.equal(new Set(labels).size, labels.length, context);
      assert.equal(options.filter(value => app.choiceMatches(q, { [target]: value }, target)).length, 1, context);
      // Only There and modal-governed be are fixed.
      const hasModal = q.practiceFormat !== 'slots' &&
        q.blocks.some(([partRole]) => partRole === '助動詞' || partRole === '助動詞＋否定');
      const answer = q.practiceFormat === 'slots' ? q.slots[target].ja : q.blocks[Number(target)][2];
      if (role === 'there' && q.unit === 'there') assert.deepEqual(labels, ['ほら、いる・あるのは'], context);
      else if (q.level === 1 && (role === 'support' || role === 'be')) {
        assert.deepEqual(labels, ['（→）する', '（＝）である'], context);
      } else if (role === 'be' && hasModal) assert.deepEqual(labels, ['（＝）である'], context);
      else assert.ok(labels.length >= 2, context);
    }
  }
});

test('recurring support and modifier menus have more than one possible correct label', () => {
  const menus = new Map();
  for (const q of data.examples) {
    for (const target of app.targetsFor(q)) {
      if (!app.usesTarget(q, target) || !app.isSupportRole(app.targetRole(q, target))) continue;
      const options = app.choicesFor(data, q, target);
      if (options.length < 2) continue;
      const labels = options.map(value => app.choiceLabel(q, target, value));
      const key = labels.join(' / ');
      const answer = options.findIndex(value => app.choiceMatches(q, { [target]: value }, target));
      if (!menus.has(key)) menus.set(key, []);
      menus.get(key).push(labels[answer]);
    }
  }
  for (const [labels, answers] of menus) {
    if (answers.length > 1) assert.ok(new Set(answers).size > 1, labels);
  }
});

test('pronouns keep their order and illustrated nouns are chosen from comparable subjects', () => {
  for (const q of data.examples) {
    for (const target of app.targetsFor(q).filter(id => app.targetRole(q, id) === 'S')) {
      const correct = q.practiceFormat === 'slots' ? q.slots.S.ja : q.blocks[Number(target)][2];
      const offered = app.choicesFor(data, q, target);
      if (q.level === 1 && correct === 'サッカーの試合') {
        assert.deepEqual(new Set(offered), new Set(['サッカーの試合', '野球の試合', 'バスケットボールの試合', 'テニスの試合']));
      } else if (basicSubjects.includes(correct)) {
        assert.deepEqual(offered, basicSubjects, q.id);
      } else {
        assert.ok(offered.includes(correct) && offered.length >= 2, q.id);
        assert.ok(offered.every(label => !basicSubjects.includes(label)), q.id);
      }
      for (const subject of offered) {
        assert.equal(app.choiceMatches(q, { [target]: subject }, target), subject === correct, q.id);
      }
    }
  }
});

test('picture menus compare like units, colors and owners', () => {
  for (const [id, role, format] of [
    ['pair-price-book', 'predicate', /^\d+円$/],
    ['pair-date-0', 'predicate', /^\d+月\d+日$/],
    ['pair-clock-3', 'predicate', /^\d+時$/],
    ['pair-distance-library', 'predicate', /^ここから\d+キロ$/],
    ['pair-length-watch', 'predicate', /^長さ\d+センチ$/],
    ['pair-owner-book', 'predicate', /の本$/],
    ['intro-your-bag', 'predicate', /のかばん$/],
    ['pair-color-umbrella', 'predicate', /^(赤|青|黄色|緑)$/],
  ]) {
    const options = app.choicesFor(data, get(id), role);
    assert.equal(options.length, 4);
    assert.ok(options.every(text => format.test(text)), id);
  }
});

test('identical visible choices keep the same order across exercises and levels', () => {
  const menus = new Map();
  for (const q of data.examples) {
    for (const target of app.targetsFor(q)) {
      const labels = app.choicesFor(data, q, target).map(value => app.choiceLabel(q, target, value));
      const key = JSON.stringify([...labels].sort());
      if (menus.has(key)) assert.deepEqual(labels, menus.get(key), q.id + ' ' + target);
      else menus.set(key, labels);
    }
  }
});

test('picture time menus follow the day or calendar from top to bottom', () => {
  const meals = ['朝食のときに', '昼食の前に', '夕食の前に', '夕食のあとに'];
  for (const [id, expected] of [
    ['level3-review-whether-wash-3', meals],
    ['build-wash-2', meals],
    ['build-close-2', meals],
    ['build-close-1', ['登校前に', '授業中に', '授業の終わりに', '放課後に']],
    ['build-go-1', ['月曜日に', '金曜日に', '土曜日に', '日曜日に']],
    ['build-run-3', ['春に', '夏に', '秋に', '冬に']],
    ['build-go-1-ongoing', ['先週', '昨日', '今', '明日']],
  ]) {
    const q = get(id);
    const target = app.targetsFor(q).find(id => ['time', '時'].includes(app.targetRole(q, id)));
    assert.deepEqual(app.choicesFor(data, q, target), expected, id);
  }
});

test('place menus retain the correct location and avoid visually overlapping choices', () => {
  const commonPlaces = ['家で', '学校で', '公園で', '図書館で'];
  for (const q of data.examples) {
    const target = app.targetsFor(q).find(id => ['place', '場所'].includes(app.targetRole(q, id)));
    const options = app.choicesFor(data, q, target);
    const correct = app.cardsFor(q).find(card => ['place', '場所'].includes(card.role));
    if (correct) assert.ok(options.includes(correct.text), q.id);
    if (commonPlaces.includes(correct?.text)) assert.deepEqual(options, commonPlaces, q.id);
    assert.ok(!(options.includes('家で') && options.includes('部屋で')), q.id);
    assert.ok(!(options.includes('バス停で') && options.includes('ここ')), q.id);
  }
});

test('table scenes still offer four places after filtering out overlapping locations', () => {
  for (const id of ['level2-might-taste-2', 'level2-often-cut-2', 'level3-q-did-cut-2-past', 'level3-what-did-cut-2-past']) {
    const q = get(id);
    const target = app.targetsFor(q).find(t => app.targetRole(q, t) === '場所');
    const options = app.choicesFor(data, q, target);
    assert.equal(options.length, 4, id);
    assert.ok(options.includes('テーブルで'), id);
    assert.ok(options.every(place => place.endsWith('で')), id);
    for (const ambiguous of ['机で', '台所で', '窓のそばで', '学校で', '家で']) {
      assert.ok(!options.includes(ambiguous), id + ' ' + ambiguous);
    }
  }
});

test('picture menus compare recipients, information, purposes and clock times with their peers', () => {
  for (const q of data.examples) {
    const scene = q.practiceFormat === 'slots' ? q : get(q.derivedFrom);
    for (const [index, card] of app.cardsFor(q).entries()) {
      let peers;
      if (card.role === 'P1' && ['tell', 'ask', 'teach'].includes(scene?.group)) {
        peers = '私 彼 彼女 あなた お母さん お父さん 友だち おじいちゃん おばあちゃん 先生 新しいクラスメート';
      } else if (card.role === 'P2' && ['tell', 'ask'].includes(scene?.group)) {
        peers = '予定 答え 時刻 質問 名前 値段 住所 日付';
      } else if (scene?.group === 'save' && card.role === 'P1') {
        assert.equal(card.text, 'おこづかい', q.id);
        peers = 'おこづかい シール ビー玉 貝がら';
      } else if (scene?.group === 'save' && card.role === 'P2') {
        peers = '新しい本のために 自転車のために ゲームのために カメラのために';
      } else if (card.role === 'P2' && card.text.endsWith('ために')) {
        peers = '部屋に入るために おもちゃを取り出すために 本を取り出すために 猫を外に出すために';
      } else if (['time', '時'].includes(card.role) && /^\d+時に$/.test(card.text)) {
        peers = '6時に 7時に 8時に 9時に';
      } else continue;
      const options = app.choicesFor(data, q, app.expectedTarget(q, index));
      assert.equal(options.length, 4, q.id);
      assert.ok(options.every(label => peers.split(' ').includes(label)), q.id);
    }
  }
});

test('picture choices distinguish the same person, object, location, and action across all levels', () => {
  const pairs = {
    P1: [
      ['友だち', '彼'], ['友だち', '彼女'], ['友だち', 'おとなりさん'],
      ['先生の質問', 'かんたんな質問'], ['まんが', '動物の本'], ['アニメ', 'テレビ番組'],
      ['サッカーの試合', 'テレビ番組'], ['楽しい歌', '好きな歌'],
      ['彼', 'おじいちゃん'], ['友だちのところ', 'おばあちゃんのところ'],
    ],
    P2: [
      ['地図', '絵'], ['カード', '手紙'], ['カード', 'シール'],
      ['名前', '質問'], ['予定', '時刻'],
    ],
    place: [['学校で', '校庭で'], ['木の下で', 'ベンチで'], ['外', '公園で']],
    predicate: [
      ['開ける', '閉じる'], ['教えている', '見せている'], ['見せている', '見ている'],
      ['使う', '持つ'], ['持つ', '持ってくる'], ['勉強する', '書く'],
      ['行く', '歩く'], ['来ている', '歩いている'], ['向かっている', '歩いている'],
    ],
    time: [['朝食のときに', '朝に']],
    頻度: [['よく', 'たいてい']],
  };
  for (const q of data.examples) {
    for (const [index, card] of app.cardsFor(q).entries()) {
      const target = app.expectedTarget(q, index);
      const role = { 場所: 'place', 時: 'time', 述語: 'predicate' }[card.role] ?? card.role;
      if (!pairs[role]) continue;
      const options = app.choicesFor(data, q, target);
      const labels = options.map(value => app.choiceLabel(q, target, value));
      assert.ok(options.includes(card.text), q.id);
      for (const [first, second] of pairs[role]) {
        assert.ok(!(labels.includes(first) && labels.includes(second)), q.id + ': ' + first + ' / ' + second);
      }
    }
  }
});

test('all slot-based predicate options use the form for that lesson, including the tense pictures', () => {
  for (const q of data.examples.filter(q => q.practiceFormat === 'slots')) {
    const options = app.choicesFor(data, q, 'predicate');
    const card = app.cardsFor(q).find(part => part.role === 'predicate');
    assert.equal(options.length, 4, q.id);
    assert.equal(new Set(options).size, options.length, q.id);
    assert.ok(options.includes(card.text), q.id);
    assert.ok(!options.includes(q.slots.support.ja), q.id);
    for (const text of options) {
      assert.doesNotMatch(text, /(?:ます|です|ました|でした|ません|途中|ことがある|[。．.])$/u, q.id);
      if (q.meaning === 'ongoing') assert.match(text, /[てで]いる$/u, q.id);
      else {
        assert.doesNotMatch(text, /(?:[てで]いる|[ただ])$/u, q.id);
        if (!q.slots.support.en) assert.match(text, /(?:[うくぐすつぬぶむる]|好き|ほしい)$/u, q.id);
      }
    }
  }
  for (const [id, label] of [
    ['build-go-1', '行く'], ['build-go-1-past', '行く'], ['build-study-1', '勉強する'],
    ['build-live-1', '住む'], ['build-wear-1', 'かぶる'], ['build-wear-2', '着る'],
    ['build-play-1', '遊ぶ'], ['build-play-1-ongoing', '遊んでいる'],
    ['build-ask-1', 'たずねる'], ['build-make-3', 'させる'],
    ['tense-rope-ongoing', '跳んでいる'], ['tense-rope-experience', '跳ぶ'],
  ]) assert.equal(get(id).slots.predicate.ja, label, id);
});

test('advanced picture choices and cards use Japanese with an English counterpart', () => {
  for (const q of data.examples.filter(q => q.practiceFormat !== 'slots')) {
    const targets = q.blocks.map((_, index) => app.expectedTarget(q, index));
    const answer = Object.fromEntries(targets.map((target, i) => [target, q.blocks[i][2]]));
    assert.deepEqual(app.cardsFor(q).map(card => card.text), Object.values(answer), q.id);
    assert.deepEqual(app.cardsFor(q).map(card => card.en), q.blocks.map(([, en]) => en), q.id);
    for (const [index, target] of targets.entries()) {
      const options = app.choicesFor(data, q, target);
      assert.ok(options.includes(answer[target]), q.id);
      if (q.practiceFormat === 'modifiers') {
        const [role] = q.blocks[index];
        const polaritySupports = ['する', 'した', 'である', 'であった', 'もっている', ...Object.values(data.level2Choices['否定'])];
        const roleChoices = ['述語', '述語の残り'].includes(role)
          ? data.examples.filter(item => item.practiceFormat === 'modifiers').flatMap(item =>
            item.blocks.filter(([category]) => role === category).map(([, , text]) => text))
          : ['support', 'be', '否定'].includes(role) ? polaritySupports
          : role === '助動詞＋否定' ? [...Object.values(data.level2Choices['助動詞']), ...Object.values(data.level2Choices['助動詞＋否定'])]
          : Object.values(data.level2Choices[role]);
        const allowed = role === 'S' ? [...basicSubjects, ...nounSubjects] : roleChoices;
        assert.ok(options.every(text => text === answer[target] || allowed.includes(text)), q.id);
      } else if (q.question && index === 0) {
        const questionWords = {
          whether: 'かどうか', what: 'なに（何）', who: 'だれ（誰）', where: 'どこ（何処）',
          when: 'いつ（何時）', why: 'なぜ（何故）', which: 'どれ・どの', how: 'どう', whose: 'だれの'
        };
        assert.equal(app.choiceLabel(q, target, answer[target]), questionWords[q.question.token], q.id);
        assert.deepEqual(options.map(value => app.choiceLabel(q, target, value)), Object.values(questionWords), q.id);
        const distractor = options.find(option => option !== answer[target]);
        assert.equal(app.choicesCorrect(q, { ...answer, [target]: distractor }), false, q.id);
      } else {
        const [role] = q.blocks[index];
        if (role === 'support' || role === '疑問の支え' || role === 'be') {
          const hasModal = q.blocks.some(([partRole]) => partRole === '助動詞' || partRole === '助動詞＋否定');
          const expected = q.level === 1 ? ['する', 'である'] : hasModal ? ['である']
            : q.question?.token === 'whether' || answer[target] === 'もっている'
              ? ['する', 'した', 'である', 'であった', 'もっている'] : ['する', 'した', 'である', 'であった'];
          assert.deepEqual(options, expected, q.id);
        } else {
          const predicate = ['述語', '述語の残り'].includes(role);
          const sameRole = data.examples.filter(item => item.practiceFormat === 'ordered' || (predicate && item.practiceFormat === 'modifiers')).flatMap(item =>
            item.blocks.filter(([category]) => category === role).map(([, , text]) => text));
          const expected = new Set([...sameRole, ...Object.values(data.level2Choices[role] ?? {})]);
          if (role === 'S') [...basicSubjects, ...nounSubjects].forEach(text => expected.add(text));
          assert.ok(options.every(text => expected.has(text)), q.id);
        }
      }
      assert.equal(options.length, new Set(options).size, q.id);
      assert.ok(options.every(text => /[\u3040-\u30ff\u3400-\u9fff]/u.test(text) && !/[a-z]/i.test(text)), q.id);
      if (['述語', '述語の残り'].includes(q.blocks[index][0])) {
        assert.ok(options.every(text => !/[?？]|(?:です|ます|ません|でした|ました|でしょう)か$/u.test(text)), q.id);
      }
    }
    assert.ok(app.choicesCorrect(q, answer), q.id);
    assert.equal(app.choicesCorrect(q, { ...answer, 0: answer[1] }), false, q.id);
    delete answer[0];
    assert.equal(app.choicesCorrect(q, answer), false, q.id);
  }
});

test('only progressive actions show an inflected predicate in the practice menu', () => {
  const predicateOptions = id => {
    const q = get(id);
    const target = q.practiceFormat === 'slots' ? 'predicate' : String(q.blocks.findIndex(([role]) => role === '述語'));
    return app.choicesFor(data, q, target);
  };
  for (const id of ['build-eat-1', 'level2-04', 'level3-q-did-stay-3-past', 'level3-q-do-need-3']) {
    assert.ok(predicateOptions(id).every(text => !/[てで]い(?:る|ます)$/u.test(text)), id);
  }
  for (const id of ['level3-37', 'level2-might-ing-wash-1-ongoing']) {
    assert.ok(predicateOptions(id).every(text => /[てで]いる$/u.test(text)), id);
  }
  assert.ok(predicateOptions('level3-q-have-tense-bicycle-experience').every(text => !/[ただ]$/u.test(text)));
  assert.ok(predicateOptions('level3-q-do-need-3').includes('要る'));
  assert.equal(get('level3-who-do-need-3').ja, '水が要るのはだれですか。');
});

test('each predicate choice in a block exercise follows the English construction', () => {
  for (const q of data.examples.filter(example => example.practiceFormat !== 'slots')) {
    const index = q.blocks.findIndex(([role]) => role === '述語' || role === '述語の残り');
    if (index < 0) {
      assert.ok(q.unit === 'there' || q.question?.target === 'predicate', q.id);
      continue;
    }
    const [role, english, correct] = q.blocks[index];
    const options = app.choicesFor(data, q, String(index));
    assert.equal(options.length, 4, q.id);
    assert.ok(options.includes(correct), q.id);
    const supports = q.blocks.filter(([r]) => app.isSupportRole(r)).map(([, en]) => en.toLowerCase());
    const be = supports.some(en => /^(?:am|is|are|was|were|be)(?: not)?$/.test(en));
    for (const label of options) {
      assert.doesNotMatch(label, /(?:です|ます|でした|ました|ません|途中|ことがある|[。．.])$|^(?:する|している)$/u, q.id);
      if (be && /^\w+ing\b/i.test(english)) assert.match(label, /[てで]いる$/u, q.id);
      else if (be || role === '述語の残り') assert.doesNotMatch(label, /[てで]いる$/u, q.id);
      else {
        assert.doesNotMatch(label, /[てで]いる$/u, q.id);
        assert.match(label, /(?:[うくぐすつぬぶむる]|好き|ほしい)$/u, q.id);
      }
    }
  }
  for (const [id, label] of [
    ['level2-not-live-2', '住む'], ['level2-not-wear-3', '着る'], ['level2-might-ing-ask-1-ongoing', 'たずねている'],
    ['level3-what-did-wear-3-past', '着る'], ['level3-when-do-wear-1', 'かぶる'],
    ['level3-where-did-ask-1-past', 'たずねる'], ['level3-q-ing-play-2-ongoing', '遊んでいる'],
  ]) assert.equal(get(id).blocks.find(([role]) => role === '述語')[2], label, id);
});

test('level four modal questions use the same choices and labels as level three', () => {
  for (const q of data.examples.filter(q => q.practiceFormat === 'ordered' && q.blocks.some(([role]) => role === '助動詞'))) {
    const modalIndex = q.blocks.findIndex(([role]) => role === '助動詞');
    const [, english, correct] = q.blocks[modalIndex];
    const choices = data.level2Choices['助動詞'];
    assert.equal(correct, choices[english.toLowerCase()], q.id);
    assert.deepEqual(new Set(app.choicesFor(data, q, String(modalIndex))), new Set(Object.values(choices)), q.id);
  }
});

test('level three modal choices include the meaning labels and exclude other parts of the sentence', () => {
  const q = get('level2-01');
  assert.deepEqual(new Set(app.choicesFor(data, q, '1')), new Set([
    '〜できる（可能だと言える）',
    '〜しなければならない（必要だと言える）', '〜したほうがいい（そう考えるのが自然）',
    '〜するかもしれない（言い切れないが、ありえる）',
  ]));
  assert.ok(!app.choicesFor(data, q, '1').includes('自転車'));
  assert.ok(app.choicesFor(data, get('level2-07'), '2').includes('ときどき'));

  const conditional = { ...q, blocks: q.blocks.map(block => [...block]) };
  conditional.blocks[1][2] = '条件しだいで大丈夫（可能だと言える）';
  const conditionalChoices = app.choicesFor(data, conditional, '1');
  assert.ok(conditionalChoices.includes(conditional.blocks[1][2]));
  assert.ok(!conditionalChoices.includes(q.blocks[1][2]));
});

test('level four picture choices keep likes distinct from wanting something', () => {
  for (const id of ['level3-16', 'level3-33', 'level3-01']) {
    const q = get(id);
    const index = q.blocks.findIndex(([role]) => role === '述語');
    const correct = q.blocks[index][2];
    const options = app.choicesFor(data, q, String(index));
    assert.equal(options.length, 4, id);
    assert.ok(options.includes(correct), id);
    assert.equal(options.includes('好き'), correct === '好き', id);
  }
});

test('support choices offer both symbols independently of the predicate', () => {
  const present = [['する', 'である'], ['（→）する', '（＝）である']];
  const basic = [['する', 'した', 'である', 'であった'], ['（→）する', '（→）した', '（＝）である', '（＝）であった']];
  const times = [[...basic[0], 'もっている'], [...basic[1], '（〜）もっている']];
  const polarity = [[...times[0], '〜しない', '〜しなかった', '〜ではない', '〜ではなかった', 'もっていない'],
    [...times[1], '（→）〜しない', '（→）〜しなかった', '（＝）〜ではない', '（＝）〜ではなかった', '（〜）もっていない']];
  const cases = [
    ['intro-swim-i', 'support', ...present],
    ['intro-like-i', 'support', ...present],
    ['intro-student', 'support', ...present],
    ['intro-here', 'support', ...present],
    ['level3-18', '1', ...present],
    ['level3-79', '1', ...basic],
    ['build-go-1', 'support', ...times],
    ['build-be-noun-1-past', 'support', ...times],
    ['build-eat-1-ongoing', 'support', ...basic],
    ['tense-bicycle-experience', 'support', ...times],
    ['level2-not-stand-3', '1', ...polarity],
    ['level2-be-not-be-noun-2-past', '1', ...polarity],
    ['level2-have-not-tense-bicycle-experience', '1', ...polarity],
    ['level2-be-often-be-adjective-1', '1', ...polarity],
    ['level2-10', '1',
      ['〜できる（可能だと言える）', '〜できない（可能だとは言えない）', '〜するかもしれない（言い切れないが、ありえる）', '〜しないかもしれない（言い切れないが、ありえる）'],
      ['〜できる（可能だと言える）', '〜できない（可能だとは言えない）', '〜するかもしれない（言い切れないが、ありえる）', '〜しないかもしれない（言い切れないが、ありえる）']],
    ['level2-14', '2', ['である'], ['（＝）である']],
    ['level3-01', '1', ...times],
    ['level3-03', '1', ...times],
    ['level3-two-whether-can-be-adjective-3', '3', ['である'], ['（＝）である']],
    ['level3-q-have-tense-bicycle-experience', '1', ...times],
  ];
  for (const [id, target, expectedValues, expectedLabels] of cases) {
    const q = get(id);
    const options = app.choicesFor(data, q, target);
    assert.deepEqual(options, expectedValues, id);
    assert.deepEqual(options.map(value => app.choiceLabel(q, target, value)), expectedLabels, id);
  }
  assert.equal(app.supportLabel('predicate', 'する'), 'する');
  assert.equal(app.supportLabel('頻度', 'いつも'), 'いつも');
  assert.equal(app.supportLabel('support', 'する'), '（→）する');
  assert.equal(app.supportLabel('be', 'である'), '（＝）である');
});

test('predicate symbols follow the underlying expression and never change the answer', () => {
  for (const [id, marker] of [
    ['intro-like-i', '→'], ['level3-18', '＝'], ['build-go-1-experience', '→'],
    ['build-be-noun-1-experience', '＝'], ['build-eat-1-ongoing', '＝'],
    ['level2-not-stand-3', '→'], ['level2-06', '＝'], ['level3-03', '＝'],
  ]) {
    const q = get(id);
    const target = app.targetsFor(q).find(id => ['predicate', '述語', '述語の残り', 'いるもの'].includes(app.targetRole(q, id)));
    for (const value of app.choicesFor(data, q, target)) {
      assert.equal(app.choiceLabel(q, target, value, true), '（' + marker + '）' + value, id);
      if (q.level > 1) assert.equal(app.choiceLabel(q, target, value, false), value, id);
    }
  }
});
