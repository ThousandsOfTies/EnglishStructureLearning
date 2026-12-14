// Artwork coordinates in the 380 px speech panel. Each 250 px object tile has
// its own tie point. The same loop carries either a portrait or a question mark.
'use strict';
const { Path2D } = require('@napi-rs/canvas');

const layouts = {
  0: { // Ball — wrap the cord around its circumference.
    object: [0, -33], wrap: 'M47 104 C42 147 196 171 224 120',
    knot: [224, 120], eye: [253, 197, -12],
  },
  3: { // Book — across the cover and around the pages.
    object: [0, -26], bottomPadding: 9, wrap: 'M69 94 Q63 97 72 98 L191 118 Q198 118 200 125 L208 129',
    knot: [208, 129], eye: [250, 197, -13],
  },
  4: { // Cup handle
    object: [0, -35], wrap: 'M200 127 C182 111 209 96 224 122',
    knot: [224, 122], eye: [248, 199, -12],
  },
  7: { // Umbrella shaft just above the curved grip
    object: [18, -30], bottomPadding: 9, wrap: 'M130 156 C118 160 127 172 140 163',
    knot: [140, 163], eye: [234, 199, -14],
  },
  8: { // Backpack zip pull
    object: [4, -20], wrap: 'M164 160 Q155 172 174 170',
    knot: [174, 170], eye: [247, 204, -11],
  },
  11: { // Back of the cap
    object: [11, -46], wrap: 'M210 140 C205 155 222 155 224 145',
    knot: [224, 145], eye: [255, 204, -11],
  },
  12: { // Pencil ferrule
    object: [2, -17], wrap: 'M176 51 C163 60 187 49 202 81',
    knot: [202, 81], eye: [242, 192, -15],
  },
  15: { // Toy car rear bumper
    object: [3, -24], wrap: 'M219 134 C225 121 240 125 233 139',
    knot: [233, 139], eye: [254, 204, -11],
  },
  16: { // Watch strap
    object: [4, -9], wrap: 'M152 159 Q162 171 183 151',
    knot: [183, 151], eye: [247, 197, -13],
  },
  19: { // Shoelace
    object: [0, -17], wrap: 'M141 68 C128 80 146 88 155 78',
    knot: [155, 78], eye: [228, 198, -13],
  },
};

function cord(c, path, weight = 9) {
  const stroke = new Path2D(path);
  c.lineCap = c.lineJoin = 'round';
  for (const [color, width] of [['#143944', weight], ['#1b9792', weight * .58], ['#94e4d1', weight * .17]]) {
    c.lineWidth = width;
    c.strokeStyle = color;
    c.stroke(stroke);
  }
}

function drawTiedTag(c, layout, tag, face, mystery) {
  const { wrap, knot: [kx, ky], eye: [x, y, tilt] } = layout;
  const length = Math.hypot(x - kx, y - ky);
  const direction = Math.atan2(kx - x, y - ky);
  c.save();
  cord(c, wrap);
  // Draw along the cord's axis, with the knot at zero and eyelet at length.
  c.translate(kx, ky);
  c.rotate(direction);
  cord(c, `M-2 0 C-23 ${length * .3} -13 ${length * .8} 0 ${length}`);
  c.save();
  c.translate(0, length);
  c.rotate(tilt * Math.PI / 180 - direction);
  // The brass eyelet is at (563, 223) in the transparent luggage-tag artwork.
  c.shadowColor = '#56270b55';
  c.shadowOffsetY = 4;
  c.shadowBlur = 5;
  c.drawImage(tag, -89, -29, 179, 183);
  c.shadowColor = 'transparent';
  if (face) c.drawImage(face, -60, 26, 120, 120);
  else mystery(0, 86, 49);
  c.restore();
  // The returning strand crosses the front of the eyelet and ends in the knot.
  cord(c, `M2 0 C23 ${length * .28} 16 ${length * .72} 0 ${length}`);
  cord(c, 'M2 2 Q12 -9 20 -6', 7);
  cord(c, 'M-6 2 L6 -2 M-6 7 L7 3', 8);
  c.restore();
}

module.exports = { layouts, drawTiedTag };
