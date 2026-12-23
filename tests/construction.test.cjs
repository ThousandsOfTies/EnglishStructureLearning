'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const draft = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/construction-examples.json'), 'utf8'));
const basic = draft.examples.filter(q => q.level === 2 && q.practiceFormat === 'slots');
const get = id => basic.find(q => q.id === 'build-' + id);

test('the original 100 groups retain their active core scenes', () => {
  const core = basic.filter(q => q.contrastFamily === q.id && q.group !== 'tense-pictures' && q.variant <= 3);
  assert.equal(core.length, 299);
  const coreGroups = draft.groups.filter(q => !q.key.startsWith('pronouns-') && !['tense-pictures', 'be-location'].includes(q.key));
  assert.equal(coreGroups.length, 100);
  for (const group of coreGroups) assert.equal(core.filter(q => q.group === group.key).length, group.key === 'bring' ? 2 : 3);
});

test('connectors stay with the predicate and leave the target in P', () => {
  for (const [id, predicate, target] of [
    ['go-1', 'go to', 'the park'], ['look-1', 'look at', 'the moon'],
    ['listen-1', 'listen to', 'music'], ['wait-1', 'wait for', 'the bus'],
  ]) {
    assert.equal(get(id).slots.predicate.en.replace(/^(looks|listens|waits)\b/, word => word.slice(0,-1)), predicate);
    assert.equal(get(id).slots.P1.en, target);
  }
});

test('be goes in the support slot and nouns and adjectives stay in the predicate', () => {
  assert.deepEqual(get('be-noun-1').slots.support, {ja: 'である', en: 'am'});
  assert.deepEqual(get('be-noun-1').slots.predicate, {ja: '生徒', en: 'a student'});
  assert.deepEqual(get('be-adjective-1').slots.support, {ja: 'である', en: 'is'});
  assert.deepEqual(get('be-adjective-1').slots.predicate, {ja: 'うれしい', en: 'happy'});
  for (const q of basic.filter(q => q.group.startsWith('be-'))) {
    assert.deepEqual(q.slots.P1, {ja: '', en: ''});
    assert.deepEqual(q.slots.P2, {ja: '', en: ''});
  }
});

test('the new be scenes pair present and past forms with the same subject and predicate', () => {
  const scenes = [
    ['be-noun-4', 'I', 'am', 'was', 'a class helper'],
    ['be-adjective-4', 'She', 'is', 'was', 'sleepy'],
    ['be-adjective-5', 'They', 'are', 'were', 'ready'],
  ];
  for (const [id, subject, presentBe, pastBe, predicate] of scenes) {
    const present = get(id);
    const past = get(id + '-past');
    assert.equal(present.en, `${subject} ${presentBe} ${predicate}.`);
    assert.equal(past.en, `${subject} ${pastBe} ${predicate} yesterday.`);
    assert.deepEqual(present.slots.S, past.slots.S);
    assert.deepEqual(present.slots.predicate, past.slots.predicate);
    assert.deepEqual(present.slots.support, {ja: 'である', en: presentBe});
    assert.deepEqual(past.slots.support, {ja: 'であった', en: pastBe});
    assert.equal(present.meaning, 'state');
    assert.equal(past.statePredicate, true);
    assert.equal(past.contrastFamily, present.id);
  }
});

test('beginner time cards use short phrases without a second clause', () => {
  for (const q of draft.examples.filter(q => q.level <= 2)) {
    assert.doesNotMatch(q.slots?.time?.en ?? '', /^when\b/i, q.id);
  }
  for (const [id, en, ja] of [
    ['close-2', 'before dinner', '夕食の前に'],
    ['close-3', 'at night', '夜に'],
    ['close-3-past', 'last night', '昨夜'],
    ['help-3', 'after school', '放課後に'],
  ]) {
    const q = get(id);
    assert.deepEqual(q.slots.time, { en, ja }, id);
    assert.ok(q.en.endsWith(en + '.') && q.ja.includes(ja), id);
  }
});

