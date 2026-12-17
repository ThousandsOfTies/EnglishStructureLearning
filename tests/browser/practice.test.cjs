'use strict';
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright-core');

const url = pathToFileURL(path.resolve(__dirname, '../../index.html')).href;
let browser;
before(async () => {
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' });
});
after(async () => browser?.close());

async function practice(t, hash = '') {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  context.on('page', page => page.on('pageerror', error => errors.push(error.message)));
  t.after(async () => {
    await context.close();
    assert.deepEqual(errors, []);
  });
  context.setDefaultTimeout(5000);
  // Verify the requested utterance and both failure paths without a network voice.
  await context.addInitScript(() => {
    window.SpeechSynthesisUtterance = class { constructor(text) { this.text = text; } };
    Object.defineProperty(window, 'speechSynthesis', { value: {
      getVoices: () => [], cancel() {},
      speak(utterance) {
        if (window.voiceError === 'throw') throw new Error('unavailable');
        window.lastSpeech = [utterance.text, utterance.rate];
        if (window.voiceError) utterance.onerror({ error: window.voiceError });
        else utterance.onend();
      },
    } });
  });
  const page = await context.newPage();
  await page.goto(url + hash);
  await page.click('#guideContinue');
  // The guide's close handler restores focus before the first keyboard input.
  await page.waitForSelector('#openGuide[aria-expanded="false"]');
  return page;
}

async function answer(page, id) {
  await page.click('[data-option="' + id + '"]');
  await page.click('#check');
  await page.waitForSelector('#speakSentence');
}

