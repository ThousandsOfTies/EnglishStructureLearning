'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { app, data, get } = require('./fixtures.cjs');
const { attachIllustrations, createSceneArtwork } = require('../../src/ui/scene-artwork.js');

test('the speaker has a companion for we and for the two children receiving a flower as us', () => {
  const manifest = require('../../data/construction-illustrations.json');
  const rows = data.examples.map(q => ({ ...q }));
  attachIllustrations(rows, manifest);
  const { illustratedScene, visualKey } = createSceneArtwork();
  const castByFile = new Map();
  for (const q of rows) {
    const subject = q.blocks.find(([role]) => role === 'S')?.[1];
    const receiving = q.listeningFamily === 'give-flower' && q.slots?.P1?.en === 'us';
    const paired = subject?.toLowerCase() === 'we' || receiving;
    const scene = illustratedScene(q);
    assert.equal(scene.match(/class="scene-companion"/g)?.length ?? 0, paired ? 1 : 0, q.id);
    if (!paired) continue;
    const { file, speakerCompanion, speakerPlacement = 'left' } = manifest.images[q.id];
    assert.ok(['boy', 'girl'].includes(speakerCompanion), q.id);
    assert.match(visualKey(q), /class="scene-companion"/, q.id);
    const meaning = q.meaning ?? get(q.derivedFrom)?.meaning;
    const placements = meaning === 'ongoing' ? ['center']
      : ['past', 'experience'].includes(meaning) ? ['right', 'inset-right'] : ['left', 'near-left'];
    assert.ok(placements.includes(speakerPlacement), q.id);
    const cast = [speakerCompanion, speakerPlacement];
    if (castByFile.has(file)) assert.deepEqual(cast, castByFile.get(file), q.id);
    castByFile.set(file, cast);
  }
});

test('the companion is the other member of the speaker’s group, even with a third person present', () => {
  const { images } = require('../../data/construction-illustrations.json');
  for (const id of ['intro-rest', 'intro-fix-with', 'intro-flower-we-him', 'intro-flower-he-us', 'build-talk-1']) {
    assert.equal(images[id].speakerCompanion, 'girl', id);
  }
  for (const id of ['intro-flower', 'intro-flower-she-us', 'level2-09', 'intro-make-happy', 'build-make-3-experience', 'pair-simple-56', 'level3-56']) {
    assert.equal(images[id].speakerCompanion, 'boy', id);
  }
});

test('birthday songs have their own pictures for the basic and school scenes', () => {
  const { images } = require('../../data/construction-illustrations.json');
  for (const kind of ['simple', 'scene']) {
    const birthday = images['pair-' + kind + '-46'];
    const song = images['pair-' + kind + '-q-did-sing-at-school'];
    assert.notEqual(birthday.file, song.file, kind);
  }
  assert.notEqual(images['pair-simple-46'].file, images['pair-scene-46'].file);
});

test('crying uses the same face while the speaker and tense frames stay distinct', () => {
  const { images } = require('../../data/construction-illustrations.json');
  const pictures = new Set([images['intro-cry'].file]);
  for (const id of ['pair-cry', 'pair-crying']) {
    assert.deepEqual(get(id).scene.art, ['panel', 'intro-cry']);
    pictures.add(images[id].file);
  }
  assert.equal(pictures.size, 3);
});

test('all level one want pictures use the same pose series with a distinct target item', () => {
  const { images } = require('../../data/construction-illustrations.json');
  const wants = data.examples.filter(q => q.level === 1 && /^wants?$/.test(q.slots?.predicate?.en));
  for (const q of wants) {
    const item = q.slots.P1.en.replace(/^(?:a|the) /, '').replaceAll(' ', '-');
    assert.deepEqual(q.scene.art, ['single', 'want-' + item], q.id);
  }
  assert.equal(new Set(wants.map(q => images[q.id].file)).size, wants.length);
  for (const key of ['16', '33', '52']) {
    assert.notEqual(images['pair-simple-' + key].file, images['level3-' + key].file);
  }
});

test('your bag keeps the portrait tag and its speaker artwork after retiring the mine and yours exercises', () => {
  const { images } = require('../../data/construction-illustrations.json');
  const have = images['intro-have'];
  assert.equal(have.subjectPointer, undefined);
  assert.doesNotMatch(have.alt, /名札/);
  const [, bag] = get('ask-owner-bag').scene.art;
  const [kind, tile, source] = get('intro-your-bag').scene.art;
  assert.deepEqual([kind, tile], ['owner', bag]);
  assert.ok(require('node:fs').existsSync(require('node:path').resolve(__dirname, '../..', source)));
  const tagged = images['intro-your-bag'];
  assert.notEqual(tagged.file, source);
  assert.notEqual(tagged.file, have.file);
  assert.match(tagged.alt, /かばん.*似顔絵.*名札.*ひも/);
  assert.equal(tagged.subjectPointer, undefined);
});