test('location and invitation targets cannot leak into the time slot', () => {
  assert.equal(get('wait-2').slots.place.en, 'here');
  for (const q of draft.examples.filter(q => q.derivedFrom === 'build-wait-1')) {
    assert.deepEqual(q.blocks.find(([role]) => role === '場所'), ['場所', 'at the bus stop', 'バス停で'], q.id);
  }
  for (const q of basic) assert.match(q.slots.time.en, /^(?:$|at (?:six|seven|eight)|on Sundays|on sports day|on birthdays|on my birthday|every day|every morning|in summer|on rainy days|at night|before dinner|at breakfast|before lunch|for breakfast|in the morning|before school|once a week|on weekends|after school|at lunchtime|after dinner|in class|on Saturdays|today|now|yesterday|last night|last year|since April|since this morning|once a year|at the end of class|at the start of the school year|on the first day of school)$/);
  for (const q of basic.filter(q => q.group === 'invite')) {
    const [person, party] = [
      ['your friend', 'to your birthday party'], ['a friend', 'to the birthday party'],
      ['me', 'to her birthday party'],
    ][q.variant - 1];
    assert.deepEqual([q.slots.P1.en, q.slots.P2.en, q.slots.place.en], [person, party, 'at home'], q.id);
    assert.match(q.ja, /家で誕生日会に.+を招/, q.id);
  }
  const question = draft.examples.find(q => q.id === 'level3-q-did-invite-2-past');
  assert.deepEqual(question.blocks.slice(4, 7), [
    ['P1', 'a friend', '友だち'], ['P2', 'to the birthday party', '誕生日会に'], ['場所', 'at home', '家で'],
  ]);
});

test('verb complements and scene locations use different slots in every tense', () => {
  for (const [id, role, phrase] of [
    ['come-1', 'P1', 'here'], ['come-2', 'P1', 'this room'],
    ['stay-2', 'P1', 'in a tent'], ['live-1', 'P1', 'in a small house'],
    ['put-1', 'P2', 'on the desk'], ['pour-1', 'P2', 'into a cup'],
    ['bring-2', 'P2', 'to school'], ['keep-2', 'P2', 'in a little box'],
    ['run-1', 'place', 'in the park'], ['wait-1', 'place', 'at the bus stop'], ['wait-2', 'place', 'here'],
    ['move-1', 'place', 'at home'], ['sit-1', 'place', 'on a bench'],
  ]) {
    const family = get(id).contrastFamily;
    for (const q of basic.filter(example => example.contrastFamily === family)) {
      assert.equal(q.slots[role].en, phrase, q.id);
      if (role !== 'place') assert.equal(q.slots.place.en, '', q.id);
    }
  }
});

test('filled slots reconstruct the exact complete English sentence', () => {
  for (const q of basic) {
    const slots = ['S', 'support', 'predicate', 'P1', 'P2', 'place', 'time'].map(k => q.slots[k].en).filter(Boolean);
    assert.equal(slots.join(' ') + '.', q.en, q.id);
    const leadingSupport = q.en.slice(q.slots.S.en.length + 1).match(/^(am|is|are|was|were|have|has)\b/);
    const possessiveHave = q.slots.predicate.en === 'have' || q.slots.predicate.en === 'has';
    assert.equal(q.slots.support.en, possessiveHave ? '' : leadingSupport?.[0] ?? '', q.id);
    assert.ok(q.slots.support.ja, q.id);
    if (!leadingSupport) assert.equal(q.slots.support.ja, q.meaning === 'past' ? 'した' : 'する', q.id);
    assert.ok(q.slots.predicate.ja, q.id);
  }
});

test('P1 and P2 distinguish recipient/thing from object/description', () => {
  assert.deepEqual([get('give-1').slots.P1.en, get('give-1').slots.P2.en], ['him', 'a sticker']);
  assert.deepEqual([get('call-3').slots.P1.en, get('call-3').slots.P2.en], ['their dog', 'Pochi']);
  assert.deepEqual([get('keep-1').slots.P1.en, get('keep-1').slots.P2.en], ['our room', 'clean']);
  assert.deepEqual([get('make-3').slots.P1.en, get('make-3').slots.P2.en], ['her', 'happy']);
  for (const q of basic.filter(q => q.group === 'bake')) {
    assert.equal(q.slots.P1.en, ['a banana cake', 'cookies', 'bread'][q.variant - 1], q.id);
    assert.deepEqual(q.slots.P2, {ja: 'お母さんと', en: 'with Mom'}, q.id);
    assert.match(q.ja, /台所でお母さんと.+を焼/, q.id);
  }
  const bakeQuestion = draft.examples.find(q => q.id === 'level3-q-can-bake-3');
  assert.deepEqual(bakeQuestion.blocks.filter(([role]) => role === 'P1' || role === 'P2'), [
    ['P1', 'bread', 'パン'], ['P2', 'with Mom', 'お母さんと'],
  ]);
});