test('picture sentence practice comes first and changing modes survives a reload', async t => {
  const page = await practice(t);
  const modes = page.locator('#modeSwitcher button');
  assert.deepEqual(await modes.allTextContents(), ['絵を見て文をつくる', 'カードを並べる', '音を聞いてえらぶ']);
  const active = page.locator('#modeSwitcher [aria-pressed=true]');
  assert.equal(await active.getAttribute('id'), 'selectMode');
  for (const width of [320, 390, 721, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    const boxes = await modes.evaluateAll(buttons => buttons.map(button => {
      const { left, right, top } = button.getBoundingClientRect();
      return { left, right, top, fits: button.scrollWidth <= button.clientWidth && button.scrollHeight <= button.clientHeight };
    }));
    assert.ok(boxes.every((b, i) => b.fits && b.left >= 0 && b.right <= width &&
      b.top === boxes[0].top && (!i || boxes[i - 1].right <= b.left)), 'mode switcher at ' + width);
  }
  await page.click('#cardsMode');
  await page.reload();
  assert.equal(await active.getAttribute('id'), 'cardsMode');
  await page.click('#selectMode');
  await page.reload();
  assert.equal(await active.getAttribute('id'), 'selectMode');
});

test('the same pair appears for we and us in picture and listening practice on a small screen', async t => {
  const page = await practice(t);
  await page.setViewportSize({ width: 360, height: 760 });
  async function choose(id) {
    await page.click('#openMenu');
    await page.uncheck('#miniView');
    await page.click('[data-lesson="' + id + '"]');
    await page.waitForSelector('#openMenu[aria-expanded="false"]');
  }
  async function checkPair(selector, person) {
    const scene = page.locator(selector);
    const friend = scene.locator('.scene-companion[data-person="' + person + '"]');
    await friend.locator('img').evaluate(img => img.decode());
    const panel = await scene.locator('.scene-illustration').boundingBox();
    const box = await friend.boundingBox();
    assert.ok(box.width > 0 && box.x >= panel.x && box.x + box.width < panel.x + panel.width * .25);
    assert.ok(box.y > panel.y + panel.height * .6 && box.y + box.height <= panel.y + panel.height);
  }
  await choose('intro-rest');
  await checkPair('#pictureScene', 'girl');
  await page.click('#listenMode');
  await checkPair('[data-option="intro-rest"]', 'girl');
  await page.click('#selectMode');
  await choose('intro-flower');
  await checkPair('#pictureScene', 'boy');
  await page.click('#listenMode');
  await checkPair('[data-option="intro-flower-she-us"]', 'boy');
  await checkPair('[data-option="intro-flower-he-us"]', 'girl');
  await page.click('#selectMode');
  await choose('intro-bake-with');
  assert.equal(await page.locator('#pictureScene .scene-companion').count(), 0);
});

test('picture and speed menus keep keyboard focus, correction and progress across modes', async t => {
  const page = await practice(t);
  const choose = async (role, value) => {
    await page.click('#choice-' + role);
    await page.click('[data-choice-value="' + value + '"]');
  };
  await page.press('#choice-S', 'ArrowDown');
  await page.keyboard.press('Escape');
  assert.ok(await page.isVisible('#choice-S:focus'));
  await choose('S', 'あなた');
  await choose('predicate', '泳ぐ');
  await page.click('#choice-support');
  assert.deepEqual(await page.locator('#choiceMenu [role=option]').allTextContents(), ['助述部', '（→）する']);
  await page.click('[data-choice-value="する"]');
  assert.equal(await page.textContent('#choice-support .list-choice-label'), '（→）する');
  await page.click('#check');
  assert.ok(await page.isVisible('#choice-S.wrong'));
  assert.equal(await page.locator('#result [lang=en]').count(), 0);
  await choose('S', '私');
  await page.click('#check');
  assert.equal(await page.textContent('#result [data-role="support"] .answer-ja'), '（→）する');
  await page.click('#speechSpeedToggle');
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  assert.ok(await page.isVisible('#speakSentence:focus'));
  await page.click('#speakSentence');
  assert.deepEqual(await page.evaluate(() => window.lastSpeech), ['I swim.', 0.6]);
  await page.click('#cardsMode');
  await page.click('#listenMode');
  await page.click('[data-option="intro-cry"]');
  await page.click('#check');
  assert.match(await page.textContent('#feedback'), /もう一度/);
  await page.reload();
  assert.ok(await page.isVisible('[data-hear="normal"]'));
  await page.click('#openMenu');
  assert.match(await page.textContent('[data-lesson="intro-swim-i"]'), /✓/);
});

test('listening reports failures before grading and brings play controls back after next', async t => {
  const page = await practice(t);
  await page.click('#listenMode');
  for (const error of ['synthesis-failed', 'throw']) {
    await page.evaluate(value => { window.voiceError = value; }, error);
    await page.click('[data-hear="normal"]');
    assert.match(await page.innerText('#listenStatus'), /もう一度「聞く」/);
    assert.equal(await page.locator('#openCompare').count(), 0);
  }
  await page.evaluate(() => { window.voiceError = null; });
  await page.click('[data-hear="slow"]');
  assert.equal(await page.textContent('#listenStatus'), '');
  await answer(page, 'intro-swim-i');
  assert.ok((await page.locator('[data-hear="normal"]').boundingBox()).y < 0);
  await page.click('#next');
  const play = await page.locator('[data-hear="normal"]').boundingBox();
  assert.ok(play.y >= 0 && play.y + play.height <= 720);
  await page.click('[data-hear="normal"]');
  assert.deepEqual(await page.evaluate(() => window.lastSpeech), ['I am a student.', 1]);
});

test('an older tab can navigate and solve another exercise without erasing the first', async t => {
  const a = await practice(t);
  await a.click('#listenMode');
  const b = await a.context().newPage();
  await b.goto(url);
  await b.click('#openMenu');
  await answer(a, 'intro-swim-i');
  await b.locator('[data-lesson="intro-swim-i"]').filter({ hasText: '✓' }).waitFor();
  await b.click('#closeMenu');
  await b.click('#next');
  await answer(b, 'intro-student');
  await a.reload();
  await a.click('#openMenu');
  for (const id of ['intro-swim-i', 'intro-student']) {
    assert.match(await a.textContent('[data-lesson="' + id + '"]'), /✓/);
  }
});

test('the 40 tense pictures and the main course resume independently, with a shared check mark', async t => {
  const page = await practice(t);
  await page.click('#cardsMode');
  await page.click('#next');
  await page.goto(url + '#tense-pictures');
  await page.click('#guideContinue');
  await page.click('#listenMode');
  await page.click('#next');
  await answer(page, 'tense-bicycle-ongoing');
  await page.click('#openMenu');
  await page.click('#backToCourse');
  await page.waitForSelector('#cardsMode[aria-pressed=true]');
  assert.equal(await page.innerText('#japanese'), '私は生徒です。');
  await page.reload();
  assert.equal(await page.innerText('#japanese'), '私は生徒です。');
  await page.click('#openMenu');
  await page.click('#levelMenu');
  await page.check('input[name=level][value="2"]');
  await page.keyboard.press('Escape');
  await page.uncheck('#miniView');
  assert.match(await page.textContent('[data-lesson="tense-bicycle-ongoing"]'), /✓/);
  await page.click('#closeMenu');
  await page.goto(url + '#tense-pictures');
  await page.reload();
  await page.click('[data-hear="normal"]');
  assert.deepEqual(await page.evaluate(() => window.lastSpeech), ['I am riding a bike.', 1]);
  await page.click('#openMenu');
  assert.match(await page.textContent('[data-lesson="tense-bicycle-ongoing"]'), /✓/);
});

test('comparison fits the speech row and reads a different tense without changing the exercise', async t => {
  const page = await practice(t, '#tense-pictures');
  await page.click('#listenMode');
  await answer(page, 'tense-bicycle');
  await page.click('#speechSpeedToggle');
  await page.click('[data-speed-option="slow"]');
  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({ width, height: 720 });
    const compare = await page.locator('#openCompare').boundingBox();
    const speak = await page.locator('#speakSentence').boundingBox();
    assert.ok(Math.abs(compare.y - speak.y) < 5, 'same row at ' + width);
    assert.ok(compare.x + compare.width <= width);
  }
  await page.click('#openCompare');
  assert.deepEqual(await page.locator('#compareRows mark').allTextContents(), ['ride', 'am riding', 'rode', 'have ridden']);
  await page.click('[data-compare="3"]');
  assert.deepEqual(await page.evaluate(() => window.lastSpeech), ['I have ridden a bike.', 0.6]);
  await page.keyboard.press('Escape');
  assert.ok(await page.isVisible('#openCompare:focus'));
  await page.click('#next');
  assert.equal(await page.locator('#openCompare').count(), 0);
});