test('whose questions keep the owner unknown even when the statement has a face on its tag', () => {
  const { images } = require('../../data/construction-illustrations.json');
  for (const q of data.examples.filter(q => q.question?.token === 'whose')) {
    const statement = images[q.practiceBaseId];
    assert.match(statement.alt, /似顔絵.*名札.*ひも/, q.id);
    assert.match(images[q.id].alt, /？.*名札.*ひも/, q.id);
    assert.doesNotMatch(images[q.id].alt, /似顔絵|女の子|あなたの/, q.id);
    assert.notEqual(statement.file, images[q.id].file, q.id);
    assert.ok(images[q.id].questionMarkInArt, q.id);
  }
});

test('yes-or-no questions mark the speaker and other questions mark the unknown in the art', () => {
  const { images } = require('../../data/construction-illustrations.json');
  for (const q of data.examples) {
    assert.ok(images[q.id], q.id);
    const { questionMark: mark, questionMarkInArt } = images[q.id] ?? {};
    if (q.question?.token === 'whether') {
      assert.equal(mark?.length, 2, q.id);
      assert.ok(mark.every(value => Number.isFinite(value) && value > 0 && value < 100), q.id);
      assert.equal(questionMarkInArt, undefined, q.id);
    } else if (q.question) {
      assert.equal(questionMarkInArt, q.question.token === 'when' ? undefined : true, q.id);
      assert.equal(mark, undefined, q.id);
      assert.equal(images[q.id].clue, '', q.id);
      assert.ok(!q.pictureHint, q.id);
    } else {
      assert.equal(mark, undefined, q.id);
      assert.equal(questionMarkInArt, undefined, q.id);
    }
  }
});