test('each selectable level has its requested number of examples', () => {
  const foundation = require('../data/foundation-lessons.json');
  assert.deepEqual([1,2,3,4].map(level => draft.examples.filter(q => q.level === level).length),
    [foundation.length + 4 + 107, 1243, 198, 392]);
  assert.deepEqual(draft.levels.map(q => q.id), [1,2,3,4]);
  assert.equal(new Set(draft.examples.map(q => q.id)).size, draft.examples.length);
});

test('the foundation covers the core verbs, roles and states used in later lessons', () => {
  const intro = draft.examples.filter(q => q.level === 1 && q.slots);
  const core = basic.filter(q => q.id.startsWith('build-') && q.contrastFamily === q.id);
  const families = new Set(intro.map(q => q.group));
  for (const q of core) assert.ok(families.has(q.group), q.group);
  assert.equal(new Set(intro.map(q => q.en)).size, intro.length);
  const complements = new Set(intro.filter(q => q.slots.support.en).map(q => q.slots.predicate.en));
  for (const q of core.filter(q => q.group.startsWith('be-'))) {
    assert.ok(complements.has(q.slots.predicate.en), q.en);
  }
  for (const word of ['cold', 'tired', 'tall', 'heavy']) assert.ok(complements.has(word), word);
  for (const q of intro) assert.equal(q.slots.place.en + q.slots.time.en, '', q.id);
  for (const [id, p2] of [['intro-put', 'on the desk'], ['intro-flower', 'a flower'],
    ['intro-make-happy', 'happy'], ['intro-keep', 'clean'], ['intro-call-name', 'Pochi']]) {
    assert.equal(intro.find(q => q.id === id).slots.P2.en, p2);
  }
});

test('every upper lesson points to a present foundation and keeps the structure of its source scene', () => {
  const byId = new Map(draft.examples.map(q => [q.id, q]));
  for (const q of draft.examples) {
    if (q.level === 1) {
      assert.equal(q.foundationId, undefined, q.id);
      continue;
    }
    const foundation = byId.get(q.foundationId);
    assert.equal(foundation?.level, 1, q.id);
    const source = q.derivedFrom || q.contrastFamily;
    if (source && source !== q.id) assert.equal(foundation.id, byId.get(source).foundationId, q.id);
    if (q.id !== q.contrastFamily || !q.id.startsWith('build-')) continue;
    assert.equal(foundation.group, q.group, q.id);
    assert.equal(foundation.frame, q.frame, q.id);
    const predicateEnding = lesson => lesson.slots.predicate.en.split(' ').slice(1);
    assert.deepEqual(predicateEnding(foundation), predicateEnding(q), q.id);
    if (q.group.startsWith('be-')) assert.equal(foundation.slots.predicate.en, q.slots.predicate.en, q.id);
    if (q.frame === 'object-purpose' || q.frame === 'object-companion') {
      assert.equal(foundation.slots.P2.en.split(' ')[0], q.slots.P2.en.split(' ')[0], q.id);
    }
  }
  for (const [upper, basic] of Object.entries({
    'build-hear-1': 'intro-hear-birds', 'build-hear-3': 'intro-hear',
    'build-keep-1': 'intro-keep', 'build-keep-2': 'intro-keep-in',
    'build-stop-1': 'intro-stop', 'level2-26': 'intro-stop-walking',
    'build-practice-3': 'intro-practice', 'build-practice-1': 'intro-practice-piano',
    'pronoun-reflexive-1': 'intro-draw-myself', 'pronoun-possessive-3': 'intro-carry-my-bag',
    'level3-53': 'intro-your-bag', 'level3-65': 'intro-soup-good', 'level3-66': 'intro-game-fun',
    'level3-67': 'intro-school-by-bus', 'level3-68': 'intro-open-with-key', 'level3-69': 'intro-help-you',
    'level3-73': 'intro-age', 'level3-74': 'intro-many-books',
    'level3-75': 'intro-many-stickers', 'level3-76': 'intro-see-birds', 'level3-79': 'level3-18',
  })) assert.equal(byId.get(upper).foundationId, basic, upper);
});

