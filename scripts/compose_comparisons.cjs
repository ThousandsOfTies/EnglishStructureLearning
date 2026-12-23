// Optional artwork authoring tool. The app build uses the checked-in WebP files.
// Run with @napi-rs/canvas available after generating the curriculum.
// Pass exercise IDs to reissue only those pictures and their manifest entries.
// Use --objects to draw the everyday object pairs, then node scripts/sync_object_gallery.cjs.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { createCanvas, loadImage } = require('@napi-rs/canvas');
const ownerTags = require('./owner_tags.cjs');
const { paintObject } = require('./object_scenes.cjs');
const isObject = kind => /^(name|location|where|color|owner|price|length)\??$/.test(kind);
const addressesListener = q => /\b(?:you|your|yours|yourself|yourselves)\b/i.test(q.en);
const root = path.resolve(__dirname, '..');
const { examples } = require('../data/construction-examples.json');
const manifest = require('../data/construction-illustrations.json');
const { images } = manifest;
const byId = new Map(examples.map(q => [q.id, q]));
function objectReference(q) {
  const base = q.question ? byId.get(q.practiceBaseId) : q;
  const word = base.slots.S.en.split(' ')[0].toLowerCase();
  if (!['the', 'this', 'that'].includes(word)) throw new Error('Unknown object reference: ' + q.id);
  return word;
}
const material = 'assets/character-materials/';
const out = 'assets/construction/comparisons/';
const cache = new Map();
async function image(file) {
  if (!cache.has(file)) cache.set(file, await loadImage(path.join(root, file)));
  return cache.get(file);
}

const paper = '#fffbf4', ink = '#284867', red = '#a43e28';
const eventDescriptions = {
  'birthday-portrait': '男の子が星の髪飾りの女の子に話しかけている。いちごのケーキには、聞き手の女の子の似顔絵を描いた丸い札が立っている。',
  'event-school-trip': '山を背景に遠足の黄色いバスが止まっている。乗り口にリュックを背負った子どもたちの後ろ姿が並ぶ。',
  'event-concert': '赤い幕の音楽会の舞台にグランドピアノがあり、白いシャツの合唱団が二列に並んでいる。',
  'event-soccer': 'サッカーの試合を観客席から見渡している。白いゴールのある芝生のコートに赤と青の両チームが広がっている。',
  'event-festival': 'お祭りのちょうちんが灯り、屋台の間に人々が集まっている。やぐらの上には花火が上がっている。',
};
// Only reissue the exercises that use a corrected tile or standalone picture.
const revisions = {
  frequency: { suffix: '-weeks' },
  'name?': { cards: { 'ask-name-ball': '-question-only', 'ask-name-book': '-question-only' } },
  home: { sheet: '-v2' },
  'event-school-trip': { sheet: '-v2' },
  daily: { cards: { 'pair-scene-51': '-v2' } },
  panel: { tiles: { 'intro-cry': '-v3' } },
  single: { tiles: {
    'birthday-portrait': '-v2',
    'event-school-trip': '-v3',
    'event-concert': '-v2',
    'event-soccer': '-v2',
    'event-festival': '-v2',
    'open-door-outward': '-v3',
    'read-books': '-v2',
    'read-one-book': '-v2',
    'want-new-notebook': '-v2',
    'want-many-stickers': '-v2',
    'want-blue-book': '-v2',
    'want-yellow-umbrella': '-v2',
    'want-blue-card': '-v2',
  } },
};
const sheet = name => material + 'comparisons/' + name + (revisions[name]?.sheet ?? '') + '.png';
const cast = {
  boy: 'set-01/04-boy-speaking.png', girl: 'set-01/02-girl-presenting-right.png',
  listener: 'set-01/05-girl-listening.png', canBoy: 'modal-speakers/boy-can.png',
  canGirl: 'modal-speakers/girl-modal-poses.png',
};