test('wake-up and event hours share the in-class calendar with a correctly set analog clock', () => {
  const rows = data.examples.map(q => ({ ...q }));
  attachIllustrations(rows, require('../../data/construction-illustrations.json'));
  const { illustratedScene, visualKey } = createSceneArtwork();
  const byId = new Map(rows.map(q => [q.id, q]));
  const calendar = id => {
    const html = illustratedScene(byId.get(id));
    assert.match(html, /class="day-calendar routine-calendar".*class="routine-cue".*<svg class="event-clock/, id);
    assert.doesNotMatch(html, /\d+:00/, id);
    return html;
  };
  calendar('build-spell-2');
  function checkHour(id, hour) {
    const html = calendar(id);
    assert.ok(html.includes('aria-label="' + hour + '時の時計"'), id);
    assert.match(html, /class="minute-hand" d="M32 32V11"/, id);
    const angle = html.match(/class="hour-hand"[^>]+rotate\((\d+) 32 32\)/);
    assert.equal(Number(angle?.[1]), hour * 30, id);
  }
  for (const [i, hour] of [7, 6, 8].entries()) {
    const base = 'build-wake-' + (i + 1);
    checkHour(base, hour);
    checkHour(base + '-past', hour);
    for (const suffix of ['-ongoing', '-experience']) {
      assert.doesNotMatch(illustratedScene(byId.get(base + suffix)), /hour-clock/);
    }
  }
  for (const [i, hour] of [2, 10, 8, 4, 3, 6].entries()) {
    checkHour('pair-clock-' + i, hour);
    const unknown = calendar('ask-clock-' + i);
    assert.match(unknown, />\?<\/text>/);
    assert.doesNotMatch(unknown, /hour-hand|minute-hand|\d+時/);
    const family = ['pair-clock-', 'ask-clock-', 'ask-date-'].map(prefix => byId.get(prefix + i));
    assert.equal(new Set(family.map(q => q.image)).size, 1);
    assert.equal(new Set(family.map(visualKey)).size, 3);
  }
});

test('scene aids keep spelling, writing and calendar clues without extra action illustrations', () => {
  const { images, details } = require('../../data/construction-illustrations.json');
  for (const [id, entry] of Object.entries(images)) {
    if (!entry.detail) continue;
    const detail = details[entry.detail];
    assert.ok(detail?.label && detail.alt, id);
    assert.ok(detail.text && ['spell', 'name', 'word', 'term'].includes(detail.kind), id);
    assert.equal(detail.file, undefined, id);
    assert.ok(!entry.detailSide || ['left', 'right'].includes(entry.detailSide), id);
  }
  assert.notEqual(images['level2-17'].file, images['level2-05'].file);
  assert.equal(images['level2-17'].speakerPose, undefined);
  assert.equal(images['intro-cards-with-friends'].subjectPointer, undefined);
  for (const [id, total, count] of [['level2-07', 10, 8], ['level2-08', 10, 10], ['level2-09', 10, 3]]) {
    assert.equal(images[id].frequencyPattern.length, total);
    assert.match(images[id].frequencyPattern, /^[01]+$/);
    assert.equal([...images[id].frequencyPattern].filter(cell => cell === '1').length, count);
  }
});

test('a reused perfect illustration preserves its scene details and adds four marks towards the speaker', () => {
  const { images } = require('../../data/construction-illustrations.json');
  const perfects = data.examples.filter(q => q.meaning === 'experience' && q.group !== 'tense-pictures');
  for (const q of perfects) {
    const art = images[q.id], past = images[q.contrastFamily + '-past'];
    if (art.file !== past.file) continue;
    assert.equal(art.reusedFrom, q.contrastFamily + '-past', q.id);
    assert.deepEqual(past.perfectTrail, undefined, q.id);
    const [first, face, top, bottom] = art.perfectTrail;
    assert.ok(first > 50 && face > first && face < 100 && top >= 0 && bottom > top && bottom < 100, q.id);
    for (const key of ['handwriting', 'wordCardOrigin', 'wordBookOrigin', 'letterCards', 'subjectPointer']) {
      assert.deepEqual(art[key], past[key], q.id);
    }
  }
});

test('foundation pictures distinguish one or two listeners, a companion, a means, and a quantity', () => {
  for (const q of data.examples.filter(q => q.level === 1 && q.slots?.S.en === 'You')) {
    const plural = q.ja.startsWith('あなたたち');
    assert.equal(q.slots.S.ja, plural ? 'あなたたち' : 'あなた', q.id);
    assert.equal(q.scene.listener.includes('紫の服'), plural, q.id);
  }
  assert.equal(get('intro-hold-ball-plural').slots.S.ja, 'あなたたち');
  assert.equal(get('intro-help-you').scene.speaker, '青い服の男の子');
  for (const [id, role, words] of [
    ['intro-school-by-bus', 'P2', ['バスで', '自転車で', '電車で', '歩いて']],
    ['intro-open-with-key', 'P2', ['鍵で', 'はさみで', '缶切りで', 'ドライバーで']],
    ['intro-age', 'predicate', ['6歳', '8歳', '10歳', '12歳']],
    ['intro-see-birds', 'P1', ['2羽の鳥', '3羽の鳥', '4羽の鳥', '5羽の鳥']],
  ]) assert.deepEqual(new Set(app.choicesFor(data, get(id), role)), new Set(words), id);
  assert.ok(!app.choicesFor(data, get('intro-bake-with'), 'P2').includes('いっしょに'));
  assert.ok(!app.choicesFor(data, get('intro-fine'), 'predicate').includes('うれしい'));
});

test('beginners can distinguish soccer, watching a match, and playing the piano in the pictures', () => {
  const intro = data.examples.filter(q => q.level === 1);
  const soccer = get('intro-soccer');
  assert.deepEqual(intro.slice(intro.indexOf(soccer), intro.indexOf(soccer) + 2).map(q => q.en),
    ['You play soccer.', 'She plays soccer.']);
  assert.deepEqual(soccer.blocks, [['S', 'You'], ['predicate', 'play'], ['P1', 'soccer']]);
  assert.deepEqual(new Set(app.choicesFor(data, soccer, 'P1')), new Set(['サッカー', '野球', 'テニス', 'バスケットボール']));
  assert.equal(get('intro-watch-soccer').en, 'We watch a soccer game.');
  assert.equal(get('intro-piano').en, 'I play the piano.');
  for (const [id, ambiguous] of [['intro-soccer', ['ける', '遊ぶ', '練習する']],
    ['intro-helper', ['お手伝い係', '生徒']], ['intro-tired', ['眠い']]]) {
    const q = get(id);
    const options = app.choicesFor(data, q, 'predicate');
    assert.ok(options.includes(q.slots.predicate.ja), id);
    assert.equal(options.length, 4, id);
    for (const word of ambiguous) assert.ok(!options.includes(word), id + ' ' + word);
  }
});

test('part layout labels derived methods and groups the vacant support seat with frequency', () => {
  const { createPartLayout } = require('../../src/ui/part-layout.js');
  const layout = createPartLayout(app, new Map([['method', { frame: 'object-method' }]]));
  const parts = ['助動詞', 'S', '頻度', 'be', 'P2'].map(role => ({ role }));
  const labeled = layout.practiceParts(parts, { derivedFrom: 'method' });
  assert.deepEqual(labeled.map(part => part.label), ['助述部１', '主語', '空席', '助述部修飾', '助述部２', 'どんな方法で']);
  assert.match(layout.renderPartGroups(labeled, part => part.label),
    /空席<div class="support-modifier">助述部修飾<\/div>助述部２/);
});