test('derived practice fills every tense and support combination from the Level 1 scenes', () => {
  const derived = draft.examples.filter(q => q.derivedFrom);
  // Questions with two supports are picked one by one instead of ten per combination.
  const twoSupports = derived.filter(q => q.id.startsWith('level3-two-'));
  assert.equal(twoSupports.length, 10);
  const review = derived.filter(q => q.id.startsWith('level3-review-'));
  assert.equal(review.length, 35);
  for (const unit of ['whether', 'what', 'who', 'where', 'when', 'why']) {
    assert.equal(review.filter(q => q.level === 4 && q.unit === unit).length, unit === 'where' ? 5 : 6, unit);
  }
  const questions = draft.examples.filter(q => q.level === 4);
  assert.equal(new Set(questions.map(q => q.en.toLowerCase())).size, questions.length);
  const cells = {};
  for (const q of derived.filter(q => !twoSupports.includes(q) && !review.includes(q))) {
    const cell = q.id.slice(0, q.id.length - q.derivedFrom.replace(/^build-/, '').length - 1);
    (cells[cell] ??= []).push(q);
  }
  const lunchQuestion = draft.examples.find(q => q.id === 'level3-q-do-eat-lunch-at-school');
  assert.equal(lunchQuestion.en, 'Does she eat her lunch at school every day?');
  assert.ok(!draft.examples.some(q => q.id === 'level3-q-do-open-1'));
  cells['level3-q-do'].push(lunchQuestion);
  const readingQuestion = draft.examples.find(q => q.id === 'level3-q-do-read-picture-books-at-home');
  assert.equal(readingQuestion.en, 'Do they read picture books at home every day?');
  assert.ok(!draft.examples.some(q => q.id === 'level3-q-do-lift-3'));
  cells['level3-q-do'].push(readingQuestion);
  const singingQuestion = draft.examples.find(q => q.id === 'level3-q-did-sing-at-school');
  assert.equal(singingQuestion.en, 'Did she sing a song at school yesterday?');
  assert.ok(!draft.examples.some(q => q.id === 'level3-q-did-learn-1-past'));
  cells['level3-q-did'].push(singingQuestion);
  const singTogether = draft.examples.find(q => q.id === 'level3-q-can-sing-with-a-friend');
  assert.equal(singTogether.en, 'Can you sing a song with your friend at home?');
  assert.deepEqual(singTogether.blocks.slice(3, 6), [
    ['述語', 'sing', '歌う'], ['P1', 'a song', '歌'], ['P2', 'with your friend', '友だちと'],
  ]);
  assert.ok(!draft.examples.some(q => q.id === 'level3-q-can-teach-2'));
  cells['level3-q-can'].push(singTogether);
  const eatingQuestion = draft.examples.find(q => q.id === 'level3-what-do-eat-at-home');
  assert.equal(eatingQuestion.en, 'What does she eat at home every day?');
  assert.ok(!draft.examples.some(q => q.id === 'level3-what-do-taste-2'));
  cells['level3-what-do'].push(eatingQuestion);
  assert.deepEqual(Object.keys(cells).sort(), [
    'level2-be-not', 'level2-be-often', 'level2-can', 'level2-did-not', 'level2-has-not', 'level2-have-not', 'level2-might',
    'level2-might-ing', 'level2-must', 'level2-not', 'level2-not-ing', 'level2-often', 'level2-should',
    'level3-q-be', 'level3-q-can', 'level3-q-did', 'level3-q-do', 'level3-q-has', 'level3-q-have', 'level3-q-ing',
    'level3-what-can', 'level3-what-did', 'level3-what-do', 'level3-what-ing', 'level3-when-did', 'level3-when-do',
    'level3-where-did', 'level3-where-do', 'level3-where-ing', 'level3-who-did', 'level3-who-do', 'level3-who-ing',
  ].sort());
  for (const [cell, examples] of Object.entries(cells)) {
    const modalCounts = { 'level2-can': 18, 'level2-might': 14, 'level2-should': 20, 'level2-must': 20 };
    if (cell in modalCounts) {
      assert.equal(examples.length, modalCounts[cell], cell);
      continue;
    }
    assert.ok(examples.length >= 5 && examples.length <= 10, cell);
    if (['level3-where-do', 'level3-where-did'].includes(cell)) assert.equal(examples.length, 8, cell);
    else if (['level3-who-ing', 'level3-when-did', 'level3-where-ing'].includes(cell)) assert.equal(examples.length, 9, cell);
    else if (!/be-often|when-do|what-can/.test(cell)) assert.equal(examples.length, 10, cell);
  }
  const level1 = new Map(basic.map(q => [q.id, q]));
  const baseForm = new Set(['do', 'does', 'did', 'do not', 'does not', 'did not', 'can', 'might', 'must', 'should']);
  for (const q of derived) {
    const source = level1.get(q.derivedFrom);
    assert.ok(source, q.id);
    assert.equal(q.theme, source.theme, q.id);
    if (!q.en.startsWith('Have ')) assert.equal(q.base, source.en, q.id);
    assert.doesNotMatch(q.ja, /[a-z]/i, q.id);
    assert.match(q.ja, q.question ? /か。$/u : /。$/u, q.id);
    const support = q.blocks.find(([role, text]) => text && ['否定', '助動詞', '疑問の支え'].includes(role));
    const predicate = q.blocks.find(([role]) => role === '述語');
    if (support && baseForm.has(support[1].toLowerCase()) && source.group !== 'tense-pictures') {
      // After do, did and the modals the next verb returns to its base form: eat, or be in might be eating.
      const be = q.blocks.find(([role]) => role === 'be');
      if (be) assert.equal(be[1], 'be', q.id);
      else assert.equal(predicate[1].split(' ')[0], source.group, q.id);
    }
  }
});

