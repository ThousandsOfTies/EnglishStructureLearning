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
  const edge = { ...voice('Microsoft Ana Online (Natural)'), default: true };
  assert.equal(app.readingVoices([edge, ...available], '').preferred, edge);
});

test('every listening prompt has four distinct pictures and spoken choices', () => {
  const examples = structuredClone(data.examples);
  attachIllustrations(examples, manifest);
  const { visualKey } = createSceneArtwork();
  const byId = new Map(examples.map(q => [q.id, q]));
  assert.equal(visualKey(byId.get('intro-help')), visualKey(byId.get('build-help-3')));
  for (const q of examples) {
    const choices = app.listeningChoices(q, examples, visualKey);
    assert.equal(new Set(choices.map(visualKey)).size, 4, q.id);
    assert.equal(new Set(choices.map(item => item.en.toLowerCase())).size, 4, q.id);
    assert.ok(choices.includes(q));
  }
});

test('voice picker names keep the speaker and provide a fallback for language-only names', () => {
  const { voiceName } = require('../../src/ui/speech.js');
  assert.equal(voiceName('Microsoft Aria Online (Natural) - English (United States)'), 'Aria');
  assert.equal(voiceName('Apple Samantha (Enhanced)'), 'Samantha');
  assert.equal(voiceName('Google US English'), '標準');
});
