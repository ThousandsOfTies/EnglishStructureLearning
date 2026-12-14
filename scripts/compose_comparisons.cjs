// Optional artwork authoring tool. The app build uses the checked-in WebP files.
// Run with @napi-rs/canvas available after generating the curriculum.
// Pass exercise IDs to reissue only those pictures and their manifest entries.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { createCanvas, loadImage } = require('@napi-rs/canvas');
const ownerTags = require('./owner_tags.cjs');
const root = path.resolve(__dirname, '..');
const { examples } = require('../data/construction-examples.json');
const manifest = require('../data/construction-illustrations.json');
const { images } = manifest;
const byId = new Map(examples.map(q => [q.id, q]));
const material = 'assets/character-materials/';
const out = 'assets/construction/comparisons/';
const cache = new Map();
async function image(file) {
  if (!cache.has(file)) cache.set(file, await loadImage(path.join(root, file)));
  return cache.get(file);
}

const paper = '#fffbf4', ink = '#284867', red = '#a43e28', gold = '#e7a335';
// Only reissue the exercises that use a corrected tile or standalone picture.
const revisions = {
  home: { sheet: '-v2' },
  panel: { tiles: { 'intro-cry': '-v3' } },
  owner: { suffix: '-v3' },
  'owner?': { suffix: '-v2' },
  single: { tiles: {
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

async function paint(q) {
  const [kind, n, value] = q.scene.art;
  const canvas = createCanvas(860, 644);
  const c = canvas.getContext('2d');
  c.imageSmoothingQuality = 'high';
  const mode = q.meaning ?? byId.get(q.practiceBaseId)?.meaning;
  const past = mode === 'past', ongoing = mode === 'ongoing';
  const addressed = /\b(?:you|your)\b/i.test(q.en);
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
  async function tile(name, index, left = 0, top = 0, size = 380, bottomPadding = 0) {
    const img = await image(sheet(name));
    const cols = name === 'objects' ? 6 : 4;
    const w = img.width / cols, h = img.height / 4;
    const gutter = name === 'objects' ? 3 : 7;
    c.drawImage(img, index % cols * w + gutter, Math.floor(index/cols)*h + gutter,
      w - 2*gutter, h - 2*gutter + bottomPadding, left, top, size, size + bottomPadding * size / (h - 2*gutter));
  }
  async function panel(id, left = 0, top = 0, size = 380) {
    const img = await image(images[id].file);
    c.drawImage(img, 392, 25, 376, 376, left, top, size, size);
  }
  function arrow(from, to, y) {
    line([[from,y],[to,y]], ink, 10);
    line([[to-18,y-19],[to,y],[to-18,y+19]], ink, 10);
  }
  if (kind === 'owner' && value) {
    // Keep the original speakers. Clear up to the inside edge of the wider painted frame.
    c.drawImage(await image(value), 0, 0);
    box(x + 1, 21, 386, 386, '#fffaf1');
  } else {
    box(0, 0, 860, 644, paper);
    const tip = past ? 640 : ongoing ? 428 : 235;
    const stem = past ? x + 333 : ongoing ? x + 190 : x + 50;
    line([[x,20],[x+386,20],[x+386,406],[stem+32,406],[tip,ongoing?439:466],
      [stem-24,406],[x,406]], red, 4, '#fff7e7');
    if (ongoing) {
      for (let i=1; i<=4; i++) box(x-21*i, 20, 9, 386, '#fff2c9', '#c4713f');
    }
    await portrait(can ? (addressed ? 'canBoy' : 'canGirl') : addressed ? 'boy' : 'girl', speaker, 619, 178, past);
    if (addressed) await portrait('listener', speaker + (past ? -150 : 150), 616, 159, !past);
  }
  c.translate(x+3, 23);
  box(0, 0, 380, 380, '#fffaf1');
  const object = (left, top, size, index = n) => tile('objects', index, left, top, size);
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
    case 'date':
      await tile('contacts', n);
      box(83, 263, 214, 104, 'white', red, 14);
      box(83, 263, 214, 27, red, red, 10);
      label(value, 190, 324, 50);
      break;
    case 'name':
      await object(value ? 140 : 55, value ? 19 : 35, value ? 195 : 275);
      arrow(24, 128, value ? 134 : 193);
      if (asking) mystery(286, 294);
      break;
    case 'location':
      if (value === 0) {
        box(80, 34, 225, 184, '#edc58a', '#8b5531', 22);
        await object(109, 43, 166);
        box(73, 211, 242, 36, '#ffc980', '#8b5531', 9);
        for (const left of [85, 268]) box(left, 247, 23, 113, '#edc58a', '#8b5531');
      } else {
        const y = value === 1 ? 213 : 80;
        await object(98, value === 1 ? 18 : 152, 185);
        box(18, y, 344, 40, '#edbc7a', '#825435', 8);
        for (const left of [38, 314]) box(left,y+40,28,319-y,'#efcf94','#825435');
      }
      break;
    case 'where':
      await object(83, 0, 214);
      box(36, 217, 308, 134, '#d4e9ca', '#82a776', 58);
      mystery(190, 279, 52);
      break;
    case 'color':
      await object(73, 0, 236);
      for (let i=0; i<4; i++) {
        box(28+83*i,257,72,72,['#e85d52','#4189c8','#ffd34e','#7bac51'][i], '#815338', 36);
      }
      if (asking) mystery(190,285,54);
      else {
        const center = 64 + 83*((n >= 12 ? 2 : 0) + n%2);
        line([[center-19,291],[center-4,305],[center+21,278]],'white',10);
      }
      break;
    case 'owner': {
      const layout = ownerTags.layouts[n];
      c.save();
      c.beginPath();
      c.rect(0, 0, 380, 380);
      c.clip();
      // The book cover and umbrella handle reach the very bottom of their tiles.
      await tile('objects', n, ...layout.object, 250, layout.bottomPadding);
      await nameTag(layout, asking);
      c.restore();
      break;
    }
    case 'price':
      await object(65, 0, 250);
      line([[112,242],[224,163]],'#905e3a',6);
      line([[39,291],[94,231],[344,231],[344,354],[94,354]],'#8b5826',5,'#ffda82');
      box(72,279,24,24,'white','#8b5826',12);
      label('¥ ' + (asking ? '?' : value),216,289,61);
      break;
    case 'length':
      await object(67,0,247);
      box(33,240,314,61,'#fce4a4','#805e35',7);
      for (let i=0; i<=30; i++) {
        const left=40+10*i;
        line([[left,242],[left,i%5 ? 259 : 279]],'#805e35',3);
      }
      label((asking ? '?' : value) + ' cm',190,334,54);
      break;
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
      await panel(n, 48, 0, 284);
      for (let i=0; i<7; i++) {
        box(9+i*52,292,48,62,'white',gold,5);
        label('?',33+i*52,321,39);
      }
      break;
    default: throw new Error('Unknown panel: ' + kind);
  }
  return canvas.toBuffer('image/webp', 87);
}

async function main() {
  const requested = new Set(process.argv.slice(2));
  for (const id of requested) {
    if (!byId.get(id)?.scene?.art) throw new Error('Unknown comparison picture: ' + id);
  }
  fs.mkdirSync(path.join(root, out), { recursive: true });
  const files = new Map();
  const additions = {};
  for (const q of examples) {
    if (!q.scene?.art || (requested.size && !requested.has(q.id))) continue;
    const [kind, source, value] = q.scene.art;
    const clock = kind === 'clock' || kind === 'clock?';
    let file;
    if (kind === 'plain' || clock) file = images[source].file;
    else {
      const pixels = await paint(q);
      const hash = require('node:crypto').createHash('sha256').update(pixels).digest('hex');
      file = files.get(hash);
      if (!file) {
        const revision = revisions[kind];
        const suffix = revision?.tiles?.[source] ?? revision?.suffix ?? '';
        file = out + q.id + suffix + '.webp';
        const target = path.join(root, file);
        if (!fs.existsSync(target) || !fs.readFileSync(target).equals(pixels)) fs.writeFileSync(target, pixels);
        files.set(hash, file);
      }
    }
    const art = { file, alt: q.ja, clue: '' };
    if (clock) art.clockHour = kind === 'clock?' ? '?' : value;
    if (kind === 'single' && source === 'read-books') {
      art.alt = '男の子が話しかけた星の髪飾りの女の子が、ソファで青い本を読んでいる。すぐ横の台に赤、緑、黄色の本が3冊積んである。';
    } else if (kind === 'single' && source === 'read-one-book') {
      art.alt = '男の子が話しかけた星の髪飾りの女の子が、ソファで青い本を1冊だけ読んでいる。横の台は空いている。';
    } else if (kind === 'single' && source === 'want-new-notebook') {
      art.alt = '話し手と同じ星の髪飾りの女の子が、胸の前で両手を組み、新しいリングノートをほしそうに見つめている。';
    } else if (kind === 'single' && source === 'want-many-stickers') {
      art.alt = '話し手とは別の紫の服の女の子が、胸の前で両手を組み、たくさんのシールをほしそうに見つめている。';
    } else if (kind === 'owner') {
      const speaker = '男の子が星の髪飾りの女の子に話しかけている。';
      const item = q.slots.predicate.ja.replace(/^あなたの/, '');
      art.alt = speaker + item + 'に、その女の子の似顔絵入りの名札がひもで結び付けてある。';
    } else if (kind === 'owner?') {
      art.alt = q.blocks[1][2] + 'に「？」の名札がひもで結び付けてある。';
    }
    if (q.question && q.unit !== 'when') art.questionMarkInArt = true;
    additions[q.id] = art;
  }
  const filename = path.join(root, 'data/construction-illustrations.json');
  Object.assign(images, additions);
  fs.writeFileSync(filename, JSON.stringify(manifest, null, 2) + '\n');
  console.log('Registered', Object.keys(additions).length, 'illustrations using', files.size, 'new pictures.');
}
main().catch(error => { console.error(error); process.exitCode = 1; });
