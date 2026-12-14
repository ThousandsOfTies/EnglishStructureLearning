'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { app, data } = require('./fixtures.cjs');
const manifest = require('../../data/construction-illustrations.json');
const { attachIllustrations, createSceneArtwork } = require('../../src/ui/scene-artwork.js');

test('reading voices omit localized iPad effects from the picker and playback', () => {
  const voice = (name, voiceURI = name) => ({ name, voiceURI, lang: 'en-US' });
  const effects = ['Albert', 'Bad News', 'Bahh', 'ベル', 'Boing', 'Bubbles', 'Cellos',
    '震え', 'Good News', '道化', 'オルガン', 'スーパースター'].map(name => voice(name));
  effects.push({ ...voice('別の表示名', 'com.apple.speech.synthesis.voice.Bells'), default: true });
  const ordinary = ['Samantha', 'Fred', 'Junior', 'Kathy', 'Ralph'].map(name => voice(name));
  const available = [...effects, ordinary[1], ordinary[0], ...ordinary.slice(2)];
  const result = app.readingVoices(available, effects[0].voiceURI);
  assert.deepEqual(new Set(result.voices), new Set(ordinary));
  assert.equal(result.preferred, ordinary[0]);
  assert.equal(app.readingVoices(available, 'Kathy').preferred, ordinary[3]);
  assert.equal(app.readingVoices(effects, '').onlyNovelty, true);
  assert.equal(app.readingVoices([], '').onlyNovelty, false);
  const ava = voice('Microsoft Ava Online (Natural) - English (United States)');
  assert.equal(app.readingVoices([ava, ...available], '').preferred, ava);
  const google = voice('Google US English');
  const david = voice('Microsoft David - English (United States)');
  assert.equal(app.readingVoices([david, google], '').preferred, google);
  assert.equal(app.readingVoices([david], '').preferred, null);
});

const examples = structuredClone(data.examples);
attachIllustrations(examples, manifest);
const { visualKey } = createSceneArtwork();
const byId = new Map(examples.map(q => [q.id, q]));
const choicesFor = q => app.listeningChoices(q, examples, visualKey);
const sentences = id => choicesFor(byId.get(id)).map(q => q.en);

test('every listening prompt has four distinct pictures and spoken choices in a stable order', () => {
  assert.equal(visualKey(byId.get('intro-make-hat')), visualKey(byId.get('intro-make-by-folding')));
  assert.equal(byId.get('intro-help').image.split('?')[0], byId.get('build-help-3').image.split('?')[0]);
  assert.notEqual(visualKey(byId.get('intro-help')), visualKey(byId.get('build-help-3')));
  const layouts = new Map();
  for (const q of examples) {
    const choices = choicesFor(q);
    assert.equal(choices.length, 4, q.id);
    assert.equal(new Set(choices.map(visualKey)).size, 4, q.id);
    assert.equal(new Set(choices.map(item => item.en.toLowerCase())).size, 4, q.id);
    assert.ok(choices.includes(q), q.id);
    assert.ok(choices.every(item => item.level <= q.level && Boolean(item.question) === Boolean(q.question)), q.id);
    const ids = choices.map(item => item.id);
    const key = [...ids].sort().join(' ');
    if (layouts.has(key)) assert.deepEqual(ids, layouts.get(key), q.id);
    layouts.set(key, ids);
    if (q.en === 'Must we be quiet in the library?') {
      assert.deepEqual(new Set(choices.map(item => item.unit)), new Set(['whether', 'where', 'why', 'who']));
    }
  }
});

test('beginner choices contrast one feature or two pairs, with no higher-level outlier clues', () => {
  assert.deepEqual(sentences('intro-swim-i'), ['I swim.', 'You swim.', 'I cry.', 'You cry.']);
  assert.deepEqual(sentences('intro-quiet-we'), ['She is sleepy.', 'She is tired.', 'We are quiet.', 'They are ready.']);
  assert.ok(sentences('intro-fasten').every(en => en.startsWith('You ')));
  for (const q of examples.filter(item => item.level === 1)) {
    const choices = choicesFor(q);
    const layout = choices.map(visualKey);
    for (const item of choices) assert.deepEqual(choicesFor(item).map(visualKey), layout, q.id);
    const firstWords = choices.map(item => item.en.split(' ')[0]);
    assert.ok(firstWords.every(word => firstWords.filter(w => w === word).length !== 3), q.id);
    const family = item => item.listeningFamily || item.contrastFamily || item.id;
    const others = choices.filter(item => item !== q);
    assert.ok(!others.every(item => family(item) === family(others[0])) || family(others[0]) === family(q), q.id);
  }
});

test('singular and plural books have separate pictures on the same You read board', () => {
  const reading = ['You read books.', 'You read a book.', 'You read a comic.', 'You read an animal book.'];
  for (const id of ['pair-simple-20', 'pair-simple-37']) {
    assert.deepEqual(sentences(id), reading);
  }
  for (const prefix of ['pair-simple-', 'pair-scene-']) {
    const plural = byId.get(prefix + '20');
    const single = byId.get(prefix + '37');
    assert.notDeepEqual(plural.scene.art, single.scene.art);
    assert.notEqual(visualKey(plural), visualKey(single));
    assert.equal(plural.slots.P1.ja, '何冊かの本');
    assert.equal(single.slots.P1.ja, '1冊の本');
    const menu = app.choicesFor(data, plural, 'P1');
    assert.deepEqual(app.choicesFor(data, single, 'P1'), menu);
    assert.ok(menu.includes(plural.slots.P1.ja) && menu.includes(single.slots.P1.ja));
  }
});