async function paint(q, reference) {
  const [kind, n, value] = q.scene.art;
  const canvas = createCanvas(860, 644);
  const c = canvas.getContext('2d');
  const mode = q.meaning ?? byId.get(q.practiceBaseId)?.meaning;
  const past = mode === 'past', ongoing = mode === 'ongoing';
  const addressed = addressesListener(q);
  // Medium uses mipmaps when reducing the full-size portraits and event scenes.
  const overview = kind === 'single' && n.startsWith('event-');
  c.imageSmoothingQuality = overview || addressed ? 'medium' : 'high';
  const can = q.unit === 'degree';
  const x = past ? 58 : ongoing ? 235 : 388;
  const speaker = past ? 652 : ongoing ? 428 : 224;
  function box(x, y, w, h, fill, stroke, radius = 0) {
    c.beginPath();
    c.roundRect(x, y, w, h, radius);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.lineWidth = 5; c.strokeStyle = stroke; c.stroke(); }
  }
  function line(points, stroke, width = 5, fill) {
    c.beginPath();
    for (const [x, y] of points) c.lineTo(x, y);
    if (fill) { c.closePath(); c.fillStyle = fill; c.fill(); }
    c.lineJoin = c.lineCap = 'round';
    c.lineWidth = width;
    c.strokeStyle = stroke;
    c.stroke();
  }
  function label(text, x, y, size, color = ink) {
    c.font = 'bold ' + size + 'px "Yu Gothic UI", "Arial", sans-serif';
    c.fillStyle = color;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(text, x, y);
  }
  function mystery(x, y, r = 48) {
    box(x-r, y-r, r*2, r*2, '#fffdf7', ink, r);
    label('?', x, y-2, r*1.65);
  }
  async function nameTag(layout, unknown = false) {
    const tag = await image(sheet('luggage-tag'));
    const face = unknown ? null : await image(sheet('name-tag-girl'));
    ownerTags.drawTiedTag(c, layout, tag, face, mystery);
  }
  async function portrait(role, x, bottom, h, flip) {
    const img = await image(material + cast[role]);
    const [w0, h0] = role === 'canGirl' ? [627, 627] : [img.width, img.height];
    const w = h * w0 / h0;
    c.save(); c.translate(x, bottom); if (flip) c.scale(-1, 1);
    c.drawImage(img, 0, 0, w0, h0, -w/2, -h, w, h);
    c.restore();
  }
  async function tile(name, index, left = 0, top = 0, size = 380) {
    const img = await image(sheet(name));
    const cols = 4;
    const w = img.width / cols, h = img.height / 4;
    const gutter = 7;
    c.drawImage(img, index % cols * w + gutter, Math.floor(index/cols)*h + gutter,
      w - 2*gutter, h - 2*gutter, left, top, size, size);
  }
  async function panel(id, left = 0, top = 0, size = 380) {
    const img = await image(images[id].file);
    c.drawImage(img, 392, 25, 376, 376, left, top, size, size);
  }
  function arrow(from, to, y) {
    line([[from,y],[to,y]], ink, 10);
    line([[to-18,y-19],[to,y],[to-18,y+19]], ink, 10);
  }
  if (isObject(kind)) {
    await paintObject(c, q.scene.art, {
      reference, load: name => image(sheet(name)), nameTag, box, line, label, mystery,
    });
    return canvas.toBuffer('image/webp', 92);
  }
  box(0, 0, 860, 644, paper);
  const tip = past ? 640 : ongoing ? 428 : 235;
  const stem = past ? x + 333 : ongoing ? x + 190 : x + 50;
  line([[x,20],[x+386,20],[x+386,406],[stem+32,406],[tip,ongoing?439:466],
    [stem-24,406],[x,406]], red, 4, '#fff7e7');
  if (ongoing) {
    for (let i=1; i<=4; i++) box(x-21*i, 20, 9, 386, '#fff2c9', '#c4713f');
  }
  await portrait(can ? (addressed ? 'canBoy' : 'canGirl') : addressed ? 'boy' : 'girl', speaker, 619, 178, past);
  if (addressed) {
    const listener = speaker + (past ? -150 : 150);
    // The listener portrait faces left. Mirror it only when the boy stands on her right.
    await portrait('listener', listener, 616, 159, listener < speaker);
  }
  c.translate(x+3, 23);
  box(0, 0, 380, 380, '#fffaf1');
  const asking = kind.endsWith('?');
  switch (kind.replace(/\?$/, '')) {
    case 'action': await tile('actions', n); break;
    case 'contact': await tile('contacts', n); break;
    case 'daily': case 'home': await tile(kind, n); break;
    case 'single':
      // A standalone square can have a different setting in the past-tense scene.
      c.drawImage(await image(sheet(past && value ? value : n)), 0, 0, 380, 380);
      break;
    case 'panel': await panel(n); break;
    case 'person':
      await tile('people', n);
      if (asking) mystery(317, 320, 51);
      break;
    case 'event': await tile('contacts', n); break;
    case 'distance':
      await tile('people',14,0,181,161);
      await tile('people',n,179,0,201);
      line([[83,165],[83,94],[159,94]],'#488363',10);
      arrow(105,164,94);
      label((asking ? '?' : value) + ' km',267,266,55);
      break;
    case 'why':
      await panel(n, 136, 82, 238);
      mystery(55,191,44);
      arrow(104,154,191);
      break;
    case 'frequency':
      await panel(n);
      // The origin is the upper-left corner inside the balloon. Keep the
      // two weeks together on its left, in the same place as the often cue.
      c.drawImage(await image(material + 'comparisons/how-often.svg'), -361, 113, 340, 90);
      break;
    default: throw new Error('Unknown panel: ' + kind);
  }
  return canvas.toBuffer('image/webp', 87);
}