test('state verbs stay simple while ongoing actions are be plus ing', () => {
  const states = new Set(['like','love','want','need','hear','see','feel','live']);
  for (const q of basic.filter(q => states.has(q.group))) {
    assert.equal(q.meaning, 'state');
    assert.doesNotMatch(q.slots.predicate.en, /\bing\b/);
  }
  for (const q of basic.filter(q => q.meaning === 'ongoing')) {
    const subject = q.slots.S.en;
    const expectedBe = subject === 'I' ? 'am' : ['You','We','They'].includes(subject) ? 'are' : 'is';
    assert.equal(q.slots.support.en, expectedBe, q.id);
    assert.match(q.slots.predicate.en, /\b\w+ing\b/, q.id);
    if (q.group === 'comparison') assert.ok(['', 'today', 'in class'].includes(q.slots.time.en));
    else assert.equal(q.slots.time.en, q.group === 'tense-pictures' ? '' : 'now');
  }
});

test('contrast families preserve the scene participants and include real irregular past forms', () => {
  for (const [id, verb] of [['go-1','went'],['swim-1','swam'],['write-1','wrote'],['give-1','gave'],['take-1','took'],['build-1','built']]) {
    const current = get(id), previous = get(id + '-past');
    assert.equal(previous.slots.predicate.en.split(' ')[0], verb);
    for (const role of ['S','P1','P2','place']) assert.deepEqual(previous.slots[role], current.slots[role]);
    assert.equal(previous.scene.speakerTime, '今');
    assert.equal(previous.scene.eventTime, '昨日');
  }
  assert.equal(get('read-1-past').note.includes('/red/'), true);
  for (const [id, adjective, be] of [['be-adjective-1-past', 'うれしい', 'was'], ['be-adjective-2-past', 'いそがしい', 'was'], ['be-adjective-3-past', '静か', 'were']]) {
    const q = get(id);
    assert.deepEqual(q.slots.support, {ja: 'であった', en: be});
    assert.equal(q.slots.predicate.ja, adjective);
  }
});