test('a downloaded progress file can be previewed, validated and merged on another device', async t => {
  const source = await practice(t);
  await source.click('#listenMode');
  await answer(source, 'intro-swim-i');
  await source.click('#openMenu');
  await source.click('#openBackup');
  const download = source.waitForEvent('download');
  await source.click('#exportProgress');
  const buffer = await readFile(await (await download).path());
  const page = await practice(t);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.click('#listenMode');
  await page.click('#next');
  await answer(page, 'intro-student');
  await page.click('#openMenu');
  await page.click('#openBackup');
  const load = bytes => page.setInputFiles('#backupFile', { name: 'saved.json', mimeType: 'application/json', buffer: bytes });
  await load(Buffer.from('{}'));
  await page.getByText(/読み込めませんでした/).waitFor();
  assert.ok(await page.isHidden('#importProgress'));
  await load(buffer);
  await page.waitForSelector('#importProgress');
  assert.doesNotMatch(await page.textContent('[data-lesson="intro-swim-i"]'), /✓/);
  await page.click('#importProgress');
  assert.match(await page.textContent('#backupStatus'), /合計 2 問/);
  await page.reload();
  await page.click('#openMenu');
  assert.equal(await page.locator('#lessons button').filter({ hasText: '✓' }).count(), 2);
});
