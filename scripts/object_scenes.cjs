// Draw the classroom and shop scenes on the same 860 x 644 canvas as the other comparisons.
'use strict';
const { Path2D } = require('@napi-rs/canvas');
const ownerTags = require('./owner_tags.cjs');

// Contact anchors within the transparent, six-column, 256 px object sheet.
const items = {
  0: [139, 244], 3: [132, 251], 4: [110, 238], 7: [98, 253],
  8: [121, 250], 11: [115, 224], 12: [142, 219], 15: [130, 215],
  16: [127, 231], 19: [115, 190], 20: [125, 178], 23: [117, 212],
};

function drawShadow(c, x, y, radius = 106) {
  c.save();
  c.translate(x, y);
  c.scale(radius / 106, .16);
  const shadow = c.createRadialGradient(0, 0, 0, 0, 0, 106);
  shadow.addColorStop(0, '#65260699');
  shadow.addColorStop(1, '#65260600');
  c.fillStyle = shadow;
  c.fillRect(-106, -106, 212, 212);
  c.restore();
}

function drawItem(c, sheet, tile, x, bottom, scale = 1, depth = 1, turn = 0) {
  const [cx, cy] = items[tile];
  c.save();
  c.translate(x, bottom);
  c.scale(scale, scale * depth);
  drawShadow(c, 0, 0);
  if (turn) {
    // Lay the pencil and ruler along the surface, turning around their centres.
    c.translate(0, -20);
    c.rotate(turn);
    c.translate(0, cy-135);
  }
  // The book cover extends one pixel below its cell. The next row starts with blank space.
  const height = tile < 18 ? 256 : 248;
  c.drawImage(sheet, tile % 6 * 256, Math.floor(tile/6) * 256 + 8, 256, height,
    -cx, 8-cy, 256, height);
  c.restore();
}

// Like the kite scene (level3-40), the hook wraps behind the subject and
// the dot is closest to the viewer. The object covers only the back arc.
function groundQuestion(c) {
  c.save();
  c.fillStyle = 'rgba(83, 67, 46, .49)';
  c.fill(new Path2D(
    'M249 264 C252 212 630 215 630 257 C630 292 466 284 465 309 ' +
    'L414 309 C413 267 570 279 570 258 C570 239 298 237 298 266 ' +
    'C298 277 247 276 249 264 Z'
  ));
  c.beginPath();
  c.ellipse(440, 329, 39, 11, 0, 0, 2 * Math.PI);
  c.fill();
  c.restore();
}

// Locations are indexed by PLACES in curriculum/question_families.py.
// Two objects were painted directly on the furniture to match its perspective.
const furniture = ['chair', 'desk', 'under'];
const furnished = { 3: 'desk-book', 7: 'chair-umbrella' };
const placements = {
  0: [434, 225, .66], 4: [425, 362, .62],
  8: [445, 207, .79], 11: [435, 362, .81],
  12: [442, 225, .76, .68, .74], 15: [440, 207, .58], 16: [438, 362, .55],
  19: [431, 225, .72], 20: [443, 207, .82, .52, .35], 23: [443, 367, .81, .77],
};

// Register the same cord against its object regardless of where it stands.
function tiePoint(tile, x, y) {
  const layout = ownerTags.layouts[tile];
  const [cx, cy] = items[tile];
  // owner_tags uses a 3 px inset on each 256 px square in the sheet.
  const dx = x - (cx - 3 + layout.object[0]);
  const dy = y - (cy - 3 + layout.object[1]);
  return { layout, dx, dy };
}

function priceTag(c, tile, x, y, price, { line, label }) {
  const { layout, dx, dy } = tiePoint(tile, x, y);
  const [kx, ky] = layout.knot;
  c.save();
  c.shadowColor = '#74391155';
  c.shadowBlur = 6;
  c.shadowOffsetY = 4;
  const paper = c.createLinearGradient(630, 315, 800, 393);
  paper.addColorStop(0, '#fff1b3');
  paper.addColorStop(1, '#ffd577');
  line([[586, 367], [618, 318], [788, 311], [812, 394], [621, 404]], '#88481a', 3, paper);
  c.restore();
  c.beginPath();
  c.arc(616, 365, 10, 0, 2*Math.PI);
  c.fillStyle = '#fffbef';
  c.fill();
  c.strokeStyle = '#87451e';
  c.lineWidth = 3;
  c.stroke();
  for (const [color, width] of [['#70401d', 6], ['#d1995f', 2.5]]) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.save();
    c.translate(dx, dy);
    c.stroke(new Path2D(layout.wrap));
    c.restore();
    c.beginPath();
    c.moveTo(dx+kx, dy+ky);
    c.quadraticCurveTo(626, dy+ky-8, 616, 365);
    c.quadraticCurveTo(580, 377, dx+kx, dy+ky);
    c.stroke();
  }
  label('¥' + price, 715, 354, 48);
}

