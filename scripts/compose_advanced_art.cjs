// Compose separate practice images from the approved Level 1 art and portraits.
// Run after the app build. Pass --ongoing to recompose the current-progressive scenes.
// Pass example IDs to recompose only those scenes, even if already registered.
// Use --dialogue=present|past|center|offset with IDs to reuse an approved 860x644
// panel and recompose just the cast below it. Keep the original question cues.
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { setTimeout: delay } = require('node:timers/promises');
const { pathToFileURL } = require('node:url');

const root = path.resolve(__dirname, '..');
const read = file => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
const curriculum = read('data/construction-examples.json');
const manifest = read('data/construction-illustrations.json').images;
const layouts = read('scripts/advanced_art_layouts.json');
const byId = new Map(curriculum.examples.map(q => [q.id, q]));
// The individually painted panels occupy 512px cells in reading order.
const questionScenes = new Map(Array.from({ length: 38 }, (_, index) =>
  ['level3-' + (42 + index), [index % 5 * 512, Math.floor(index / 5) * 512, 512, 512]]));
const complementSheet = 'assets/character-materials/original-scenes/foundation-complements.webp';
function complementCell(column, row) {
  return [complementSheet, [column * 418 + 2, row * 418 + 2, 414, 414]];
}
const pronounPanel = id => [manifest[id].file, [239, 24, 378, 378]];
// Reuse the action panel while changing the narrator or removing the question diagram.
const locationPanels = ['here', 'home', 'cat-there', 'ball-chair', 'flower-she-us', 'flower-we-him', 'flower-he-us'];
function newSceneIndex(q) {
  const key = q.id.startsWith('intro-') ? q.id.slice(6) :
    q.id.replace(/^location-/, '').replace(/-(past|negative|question)$/, '');
  return locationPanels.indexOf(key);
}
const foundationPanels = {
  'intro-swim-i': [manifest['build-swim-1'].file, [391, 24, 378, 378]],
  'intro-wake': [manifest['build-wake-1'].file, [391, 24, 378, 378]],
  'intro-happy-i': [manifest['level3-03'].originalFile, [662, 42, 636, 630]],
  'intro-like-i': [manifest['level3-01'].originalFile, [662, 42, 636, 630]],
  'intro-scissors': [manifest['level3-60'].source, questionScenes.get('level3-60')],
  'intro-school': ['assets/character-materials/original-scenes/intro-school.webp', [0, 0, 512, 512]],
  'intro-soccer-she': [manifest['level3-02'].file, [391, 24, 378, 378]],
  'intro-tired': ['assets/construction/level2-27.png', [656, 36, 650, 650]],
  'intro-helmet': [manifest['level2-30'].originalFile, [626, 35, 681, 663]],
  'intro-fasten': [manifest['level2-23'].originalFile, [658, 36, 646, 656]],
  'intro-umbrella': [manifest['level2-25'].originalFile, [625, 33, 683, 656]],
  'intro-cry': ['assets/construction/level3-35.png', [1113, 155, 371, 362]],
  'intro-tall': [manifest['level3-71'].source, [2048, 2560, 354, 512]],
  'intro-heavy': [manifest['level3-72'].source, [0, 3072, 512, 317]],
  'intro-fine': complementCell(0, 0),
  'intro-soup-good': complementCell(1, 0),
  'intro-game-fun': ['assets/character-materials/original-scenes/soccer-match-overview.webp', [0, 0, 768, 768]],
  'intro-big-dog': complementCell(0, 1),
  'intro-age': complementCell(1, 1),
  'intro-take-bus': complementCell(2, 1),
  'intro-school-by-bus': ['assets/character-materials/original-scenes/bus-approaching-school.webp', [0, 0, 768, 768]],
  'intro-open-with-key': complementCell(1, 2),
  'intro-many-books': [manifest['level3-74'].source, [1024, 3123, 397, 397]],
  'intro-see-birds': [manifest['level3-76'].source, [2048, 3105, 449, 449]],
  'intro-stop-walking': [manifest['level2-26'].originalFile, [660, 36, 640, 640]],
  'intro-sing-with': [manifest['level3-q-can-sing-with-a-friend'].file, [391, 24, 378, 378]],
  'intro-hold-ball': pronounPanel('pronoun-subject-1'),
  'intro-hold-ball-plural': pronounPanel('pronoun-subject-8'),
  'intro-carry-my-bag': pronounPanel('pronoun-possessive-1'),
  'intro-look-at-me': pronounPanel('pronoun-object-1'),
  'intro-draw-myself': pronounPanel('pronoun-reflexive-1'),
  'intro-help-you': [manifest['level3-69'].source, questionScenes.get('level3-69')],
};
// Retain the individually drawn panels and their question marks.
const ongoingPanels = {
  'level3-35': ['assets/construction/level3-35.png', [584, 132, 920, 409]],
  'level3-37': ['assets/construction/level3-37.png', [678, 35, 837, 713]],
  'level3-38': ['assets/construction/level3-38.png', [595, 36, 710, 647]],
  'level3-what-ing-clean-1-ongoing': ['assets/construction/derived/level3-what-ing-clean-1-ongoing.webp', [239, 24, 378, 378]],
};
// The approved What illustrations already mark the unknown object without hiding the action.
const readingPanel = ['assets/construction/level3-what-do-read-3-open-book.webp', [661, 38, 641, 642]];
const groundQuestionSheet = 'assets/character-materials/original-scenes/where-ground-questions.webp';
const reviewedPanels = {
  'level3-07': [groundQuestionSheet, [2, 2, 508, 508]],
  'level3-25': [groundQuestionSheet, [514, 2, 508, 508]],
  'level3-40': [groundQuestionSheet, [1026, 2, 508, 508]],
  'level3-where-ing-ride-3-ongoing': [groundQuestionSheet, [2, 514, 508, 508]],
  'level3-where-ing-carry-3-ongoing': [groundQuestionSheet, [514, 514, 508, 508]],
  'level3-where-do-move-1': [groundQuestionSheet, [1026, 514, 508, 508]],
  'level3-what-ing-read-3-ongoing': readingPanel,
  'level3-what-can-read-3': readingPanel,
  'level3-what-did-count-3-past': ['assets/construction/level3-what-do-count-3-counting.webp', [661, 38, 641, 642]],
};
// A scene can serve several questions; the narrator and tense frame follow each lesson.
function addSceneSheet(name, columns, cells) {
  cells.forEach((ids, index) => {
    const crop = [2 + index % columns * 512, 2 + Math.floor(index / columns) * 512, 508, 508];
    for (const id of ids) reviewedPanels[id] = [`assets/character-materials/original-scenes/${name}.webp`, crop];
  });
}
addSceneSheet('where-ground-scenes-1', 3, [
  ['level3-review-where-cook-1', 'level3-where-did-cook-1-past'],
  ['level3-review-where-color-3-past', 'level3-where-do-color-3'],
  ['level3-review-where-listen-1-ongoing', 'level3-where-do-listen-1'],
  ['level3-review-where-choose-3-ongoing', 'level3-where-did-choose-3-past'],
  ['level3-where-do-climb-1'],
  ['level3-where-do-peel-3'],
]);
addSceneSheet('where-ground-scenes-2', 3, [
  ['level3-where-do-look-2'],
  ['level3-where-do-help-2'],
  ['level3-where-did-give-2-past', 'level3-where-ing-give-2-ongoing'],
  ['level3-where-did-share-1-past'],
  ['level3-where-did-fix-2-past'],
  ['level3-where-ing-color-1-ongoing'],
]);
addSceneSheet('where-ground-scenes-3', 3, [
  ['level3-where-ing-lift-1-ongoing'],
  ['level3-where-ing-choose-1-ongoing'],
  ['level3-where-ing-check-3-ongoing'],
  ['level3-two-where-must-be-adjective-3'],
  ['level3-where-did-follow-2-past'],
  ['level3-review-where-meet-3', 'level3-where-did-meet-3-past'],
]);
addSceneSheet('where-ground-scenes-4', 2, [
  ['level3-where-do-talk-2'],
  ['level3-where-did-ask-1-past'],
  ['level3-where-ing-ask-2-ongoing'],
  ['level3-where-ing-look-1-ongoing'],
]);
addSceneSheet('who-silhouettes-1', 3, [
  ['level3-09'],
  ['level3-27'],
  ['level3-review-who-stand-2-past', 'level3-who-do-stand-2'],
  ['level3-review-who-fly-1', 'level3-who-did-fly-1-past'],
  ['level3-review-who-call-1-ongoing', 'level3-who-did-call-1-past'],
  ['level3-review-who-draw-1-ongoing', 'level3-who-do-draw-1'],
]);
addSceneSheet('who-silhouettes-2', 3, [
  ['level3-review-who-help-1', 'level3-who-did-help-1-past'],
  ['level3-review-who-peel-1-past', 'level3-who-ing-peel-1-ongoing'],
  ['level3-who-do-sit-1'],
  ['level3-who-do-feel-1'],
  ['level3-who-do-pull-3'],
  ['level3-who-do-turn-3'],
]);
addSceneSheet('who-silhouettes-3', 3, [
  ['level3-who-do-tell-1'],
  ['level3-who-do-like-2'],
  ['level3-who-do-want-3'],
  ['level3-who-do-need-3'],
  ['level3-who-did-swim-1-past'],
  ['level3-who-did-pour-3-past'],
]);
addSceneSheet('who-silhouettes-4', 3, [
  ['level3-who-did-turn-2-past'],
  ['level3-who-did-show-3-past'],
  ['level3-who-did-talk-2-past'],
  ['level3-who-did-visit-1-past'],
  ['level3-who-did-fix-2-past'],
  ['level3-who-ing-walk-1-ongoing'],
]);
addSceneSheet('who-silhouettes-5', 3, [
  ['level3-who-ing-sleep-2-ongoing'],
  ['level3-who-ing-rest-1-ongoing'],
  ['level3-who-ing-answer-1-ongoing'],
  ['level3-who-ing-pull-2-ongoing'],
  ['level3-who-ing-get-1-ongoing'],
  ['level3-who-ing-teach-1-ongoing'],
]);
addSceneSheet('who-silhouettes-6', 2, [
  ['level3-who-ing-pay-1-ongoing'],
  ['level3-two-who-must-be-adjective-3'],
  ['level3-two-who-can-always-be-adjective-1'],
]);
const doorExample = 'level3-32';
const originalNegatives = {
  'level2-05': 'level2-05.png',
  'level2-06': 'level2-06.png',
  'level2-10': 'level2-10-visual.png',
};
// Keep these hand-drawn scenes and use the same narrator as the other might lessons.
const mightPanels = {
  'level2-22': [657, 36, 649, 649],
  'level2-27': [656, 36, 650, 650],
  'level2-31': [655, 36, 651, 650],
};
const doorArtwork = 'assets/construction/level3-32-door-knob.png';
const ongoingOnly = process.argv.includes('--ongoing');
const dialogue = process.argv.find(arg => arg.startsWith('--dialogue='))?.slice('--dialogue='.length);
const selectedIds = new Set(process.argv.slice(2).filter(arg => arg !== '--ongoing' && !arg.startsWith('--dialogue=')));
if (dialogue !== undefined && (!selectedIds.size || !['present', 'past', 'center', 'offset'].includes(dialogue))) {
  throw Error('Specify a dialogue layout and its exercise IDs.');
}
const output = path.join(root, '.review-tmp', dialogue ? 'dialogue-' + dialogue : 'advanced-composed');
function standardPanel(q) {
  const art = manifest[q.id];
  if (q.group === 'tense-pictures') {
    return [manifest[q.contrastFamily + '-past'].originalFile, [42, 29, 371, 343]];
  }
  if (art?.originalPanel && !art.reusedFrom) return [art.originalFile, art.originalPanel];
}
const pending = curriculum.examples.filter(q => {
  if (dialogue) return selectedIds.has(q.id) && manifest[q.id];
  if (selectedIds.size) return selectedIds.has(q.id) && (standardPanel(q) || newSceneIndex(q) >= 0 || q.derivedFrom || reviewedPanels[q.id] || foundationPanels[q.id] || questionScenes.has(q.id) || ongoingPanels[q.id] || mightPanels[q.id] || originalNegatives[q.id] || q.id === doorExample);
  return ongoingOnly
    ? ongoingPanels[q.id] || byId.get(q.derivedFrom)?.meaning === 'ongoing'
    : (newSceneIndex(q) >= 0 || q.derivedFrom || reviewedPanels[q.id] || foundationPanels[q.id] || questionScenes.has(q.id)) && !manifest[q.id];
});