async function main() {
  const requested = new Set(process.argv.slice(2));
  const objectsOnly = requested.delete('--objects');
  for (const id of requested) {
    if (!byId.get(id)?.scene?.art) throw new Error('Unknown comparison picture: ' + id);
  }
  fs.mkdirSync(path.join(root, out), { recursive: true });
  const files = new Map();
  const additions = {};
  const sharedEvents = new Map();
  for (const q of examples) {
    if (!q.scene?.art || (requested.size && !requested.has(q.id))) continue;
    // Finished scenes already contain the characters, speech bubble and props.
    if (images[q.id]?.fullScene) continue;
    const [kind, source, value] = q.scene.art;
    if (objectsOnly && !isObject(kind)) continue;
    const reference = isObject(kind) ? objectReference(q) : null;
    const clock = kind === 'clock' || kind === 'clock?';
    let file;
    if (clock || kind === 'date') sharedEvents.set(q.id, source);
    else if (kind === 'plain') file = images[source].file;
    else {
      const pixels = await paint(q, reference);
      const hash = require('node:crypto').createHash('sha256').update(pixels).digest('hex');
      file = files.get(hash);
      if (!file) {
        const revision = revisions[kind];
        const suffix = revision?.cards?.[q.id] ?? revision?.suffix ?? (kind === 'where' ? '-ground-question'
          : isObject(kind) ? '-pointing' : addressesListener(q) ? '-facing' : revision?.tiles?.[source] ?? '');
        file = out + q.id + suffix + '.webp';
        const target = path.join(root, file);
        if (!fs.existsSync(target) || !fs.readFileSync(target).equals(pixels)) fs.writeFileSync(target, pixels);
        files.set(hash, file);
      }
    }
    const art = { file, alt: q.ja, clue: '' };
    const far = reference === 'that';
    if (clock) art.clockHour = kind === 'clock?' ? '?' : value;
    if (kind === 'date') art.eventDate = value;
    const picture = sharedEvents.has(q.id) ? byId.get(source).scene.art[1] : source;
    if (eventDescriptions[picture]) {
      art.alt = eventDescriptions[picture];
    } else if (kind === 'single' && source === 'read-books') {
      art.alt = '男の子が話しかけた星の髪飾りの女の子が、ソファで青い本を読んでいる。すぐ横の台に赤、緑、黄色の本が3冊積んである。';
    } else if (kind === 'single' && source === 'read-one-book') {
      art.alt = '男の子が話しかけた星の髪飾りの女の子が、ソファで青い本を1冊だけ読んでいる。横の台は空いている。';
    } else if (kind === 'single' && source === 'want-new-notebook') {
      art.alt = '話し手と同じ星の髪飾りの女の子が、胸の前で両手を組み、新しいリングノートをほしそうに見つめている。';
    } else if (kind === 'single' && source === 'want-many-stickers') {
      art.alt = '話し手とは別の紫の服の女の子が、胸の前で両手を組み、たくさんのシールをほしそうに見つめている。';
    } else if (kind === 'frequency') {
      if (images[source].speakerCompanion) art.speakerCompanion = images[source].speakerCompanion;
      art.alt = q.ja + '吹き出しの左に1週間分のカレンダーが上下に並び、上に1個、下に4個のチェックがある。二つをまとめるかっこの右に「？」が一つある。';
    } else if (kind === 'owner') {
      const speaker = '男の子が星の髪飾りの女の子に話しかけている。';
      const item = q.slots.predicate.ja.replace(/^あなたの/, '');
      const pointing = far ? '二人は左に並び、男の子が右の遠くを指さしている。その先の' : '男の子が指さす';
      art.alt = speaker + pointing + item + 'に、その女の子の似顔絵入りの名札がひもで結び付けてある。';
    } else if (kind === 'owner?') {
      art.alt = (far ? '左に並ぶ二人から遠く離れた右側の' : '') + q.blocks[1][2] + 'に「？」の名札がひもで結び付けてある。';
    } else if (kind === 'name?') {
      art.alt = far ? '左に並んだ女の子と男の子が右の遠くを見ている。女の子が指さす先には「？」だけがある。'
        : '女の子が指をさしている。指のすぐ先には大きな「？」だけがある。';
    } else if (kind === 'name') {
      art.alt = far ? '女の子が隣の男の子と一緒に、右の遠くにある青い本を見て指さしている。'
        : '女の子が指のすぐ先にある赤いボールを指さしている。';
    } else if (kind === 'where') {
      const item = byId.get(q.practiceBaseId).slots.S.ja;
      art.alt = '女の子が手をかざして探している。二人の間にある' + item + 'の下に、地面に沿って大きな「？」が広がり、点が手前に見える。';
    } else if (kind === 'location') {
      art.alt = '女の子が' + q.slots.predicate.ja + 'ある' + q.slots.S.ja + 'を指さし、向かいの男の子もそれを見ている。';
    } else if (isObject(kind)) {
      const base = q.question ? byId.get(q.practiceBaseId) : q;
      const item = base.slots.S.ja.replace(/^(この|あの)/, '');
      const place = far ? '男の子と左に並び、右の遠くにある' : reference === 'the' ? '二人の間にある' : 'すぐそばの';
      art.alt = '女の子が' + place + item + 'を指さしている。';
      if (kind.startsWith('price')) {
        art.alt += '値札には「¥' + (value ?? '？') + '」とある。';
      } else if (kind.startsWith('length')) {
        art.alt += '左右の端から伸びる補助線を両矢印で結び、中央に「' + (value ?? '？') + ' cm」とある。';
      } else if (kind.startsWith('color')) {
        art.alt += q.question ? '4色の丸の間に「？」がある。'
          : '4色の丸のうち、' + base.slots.predicate.ja + 'の丸にチェックが付いている。';
      }
    }
    if (reference === 'the') {
      art.alt = '吹き出しの下で女の子が男の子に話しかけている。中では' + art.alt;
    }
    if (q.question && q.unit !== 'when') art.questionMarkInArt = true;
    additions[q.id] = art;
  }
  // The event questions follow their statements in the curriculum.
  for (const [id, source] of sharedEvents) {
    additions[id].file = (additions[source] ?? images[source]).file;
  }
  const filename = path.join(root, 'data/construction-illustrations.json');
  Object.assign(images, additions);
  fs.writeFileSync(filename, JSON.stringify(manifest, null, 2) + '\n');
  console.log('Registered', Object.keys(additions).length, 'illustrations using', files.size, 'new pictures.');
}
main().catch(error => { console.error(error); process.exitCode = 1; });