test('every Level 2 tense comparison follows the simple past with the same scene in the present perfect', () => {
  const pasts = basic.filter(q => q.meaning === 'past' && q.contrastFamily);
  assert.equal(pasts.length, 286);
  assert.equal(basic.filter(q => q.meaning === 'experience').length, pasts.length);
  for (const past of pasts) {
    const perfect = basic[basic.indexOf(past) + 1];
    assert.equal(perfect.meaning, 'experience', past.id);
    assert.equal(perfect.contrastFamily, past.contrastFamily, past.id);
    assert.equal(perfect.foundationId, past.foundationId, past.id);
    for (const role of ['S', 'P1', 'P2', 'place']) assert.deepEqual(perfect.slots[role], past.slots[role], past.id);
    assert.doesNotMatch(perfect.en, /\b(?:yesterday|last year|last night|ago)\b/i, past.id);
    assert.match(perfect.ja, /今/u, past.id);
  }
  for (const [id, en] of [['swim-1', 'swum'], ['give-3', 'given'], ['write-2', 'written'], ['wake-1', 'woken up'],
    ['take-1', 'taken'], ['show-2', 'shown'], ['walk-3', 'walked through'], ['wait-1', 'waited for'],
    ['go-1', 'been to'], ['go-3', 'gone to'], ['be-adjective-4', 'been sleepy']]) {
    assert.equal(get(id + '-experience').slots.predicate.en, en, id);
  }
  assert.equal(get('wash-1-experience').ja, '彼女は流し台で手を洗って、今はきれいになっています。');
  assert.equal(get('be-noun-1-experience').en, 'I have been a student since April.');
});

test('personal pronouns cover subject, object, possessive and reflexive forms with explicit viewpoints', () => {
  const expected = {
    subject: ['I','You','He','She','It','We','They'],
    object: ['me','you','him','her','it','us','them'],
    possessive: ['my','your','his','her','its','our','their'],
    reflexive: ['myself','yourself','himself','herself','itself','ourselves','yourselves','themselves'],
  };
  for (const [category, forms] of Object.entries(expected)) {
    const examples = basic.filter(q => q.pronounFocus?.category === category);
    assert.deepEqual([...new Set(examples.map(q => q.pronounFocus.form))].sort(), forms.sort());
    for (const q of examples) {
      assert.ok(q.scene.speaker && q.scene.viewpoint, q.id);
      assert.equal(Boolean(q.scene.listener), /\b(?:you|your|yours|yourself|yourselves)\b/i.test(q.en), q.id);
      if (q.scene.listener && q.ja.includes('あなたたち')) assert.match(q.scene.listener, /紫の服/, q.id);
    }
  }
  assert.equal(draft.counts.pronounPractice, 32);
});

test('independent possessives stay out of statements, questions and answer menus', () => {
  for (const q of draft.examples) {
    assert.notEqual(q.pronounFocus?.category, 'independent', q.id);
    assert.doesNotMatch(q.en, /\b(?:mine|yours|hers|ours|theirs)\b|\bhis[.?!]$/i, q.id);
  }
  for (const word of ['mine', 'yours', 'his', 'hers', 'ours', 'theirs']) {
    assert.equal(draft.level2Choices['述語'][word], undefined, word);
  }
  for (const id of ['intro-your-bag', 'pronoun-possessive-3', 'pair-owner-book', 'ask-owner-book']) {
    assert.ok(draft.examples.some(q => q.id === id), id);
  }
});

test('advanced blocks reconstruct English with silent question and support blocks omitted', () => {
  for (const q of draft.examples.filter(q => q.practiceFormat !== 'slots')) {
    const silent = q.blocks.filter(([, text]) => !text);
    const expected = q.question?.spoken === false ? [['question-marker', '', 'かどうか']] : [];
    const firstSpokenAfterQuestion = q.blocks.slice(1).find(([, text]) => text);
    const silentSupport = q.blocks.find(([role, text]) => role === 'support' && !text);
    if (silentSupport) {
      // Only the present-tense frequency pattern and Who-as-subject keep the Level 1 support silent.
      const frequency = q.blocks.some(([role]) => role === '頻度') && silentSupport[2] === 'する';
      const subjectQuestion = q.question?.target === 'S' && firstSpokenAfterQuestion?.[0] === '述語';
      assert.ok(frequency || subjectQuestion, q.id);
      assert.ok(['する', 'した'].includes(silentSupport[2]), q.id);
      expected.push(silentSupport);
    }
    assert.deepEqual(silent, expected, q.id);
    assert.equal(q.blocks.map(([, text]) => text).filter(Boolean).join(' ') + (q.question ? '?' : '.'), q.en);
    assert.doesNotMatch(q.en, /\bwhether\b/i);
    if (q.question) assert.equal(q.question.spoken, q.question.token !== 'whether');
  }
});