test('tense pictures share present, progressive, past and perfect positions in either course order', () => {
  const groups = new Map();
  const filters = { level: 2, group: 'all', extraLevel2: true, sceneTheme: 'all' };
  const ordered = app.practiceCourse({ ...data, examples }, filters).matching;
  const random = app.practiceCourse({ ...data, examples }, { ...filters, shuffleSeed: 197 }).matching;
  assert.notDeepEqual(random.map(q => q.id), ordered.map(q => q.id));
  const freshCatalog = examples.slice();
  const freshKey = createSceneArtwork().visualKey;
  for (const q of random) {
    const layout = app.listeningChoices(q, freshCatalog, freshKey).map(item => item.id);
    assert.deepEqual(layout, choicesFor(q).map(item => item.id), q.id);
    if (q.level !== 2 || !q.contrastFamily) continue;
    if (!groups.has(q.contrastFamily)) groups.set(q.contrastFamily, []);
    groups.get(q.contrastFamily).push(q);
  }
  for (const group of groups.values()) {
    if (group.length < 2) continue;
    const board = choicesFor(group[0]);
    for (const q of group) {
      assert.deepEqual(choicesFor(q).map(item => item.id), board.map(item => item.id), q.id);
      const slot = { routine: 0, state: 0, ongoing: 1, past: 2, experience: 3 }[q.meaning];
      assert.equal(board[slot], q, q.id);
    }
    if (group.length === 3) assert.equal(board[1].group, group[0].group);
  }
  assert.deepEqual(sentences('tense-bicycle-past'), [
    'I ride a bike.', 'I am riding a bike.', 'I rode a bike.', 'I have ridden a bike.',
  ]);
});

test('pronouns vary within one category and do not put two indistinguishable forms of you together', () => {
  for (const q of examples.filter(q => q.pronounFocus)) {
    const board = choicesFor(q);
    assert.ok(board.every(item => item.pronounFocus?.category === q.pronounFocus.category), q.id);
    assert.equal(new Set(board.map(item => item.pronounFocus.form)).size, 4, q.id);
  }
});

test('related advanced prompts share one layout and compare the target forms', () => {
  const groups = new Map();
  for (const q of examples.filter(q => q.level >= 3)) {
    const key = q.level + '/' + q.practiceBaseId;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(q);
  }
  for (const group of groups.values()) {
    if (group.length < 2 || group.length > 4) continue;
    for (const q of group) assert.deepEqual(sentences(q.id), sentences(group[0].id), q.id);
  }
  assert.deepEqual(sentences('level2-might-make-2'),
    ['might', 'can', 'should', 'must'].map(modal => 'He ' + modal + ' make a sandwich at home.'));
  assert.deepEqual(new Set(sentences('level2-have-not-tense-bicycle-experience')), new Set([
    'I have ridden a bike.', 'I have not ridden a bike.', 'I have ridden a pony.', 'I have not ridden a pony.',
  ]));
  assert.ok(sentences('ask-who-call-1-past').includes('Who called Grandma yesterday?'));
  for (const [id, start] of [['ask-price-ball', 'How much'], ['ask-distance-school', 'How far'], ['ask-length-pencil', 'How long']]) {
    assert.ok(sentences(id).every(en => en.startsWith(start)), id);
  }
});

test('card range hit-testing tolerates gaps and slight overshoots while ignoring far vertical releases', () => {
  const { cardIndexAtPoint } = require('../../src/ui/speech.js');
  const rects = [
    { left: 10, right: 90, top: 100, bottom: 160 },
    { left: 98, right: 178, top: 100, bottom: 160 },
    { left: 186, right: 266, top: 100, bottom: 160 },
  ];
  assert.equal(cardIndexAtPoint(rects, 50, 130), 0);
  assert.equal(cardIndexAtPoint(rects, 93, 130), 0);
  assert.equal(cardIndexAtPoint(rects, 95, 130), 1);
  assert.equal(cardIndexAtPoint(rects, 300, 145), 2);
  assert.equal(cardIndexAtPoint(rects, 50, 195), 0);
  assert.equal(cardIndexAtPoint(rects, 50, 230), -1);
});

test('backchaining range playback preserves sentence-ending punctuation when ending on the final card', () => {
  const { spokenRangeText } = require('../../src/ui/speech.js');
  const question = { en: 'Can you ride a pony in the park?', question: { token: 'whether' } };
  const statement = { en: 'I ride a pony in the park.' };
  assert.equal(spokenRangeText(['in the park'], false, true, question), 'in the park');
  assert.equal(spokenRangeText(['a pony', 'in the park'], false, true, question), 'a pony in the park?');
  assert.equal(spokenRangeText(['you', 'ride', 'a pony'], false, false, question), 'you ride a pony');
  assert.equal(spokenRangeText(['a pony', 'in the park'], false, true, statement), 'a pony in the park.');
  assert.equal(spokenRangeText(['Can', 'you', 'ride', 'a pony', 'in the park'], true, true, question), question.en);
});