async function drawArtwork({ q, base, sourceBase, file, layout, panelCrop, standardFrame, dialogue }, portraits) {
  const W = 860, H = 644, paper = standardFrame ? '#fff9ee' : '#fcf9f2', inset = '#fff3df', ink = '#a83c2b';
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  window.artImages ??= new Map();
  async function asset(path) {
    if (window.artImages.has(path)) return window.artImages.get(path);
    const image = new Image();
    image.src = '../' + path;
    await image.decode();
    window.artImages.set(path, image);
    return image;
  }
  function poly(points, fill, stroke, lineWidth = 3) {
    ctx.beginPath();
    points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth; ctx.stroke(); }
  }
  function line(points, color, width) {
    ctx.beginPath();
    points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  function rounded(x, y, w, h, radius, fill, stroke) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) { ctx.lineWidth = 2; ctx.strokeStyle = stroke; ctx.stroke(); }
  }
  function textMark(x, y, size, color) {
    ctx.font = `bold ${size}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText('?', x, y + Math.round(size * .06));
  }
  function mapPin(x, y) {
    poly([[x - 49, y + 28], [x - 20, y + 21], [x + 12, y + 28], [x + 41, y + 22],
          [x + 50, y + 51], [x + 16, y + 58], [x - 16, y + 51], [x - 54, y + 56]], '#fff0c4', '#bc9c60', 2);
    line([[x - 46, y + 49], [x - 18, y + 36], [x + 15, y + 49], [x + 46, y + 34]], '#e3bd6c', 3);
    line([[x - 9, y + 24], [x - 2, y + 43], [x + 25, y + 52]], '#85afb9', 4);
    ctx.beginPath();
    ctx.moveTo(x, y + 46);
    ctx.bezierCurveTo(x - 18, y + 22, x - 33, y + 9, x - 33, y - 9);
    ctx.bezierCurveTo(x - 33, y - 52, x + 33, y - 52, x + 33, y - 9);
    ctx.bezierCurveTo(x + 33, y + 9, x + 18, y + 22, x, y + 46);
    ctx.fillStyle = '#32638b';
    ctx.fill();
    textMark(x, y - 10, 44, '#fffbec');
  }
  function frequencies(kind, x, y) {
    const selected = { always: '1111111111', usually: '1110111111', often: '1110111011', sometimes: '0100100010' }[kind];
    if (!selected) return;
    const columns = selected.length / 2;
    for (const [i, value] of [...selected].entries()) {
      const bx = x + i % columns * 34, by = y + Math.floor(i / columns) * 32;
      rounded(bx, by, 26, 25, 4, value === '1' ? '#e1eed9' : '#f6ebd8', value === '1' ? '#60846c' : '#b3a188');
      if (value === '1') line([[bx + 5, by + 13], [bx + 10, by + 17], [bx + 20, by + 7]], '#30654a', 3);
    }
  }
  async function portrait(name, center, top, maxHeight, mirror, anchor = .5) {
    const source = await asset(portraits[name][0]);
    const [sx, sy, sw, sh] = portraits[name][1] ?? [0, 0, source.naturalWidth, source.naturalHeight];
    const height = Math.min(maxHeight, 182 * sh / sw);
    const width = height * sw / sh;
    ctx.save();
    ctx.translate(center, top);
    if (mirror) ctx.scale(-1, 1);
    ctx.drawImage(source, sx, sy, sw, sh, -width * anchor, maxHeight - height, width, height);
    ctx.restore();
  }
  // The boy's original portrait faces right and the listener's faces left.
  const drawListener = (x, speaker) => portrait('listener', x, 456, 158, x < speaker);
  if (dialogue) {
    const frame = await asset(file);
    if (frame.naturalWidth !== W || frame.naturalHeight !== H) throw Error('Unexpected dialogue frame: ' + file);
    const past = dialogue === 'past';
    const centered = dialogue === 'center' || dialogue === 'offset';
    const speaker = past ? 652 : dialogue === 'center' ? 428 : 224;
    // Keep the entire balloon, including its tail, and the existing modal gestures
    // or plural listeners. The narrow gap between the characters separates their layers.
    const [left, right, top] = centered ? [speaker - 100, speaker + 96, 436]
      : past ? [449, 565, 455] : [313, 426, 451];
    ctx.drawImage(frame, 0, 0, W, top, 0, 0, W, top);
    for (const [x, width] of [[0, left], [right, W - right]]) {
      ctx.drawImage(frame, x, top, width, H - top, x, top, width, H - top);
    }
    ctx.drawImage(frame, 0, top, 1, H - top, left, top, right - left, H - top);
    if (centered) await portrait('boy', speaker, 435, 188, false);
    else await drawListener(speaker + (past ? -146 : 146), speaker);
    return { url: canvas.toDataURL(file.endsWith('.png') ? 'image/png' : 'image/webp', .95), image: {} };
  }
  async function getScene() {
    const src = await asset(file);
    let crop;
    if (panelCrop) {
      crop = panelCrop;
    } else if (src.naturalWidth === 860) {
      const sourceLeft = ({ past: 70, ongoing: 235 })[sourceBase.meaning] ?? 387;
      crop = [sourceLeft + 5, 24, 379, 378];
    } else if (src.naturalWidth === 700) {
      crop = [42, 29, 371, 343];
    } else {
      const custom = {
        'build-live-2': [657, 36, 649, 649],
        'build-be-noun-4': [412, 47, 1088, 680],
        'build-be-adjective-4': [402, 45, 1095, 628],
        'build-be-adjective-4-past': [35, 43, 955, 590],
        'build-be-adjective-5': [406, 41, 1080, 581],
        'build-be-adjective-5-past': [41, 43, 954, 565],
      };
      crop = custom[sourceBase.id];
    }
    if (!crop) throw Error('No crop for ' + sourceBase.id);
    const scene = document.createElement('canvas');
    scene.width = crop[2];
    scene.height = crop[3];
    const drawing = scene.getContext('2d');
    drawing.drawImage(src, ...crop, 0, 0, ...crop.slice(2));
    return scene;
  }

  if (q.id === 'level3-32' && !standardFrame) {
    const source = await asset(file);
    canvas.width = source.naturalWidth;
    canvas.height = source.naturalHeight;
    ctx.drawImage(source, 0, 0);
    // Follow the latch edge from the jamb toward the open position.
    ctx.beginPath();
    ctx.moveTo(950, 421);
    ctx.quadraticCurveTo(1016, 451, 1107, 411);
    ctx.lineCap = 'round';
    for (const [width, color] of [[16, '#fff8e8'], [9, '#35677a']]) {
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      ctx.stroke();
    }
    poly([[1125, 402], [1105, 432], [1091, 402]], '#35677a', '#fff8e8', 3);
    return { url: canvas.toDataURL('image/webp', .93), image: { questionMarkInArt: true } };
  }

  const token = q.question?.token;
  const modal = q.blocks.find(([role]) => role === '助動詞')?.[1].toLowerCase();
  const frequency = q.blocks.find(([role]) => role === '頻度')?.[1];
  const negative = q.blocks.find(([role]) => role === '否定' || role === '助動詞＋否定');
  const addressed = q.id === 'level3-27' || /\b(?:you|your|yours|yourself|yourselves)\b/i.test(q.en);
  const mode = base.meaning;
  const past = mode === 'past' || mode === 'experience';
  const ongoing = mode === 'ongoing';
  const speakerName = negative ? (addressed ? 'boy-' : 'girl-') + (negative[0] === '助動詞＋否定' ? negative[1].replace(' ', '-') : 'not')
    : addressed ? (modal && portraits['boy-' + modal] ? 'boy-' + modal : 'boy')
    : modal && portraits['girl-' + modal] ? 'girl-' + modal : ongoing ? 'girl-up' : 'girl';
  const x = past ? 58 : ongoing ? 235 : 388;
  const y = 20, size = 386, bottom = y + size;
  const pairedOngoing = ongoing && addressed && file.endsWith('/question-scenes.webp');
  const speaker = past ? 652 : pairedOngoing ? 224 : ongoing ? x + size / 2 : 224;
  const listener = speaker + (past ? -146 : ongoing ? 170 : 146);
  const tip = past ? speaker - 9 : ongoing ? speaker : speaker + 8;
  const heel = pairedOngoing ? x + 50 : ongoing ? speaker : past ? x + size - 42 : x + 50;
  const outline = [[x, y], [x + size, y], [x + size, bottom], [heel + (ongoing ? 24 : 35), bottom],
                   [tip, ongoing ? 433 : 469], [heel - 26, bottom], [x, bottom]];
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, W, H);
  poly(outline, inset);
  if (ongoing) {
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#b85224';
    ctx.fillStyle = inset;
    for (let i = 0; i < 4; i++) {
      const bx = x - 19 - 20 * i;
      ctx.fillRect(bx, y, 8, size);
      ctx.strokeRect(bx, y, 8, size);
    }
  } else if (mode === 'experience') {
    const colors = ['#b75b31', '#c97750', '#d89372', '#e8b19b'];
    const firstMark = x + size + 14;
    const faceCenter = speaker + 5;
    colors.forEach((color, i) => {
      const margin = i * 31;
      ctx.fillStyle = color;
      const center = firstMark + (faceCenter - firstMark) * i / (colors.length - 1);
      ctx.fillRect(Math.round(center) - 3, y + margin, 6, size - margin * 2);
    });
  }
  const scene = await getScene();
  const needsSide = token === 'where' && !panelCrop;
  let artWidth = needsSide ? 270 : size - 8;
  let artHeight = artWidth * scene.height / scene.width;
  const ax = x + 4, ay = y + (size - artHeight) / 2;
  if (panelCrop && (standardFrame || token !== 'why')) {
    if ((standardFrame || q.level === 1) && artHeight > size - 8) {
      const fittedWidth = (size - 8) * scene.width / scene.height;
      ctx.drawImage(scene, x + (size - fittedWidth) / 2, y + 4, fittedWidth, size - 8);
    } else {
      ctx.drawImage(scene, ax, ay, artWidth, artHeight);
    }
    if (q.id === 'intro-age') {
      // Two rows of five make the birthday girl's age countable at thumbnail size.
      for (let i = 0; i < 10; i++) {
        const row = Math.floor(i / 5);
        const cx = ax + artWidth * (.19 + (i % 5) * .14 + row * .045);
        const foot = ay + artHeight * (.66 + row * .125);
        rounded(cx - 4, foot - 28, 8, 28, 2, row ? '#90c7cf' : '#edb3a3', '#805848');
        ctx.fillStyle = '#ffbd3e';
        ctx.beginPath();
        ctx.ellipse(cx, foot - 35, 3.5, 6.5, 0, 0, 2 * Math.PI);
        ctx.fill();
      }
    }
    if (['level3-67', 'level3-68', 'level3-69'].includes(q.id)) {
      const cx = x + size / 2, cy = y + size * .66;
      ctx.beginPath();
      ctx.moveTo(cx - 66, cy + 20);
      ctx.bezierCurveTo(cx - 12, cy + 20, cx + 25, cy - 45, cx - 3, cy - 43);
      ctx.bezierCurveTo(cx - 41, cy - 44, cx - 32, cy + 30, cx + 62, cy + 4);
      for (const [color, width] of [['#fff8ea', 10], ['#386378', 5]]) {
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.stroke();
      }
      poly([[cx + 72, cy], [cx + 54, cy - 2], [cx + 60, cy + 13]], '#386378', '#fff8ea', 2);
      ctx.font = 'bold 46px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.strokeStyle = '#fffaf0';
      ctx.lineWidth = 7;
      ctx.strokeText('?', cx, cy - 7);
      textMark(cx, cy - 10, 46, '#314b66');
    }
  } else if (token === 'why') {
    rounded(x + 10, 148, 88, 117, 0, '#fff3d9', '#8e583b');
    textMark(x + 54, 211, 83, '#89462e');
    line([[x + 110, 207], [x + 148, 207]], '#8e583b', 4);
    poly([[x + 150, 207], [x + 137, 199], [x + 137, 215]], '#8e583b');
    ctx.drawImage(scene, x + 160, 88, 214, 238);
    ctx.strokeStyle = '#8e583b';
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 160, 88, 214, 238);
  } else if (token === 'where') {
    const [l, t, r, b] = layout;
    const focus = document.createElement('canvas');
    focus.width = artWidth;
    focus.height = artHeight;
    const paint = focus.getContext('2d');
    const sw = scene.width * (r - l) / 100, sh = scene.height * (b - t) / 100;
    const scale = Math.min(focus.width / sw, focus.height / sh);
    const dw = sw * scale, dh = sh * scale;
    paint.drawImage(scene, scene.width * l / 100, scene.height * t / 100, sw, sh,
                    (focus.width - dw) / 2, (focus.height - dh) / 2, dw, dh);
    paint.globalCompositeOperation = 'destination-in';
    paint.translate(focus.width / 2, focus.height / 2);
    paint.scale(focus.width / 2, focus.height / 2);
    const fade = paint.createRadialGradient(0, 0, .45, 0, 0, 1.18);
    fade.addColorStop(0, '#000');
    fade.addColorStop(1, '#0000');
    paint.fillStyle = fade;
    paint.fillRect(-1, -1, 2, 2);
    ctx.drawImage(focus, ax + 2, ay);
    mapPin(x + 326, y + 201);
  } else {
    if (token === 'what' && !layout.length) {
      artWidth = 260;
      artHeight = artWidth * scene.height / scene.width;
      ctx.drawImage(scene, ax, y + (size - artHeight) / 2, artWidth, artHeight);
      rounded(x + 271, 156, 104, 109, 10, '#fff8e8', '#c4a888');
      textMark(x + 323, 214, 70, '#314b66');
    } else {
      ctx.drawImage(scene, ax, ay, artWidth, artHeight);
    }
    if (token === 'what') {
      for (const [i, [l, t, r, b]] of layout.entries()) {
        const bx = ax + l * artWidth / 100, by = ay + t * artHeight / 100;
        const w = (r - l) * artWidth / 100, h = (b - t) * artHeight / 100;
        const cx = bx + w / 2, cy = by + h / 2;
        rounded(bx, by, w, h, Math.min(w, h) * .2, '#fff8e8', '#c4a888');
        if (!i) textMark(cx, cy, Math.min(75, w * .65, h * .85), '#314b66');
      }
    }
    if (q.id === 'level3-what-do-check-1') {
      const left = ax + artWidth * .79, top = ay + artHeight * .08;
      rounded(left, top, 61, 64, 6, '#fff9e9', '#9b7654');
      for (const dy of [17, 42]) {
        line([[left + 8, top + dy], [left + 14, top + dy + 5], [left + 23, top + dy - 6]], '#34745b', 4);
        line([[left + 31, top + dy], [left + 51, top + dy]], '#96785f', 3);
      }
    }
  }
  const cueX = mode === 'experience' ? 591 : past ? 503 : ongoing ? x + size + 39 : 316;
  if (frequency) frequencies(frequency, past || ongoing ? cueX : cueX - 102, 148);
  poly(outline, null, ink);
  await portrait(speakerName, speaker, ongoing ? 435 : 442, ongoing ? 188 : 177, past, ongoing ? .5 : .44);
  if (addressed) await drawListener(listener, speaker);
  if (q.id === 'intro-hold-ball-plural') await portrait('second-listener', listener + 121, 457, 156, false);
  const image = { questionMarkInArt: !!token && !['whether', 'when'].includes(token) };
  if (token === 'whether') {
    const we = q.blocks.some(([role, word]) => role === 'S' && word.toLowerCase() === 'we');
    const markX = ongoing ? speaker + (we ? 66 : -66) : speaker;
    image.questionMark = [Math.round(markX / W * 100), ongoing ? 69 : 64];
  }
  return { url: canvas.toDataURL('image/webp', .88), image };
}

async function main() {
  const uncomposable = [...selectedIds].filter(id => !pending.some(q => q.id === id));
  if (uncomposable.length) throw Error('Cannot compose artwork for: ' + uncomposable.join(', '));
  if (!pending.length) { console.log('No unregistered derived scenes.'); return; }
  const referenceScenes = new Map();
  for (const q of curriculum.examples.filter(q => q.derivedFrom && layouts[q.question?.token])) {
    const base = byId.get(q.derivedFrom);
    const key = q.question.token + ':' + base.contrastFamily;
    if (!referenceScenes.has(key)) referenceScenes.set(key, base);
  }
  const layoutsByQuestion = pending.map(q => {
    if (dialogue) return { q, dialogue, file: manifest[q.id].file.replace(/-facing(?=\.(png|webp)$)/, '') };
    const standard = standardPanel(q);
    if (standard) {
      const [file, panelCrop] = standard;
      return { q, base: q, file, panelCrop, standardFrame: true };
    }
    const cell = newSceneIndex(q);
    if (cell >= 0) {
      return { q, base: q, standardFrame: true, file: 'assets/character-materials/original-scenes/location-and-giving.webp',
        panelCrop: [cell % 4 * 512, Math.floor(cell / 4) * 512, 512, 512] };
    }
    if (foundationPanels[q.id]) {
      const [file, panelCrop] = foundationPanels[q.id];
      return { q, base: q, file, panelCrop };
    }
    if (questionScenes.has(q.id)) {
      const past = q.blocks.some(([, word]) => /^(did|was|were)$/i.test(word));
      const ongoing = q.blocks.some(([role]) => role === 'be') &&
        q.blocks.some(([role, word]) => role === '述語' && word.endsWith('ing'));
      return { q, base: { meaning: past ? 'past' : ongoing ? 'ongoing' : 'routine' },
        file: 'assets/character-materials/original-scenes/question-scenes.webp', panelCrop: questionScenes.get(q.id) };
    }
    if (originalNegatives[q.id]) {
      return { q, base: { meaning: 'routine' }, file: 'assets/construction/' + originalNegatives[q.id], panelCrop: [391, 23, 383, 381] };
    }
    if (mightPanels[q.id]) {
      return { q, base: { meaning: 'routine' }, file: 'assets/construction/' + q.id + '.png', panelCrop: mightPanels[q.id] };
    }
    if (ongoingPanels[q.id]) {
      const [file, panelCrop] = ongoingPanels[q.id];
      return { q, base: { meaning: 'ongoing' }, file, panelCrop };
    }
    const base = byId.get(q.derivedFrom);
    if (q.id === doorExample) return { q, file: doorArtwork };
    if (reviewedPanels[q.id]) {
      const [file, panelCrop] = reviewedPanels[q.id];
      return { q, base: base ?? q, file, panelCrop };
    }
    const token = q.question?.token;
    if (token === 'who') throw Error('Missing whole-person silhouette scene for ' + q.id);
    const key = base.contrastFamily.replace(/^build-/, '');
    const layout = layouts[token]?.[q.id] ?? layouts[token]?.[key];
    if (['what', 'where'].includes(token) && !layout) throw Error('Missing visual focus for ' + q.id);
    // Every tense of a masked scene refers to the same image the coordinates were drawn against.
    const sourceBase = referenceScenes.get(token + ':' + base.contrastFamily) ??
      (base.meaning === 'experience' ? byId.get(manifest[base.id]?.reusedFrom) : null) ?? base;
    const sourceArt = manifest[sourceBase.id];
    const file = sourceArt?.originalFile || sourceArt?.file;
    if (!file) throw Error('Missing source art for ' + q.id);
    return { q, base, sourceBase, file, layout };
  });
  const material = 'assets/character-materials/';
  const pose = material + 'modal-speakers/';
  const girlSheet = pose + 'girl-modal-poses.png';
  const portraits = {
    'girl-not': [pose + 'girl-not.webp'],
    'boy-not': [pose + 'boy-not.webp'],
    'girl-cannot': [pose + 'girl-cannot.webp'],
    'girl-must-not': [pose + 'girl-must-not.webp'],
    girl: [material + 'set-01/02-girl-presenting-right.png'],
    'girl-up': [material + 'set-01/10-girl-looking-up.png'],
    listener: [material + 'set-01/05-girl-listening.png'],
    'second-listener': [material + 'set-01/08-purple-girl-listening.png'],
    boy: [material + 'set-01/04-boy-speaking.png'],
    'boy-should': [pose + 'boy-should.png'],
    'boy-must': [pose + 'boy-must.png'],
    'boy-can': [pose + 'boy-can.png'],
    'girl-can': [girlSheet, [0, 0, 627, 627]],
    'girl-might': [girlSheet, [627, 0, 627, 627]],
    'girl-must': [girlSheet, [0, 627, 627, 627]],
    'girl-should': [girlSheet, [627, 627, 627, 627]],
  };
  fs.mkdirSync(output, { recursive: true });
  const host = path.join(root, '.review-tmp', 'advanced-composer.html');
  fs.writeFileSync(host, '<!doctype html><title>Artwork composition</title>');
  const profile = fs.mkdtempSync(path.join(output, 'edge-'));
  const executable = process.env.BROWSER_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
  const browser = spawn(executable, [
    '--headless=new', '--no-first-run', '--allow-file-access-from-files', '--remote-debugging-port=0',
    '--user-data-dir=' + profile, 'about:blank',
  ], { windowsHide: true, stdio: 'ignore' });
  let socket;
  try {
    const portFile = path.join(profile, 'DevToolsActivePort');
    for (let tries = 0; !fs.existsSync(portFile) && tries < 100; tries++) await delay(100);
    const port = fs.readFileSync(portFile, 'utf8').split(/\r?\n/)[0];
    const tabs = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
    socket = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      socket.addEventListener('open', resolve, { once: true });
      socket.addEventListener('error', reject, { once: true });
    });
    let sequence = 0;
    function send(method, params) {
      const id = ++sequence;
      return new Promise((resolve, reject) => {
        function receive({ data }) {
          const reply = JSON.parse(data);
          if (reply.id !== id) return;
          socket.removeEventListener('message', receive);
          if (reply.error) reject(Error(reply.error.message));
          else resolve(reply.result);
        }
        socket.addEventListener('message', receive);
        socket.send(JSON.stringify({ id, method, params }));
      });
    }
    await send('Page.enable');
    const loaded = new Promise(resolve => {
      function receive({ data }) {
        if (JSON.parse(data).method !== 'Page.loadEventFired') return;
        socket.removeEventListener('message', receive);
        resolve();
      }
      socket.addEventListener('message', receive);
    });
    await send('Page.navigate', { url: pathToFileURL(host).href });
    await loaded;
    const entries = {};
    for (const [i, item] of layoutsByQuestion.entries()) {
      const { q, file } = item;
      const expression = '(' + drawArtwork + ')(' + JSON.stringify(item) + ',' + JSON.stringify(portraits) + ')';
      const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (result.exceptionDetails) throw Error(q.id + ': ' + result.exceptionDetails.exception?.description);
      const { url, image } = result.result.value;
      const data = url.match(/^data:image\/(webp|png);base64,(.+)$/);
      if (!data) throw Error('Invalid illustration for ' + q.id);
      fs.writeFileSync(path.join(output, q.id + '.' + data[1]), Buffer.from(data[2], 'base64'));
      if (!image.questionMarkInArt) delete image.questionMarkInArt;
      entries[q.id] = { ...image, source: file };
      if ((i + 1) % 50 === 0 || i + 1 === pending.length) console.log(`Composed ${i + 1}/${pending.length}`);
    }
    fs.writeFileSync(path.join(output, 'entries.json'), JSON.stringify(entries, null, 2));
  } finally {
    socket?.close();
    browser.kill();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