test('questions about the subject preserve the subject position without do', () => {
  const subjectQuestion = draft.examples.find(q => q.id === 'level3-06');
  assert.equal(subjectQuestion.question.target, 'S');
  assert.equal(subjectQuestion.en, 'Who gives you a sticker at school?');
  assert.doesNotMatch(subjectQuestion.en, /\bdo(?:es)?\b/i);
});

test('derived cutting, keeping and spelling exercises use corrected practice wording', () => {
  for (const q of basic) {
    if (q.group === 'cut' && q.meaning === 'ongoing') assert.equal(q.slots.predicate.en, 'cutting');
    if (q.group === 'keep' && q.meaning === 'ongoing') assert.equal(q.slots.predicate.ja, 'しまっている');
    assert.doesNotMatch(q.ja + Object.values(q.slots).map(slot => slot.ja).join(''), /[a-z]/i, q.id);
  }
});

test('each picture activity has four complete forms using the same participants and object', () => {
  const pictures = basic.filter(q => q.group === 'tense-pictures');
  const families = new Set(pictures.map(q => q.contrastFamily));
  assert.equal(families.size, 10);
  for (const family of families) {
    const variants = pictures.filter(q => q.contrastFamily === family);
    assert.deepEqual(variants.map(q => q.meaning), ['routine', 'ongoing', 'past', 'experience']);
    assert.match(variants[3].en, /^I have /);
    if (family === 'tense-flowers') {
      assert.equal(variants[3].ja, '私は花に水をやって、今も水やりが済んだ状態が続いている。');
      assert.deepEqual(variants[3].slots.predicate, {ja: '水をやる', en: 'watered'});
      assert.equal(variants[3].participleJa, '水やりした');
    } else assert.match(variants[3].ja, /今もその経験をもっている。$/u);
    for (const q of variants) {
      assert.deepEqual(q.slots.P1, variants[0].slots.P1);
      assert.equal(q.slots.S.en, 'I');
    }
  }
  const rope = pictures.filter(q => q.contrastFamily === 'tense-rope');
  assert.deepEqual(rope.map(q => q.slots.predicate.en), ['jump', 'jumping', 'jumped', 'jumped']);
  assert.deepEqual(rope[3].slots.P1, {ja: 'ロープ', en: 'rope'});
  const question = draft.examples.find(q => q.id === 'level3-q-have-tense-rope-experience');
  assert.deepEqual(question.blocks.slice(-2), [['述語', 'jumped', '跳ぶ'], ['P1', 'rope', 'ロープ']]);
  assert.equal(question.participleJa, '跳んだ');
  assert.equal(question.ja, 'あなたは今までになわとびをしたことがありますか。つまり、今、その経験をもっていますか。');
});

test('every advanced exercise has a playable earlier statement', () => {
  const byId = new Map(draft.examples.map(q => [q.id, q]));
  for (const q of draft.examples.filter(q => q.level >= 3)) {
    const base = byId.get(q.practiceBaseId);
    assert.ok(base && base.level < 3 && q.base, q.id);
    if (q.level === 3 || q.id.startsWith('ask-')) assert.equal(base.en, q.base, q.id);
  }
});

test('question families cover both uses of Who, owners and four kinds of measurement', () => {
  const questions = draft.examples.filter(q => q.level === 4);
  const who = questions.filter(q => q.question.token === 'who');
  assert.equal(who.length, 61);
  assert.equal(who.filter(q => q.question.target === 'P1').length, 21);
  assert.equal(who.filter(q => q.question.target === 'S').length, 40);
  const subject = who.find(q => q.en === 'Who called Grandma yesterday?');
  const object = who.find(q => q.en === 'Who did he call yesterday?');
  assert.equal(subject.practiceBaseId, object.practiceBaseId);
  assert.equal(subject.blocks[1][1], '');
  assert.equal(object.blocks[1][1], 'did');
  assert.equal(questions.filter(q => q.question.token === 'whose').length, 10);
  for (const word of ['much', 'often', 'long', 'far']) {
    assert.equal(questions.filter(q => q.en.startsWith('How ' + word + ' ')).length, 6);
  }
});