function colourKey(tile, asking, { box, line, mystery }) {
  const selection = (tile >= 12 ? 2 : 0) + tile % 2;
  for (const [index, paint] of ['#e35748','#3677cf','#ffc329','#5b9e39'].entries()) {
    const x = asking ? [300,380,558,638][index] : 334 + 90*index;
    box(x-31, 72, 62, 62, paint, '#754f39', 31);
    if (!asking && index === selection) {
      const tick = [[x-14,103],[x-4,114],[x+16,92]];
      line(tick, '#6c411a77', 11);
      line(tick, 'white', 7);
    }
  }
  if (asking) mystery(469, 104, 44);
}

// Horizontal views in length-items.png. Each crop spans the object's painted
// edges. The two heights locate its outline near the left and right extremes.
const measuredItems = {
  12: { crop: [34, 992, 566, 65], ends: [30, 11], width: 362 },   // pencil
  15: { crop: [107, 125, 447, 263], ends: [192, 190], width: 342, onTable: true }, // car
  16: { crop: [29, 561, 572, 160], ends: [49, 69], width: 372 }, // open watch
  19: { crop: [693, 145, 469, 221], ends: [154, 158], width: 366, onTable: true }, // shoe
  20: { crop: [652, 974, 567, 100], ends: [8, 8], width: 370 },  // ruler
  23: { crop: [651, 595, 574, 107], ends: [7, 3], width: 374 }, // scarf
};

function measurement(c, sheet, tile, cm, { line, label }) {
  const { crop, ends, width, onTable } = measuredItems[tile];
  const scale = width / crop[2], height = crop[3] * scale;
  const center = 472, left = center - width / 2, right = left + width;
  // Place side views on the counter, and flat diagrams level with the finger.
  const top = Math.round(onTable ? 382 - height : 260 - height / 2);
  const y = Math.min(144, top - 68);
  const ink = '#214c66';
  c.save();
  if (onTable) drawShadow(c, center, top + height, width * .56);
  c.drawImage(sheet, ...crop, left, top, width, height);
  for (const [i, x] of [left, right].entries()) {
    const inward = i === 0 ? 1 : -1;
    const end = top + ends[i] * scale - 6;
    line([[x, y - 16], [x, y + 16]], ink, 4);
    c.setLineDash([7, 7]);
    line([[x, end], [x, y + 23]], '#46758a', 3);
    c.setLineDash([]);
    line([[x + 2*inward, y], [x + 23*inward, y - 10], [x + 23*inward, y + 10]], ink, 2, ink);
    line([[x + 20*inward, y], [center - 86*inward, y]], ink, 5);
  }
  label(cm + ' cm', center, y - 2, 54, ink);
  c.restore();
}

async function paintObject(c, art, { reference, load, nameTag, ...draw }) {
  const [kind, tile, value] = art;
  const asking = kind.endsWith('?');
  const family = kind.replace(/\?$/, '');
  const distant = reference === 'that';
  const boySpeaks = family === 'owner' && !asking;
  let scene;
  if (reference === 'the') {
    scene = 'shared-counter';
    if (family === 'location') scene = 'shared-' + (furnished[tile] ?? furniture[value]);
    if (family === 'where') scene = 'shared-search';
  } else if (distant) {
    // Only the statement uses the scene with a book already on the counter.
    scene = kind === 'name' ? 'pointing-far' : boySpeaks ? 'distant-owner' : 'distant-counter';
  } else {
    scene = boySpeaks ? 'pointing-owner' : 'pointing-near';
  }
  c.drawImage(await load(scene), 0, 0, 860, 644);
  if (family === 'name') {
    if (asking) {
      if (distant) draw.label('?', 723, 270, 190);
      else draw.label('?', 474, 241, 248);
    } else if (!distant) {
      drawItem(c, await load('pointing-items'), tile, 513, 396, 1.19);
    }
    return;
  }
  if (family === 'length') {
    measurement(c, await load('length-items'), tile, asking ? '?' : value, draw);
    return;
  }
  const sheet = await load('pointing-items');
  // Move the item, cord and tag together toward the far end of the counter.
  if (distant) {
    c.translate(818, 390);
    c.scale(.7, .7);
    c.translate(-818, -390);
  }
  switch (family) {
    case 'location':
      if (!furnished[tile]) drawItem(c, sheet, tile, ...placements[tile]);
      break;
    case 'where':
      groundQuestion(c);
      drawItem(c, sheet, tile, tile === 7 || tile === 4 ? 400 : 422, 272);
      break;
    case 'owner': {
      const x = tile === 4 || tile === 7 ? 469 : 503;
      const y = 390;
      drawItem(c, sheet, tile, x, y);
      const { layout, dx, dy } = tiePoint(tile, x, y);
      c.save();
      c.translate(dx, dy);
      await nameTag({ ...layout, eye: [706-dx, 254-dy, -8] }, asking);
      c.restore();
      break;
    }
    case 'price': {
      const x = tile === 4 || tile === 7 ? 475 : 506;
      drawItem(c, sheet, tile, x, 394);
      priceTag(c, tile, x, 394, asking ? '?' : value, draw);
      break;
    }
    case 'color':
      drawItem(c, sheet, tile, 458, 382, 1.06);
      colourKey(tile, asking, draw);
      break;
    default: throw new Error('Unknown object family ' + family);
  }
}

module.exports = { paintObject };
