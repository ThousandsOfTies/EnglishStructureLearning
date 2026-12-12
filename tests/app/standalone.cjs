'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { data, get } = require('./fixtures.cjs');

test('the local-file page embeds the current curriculum and app source', () => {
  const html = fs.readFileSync(path.join(__dirname, '../../index.html'), 'utf8');
  const match = html.match(/<script id="curriculum" type="application\/json">([\s\S]*?)<\/script>/);
  assert.ok(match);
  assert.deepEqual(JSON.parse(match[1]), {
    ...data,
    examples: data.examples.map(({ pictureHint, scene, ...example }) => example),
  });
  const page = html.replace(/\r\n/g, '\n');
  const src = path.join(__dirname, '../../src');
  for (const folder of ['', 'core', 'ui']) {
    const files = fs.readdirSync(path.join(src, folder)).filter(file => file.endsWith('.js'));
    for (const file of files) {
      const source = fs.readFileSync(path.join(src, folder, file), 'utf8');
      assert.ok(page.includes(source.replace(/\r\n/g, '\n')), path.join(folder, file));
    }
  }
  const styles = ['base.css', 'practice.css', 'lessons.css', 'illustrations.css',
    'controls.css', 'drawer-and-guides.css', 'answers.css', 'listening.css'];
  assert.deepEqual(fs.readdirSync(path.join(src, 'styles')).filter(f => f.endsWith('.css')).sort(), [...styles].sort());
  const css = styles.map(file => fs.readFileSync(path.join(src, 'styles', file), 'utf8')).join('\n');
  assert.ok(page.includes(css.replace(/\r\n/g, '\n')), 'embedded styles match source order and text');
  assert.ok(!html.includes('__CONSTRUCTION_'));
  assert.doesNotMatch(html, /sceneClue|scene-clue|imageClue/);
  const manifest = require('../../data/construction-illustrations.json');
  const embeddedImages = html.match(/<script id="illustrations" type="application\/json">([\s\S]*?)<\/script>/);
  assert.deepEqual(JSON.parse(embeddedImages[1]), {
    ...manifest,
    images: Object.fromEntries(Object.entries(manifest.images).map(([id, { clue, ...image }]) => [id, image])),
  });
  assert.deepEqual(Object.keys(manifest.images).sort(), data.examples.map(q => q.id).sort());
  for (const [id, illustration] of Object.entries(manifest.images)) {
    assert.ok(get(id), id);
    assert.ok(illustration.alt);
    assert.equal(typeof illustration.clue, 'string');
    const bytes = fs.readFileSync(path.join(__dirname, '../..', illustration.file));
    let width, height;
    if (illustration.file.endsWith('.webp')) {
      assert.equal(bytes.toString('ascii', 0, 4), 'RIFF', id);
      assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', id);
      const encoding = bytes.toString('ascii', 12, 16);
      if (encoding === 'VP8X') {
        width = 1 + bytes.readUIntLE(24, 3);
        height = 1 + bytes.readUIntLE(27, 3);
      } else {
        assert.equal(encoding, 'VP8 ', id);
        assert.deepEqual([...bytes.subarray(23, 26)], [0x9d, 0x01, 0x2a], id);
        width = bytes.readUInt16LE(26) & 0x3fff;
        height = bytes.readUInt16LE(28) & 0x3fff;
      }
    } else {
      assert.equal(bytes.toString('ascii', 1, 4), 'PNG', id);
      width = bytes.readUInt32BE(16);
      height = bytes.readUInt32BE(20);
    }
    assert.deepEqual([width, height], [860, 644], id);
  }
});
