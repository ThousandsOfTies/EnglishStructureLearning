'use strict';
const ConstructionListening = (() => {
  const { choiceSeed } = typeof module !== 'undefined' && module.exports ? require('./grading.js') : ConstructionGrading;
  // Web Speech exposes localized names and identifiers, but no novelty-voice flag.
  const noveltyVoices = new Set([
    'albert', 'badnews', 'bahh', 'bells', 'boing', 'bubbles', 'cellos', 'deranged',
    'goodnews', 'hysterical', 'jester', 'organ', 'pipeorgan', 'superstar', 'trinoids',
    'whisper', 'wobble', 'zarvox', 'siren', 'ベル', '震え', '道化', 'オルガン', 'スーパースター', 'サイレン',
  ]);
  function readingVoices(available, savedURI) {
    const english = available.filter(v => /^en[-_]us$/i.test(v.lang));
    const voices = english.filter(({ name, voiceURI }) => {
      if (/^(Microsoft|Google)\s/i.test(name)) return true;
      const keys = [name.replace(/^Apple\s+/i, '').replace(/\s*\([^)]*\)/g, ''),
        voiceURI.split(/[.:/]/).pop().replace(/-(compact|enhanced|premium)$/i, '')];
      return !keys.some(key => noveltyVoices.has(key.toLowerCase().replace(/[\s_-]/g, '')));
    });
    const preferred = (savedURI && voices.find(v => v.voiceURI === savedURI))
      || voices.find(v => /^(?:(?:Microsoft|Apple)\s+)?Ava\b/i.test(v.name))
      || voices.find(v => /^(?:(?:Microsoft|Apple)\s+)?AvaMultilingual\b/i.test(v.name))
      || voices.find(v => /^(?:Apple\s+)?Samantha\b/i.test(v.name))
      || voices.find(v => /^Google\s+US\s+English\b/i.test(v.name))
      || null;
    return { voices, preferred, onlyNovelty: english.length > 0 && voices.length === 0 };
  }
  function fourChoices(q, answer, others) {
    const options = others.slice(0, 3);
    options.splice(choiceSeed(q.id) % 4, 0, answer);
    return options;
  }
  function listeningChoices(q, examples, visualKey) {
    const groups = Array.from({ length: 10 }, () => []);
    const family = q.listeningFamily || q.contrastFamily || q.id, origin = q.derivedFrom || q.id;
    const offset = choiceSeed(q.id) % examples.length;
    for (let i = 0; i < examples.length; i++) {
      const item = examples[(offset + i) % examples.length];
      // First compare different questions about the same statement.
      let rank;
      if (q.question && item.question) {
        if (q.practiceBaseId && q.practiceBaseId === item.practiceBaseId) rank = item.unit === q.unit ? 1 : 0;
        else if (item.theme === q.theme) rank = item.unit === q.unit ? 2 : 3;
        else rank = 4;
      } else if ((item.listeningFamily || item.contrastFamily || item.id) === family) rank = 5;
      else if ((item.derivedFrom || item.id) === origin) rank = 6;
      else if (q.group && item.group === q.group) rank = 7;
      else rank = (q.unit && item.unit === q.unit) || item.theme === q.theme ? 8 : 9;
      groups[rank].push(item);
    }
    const keys = new Set([visualKey(q)]), spoken = new Set([q.en.toLowerCase()]), others = [];
    for (const group of groups) {
      for (const item of group) {
        const words = item.en.toLowerCase(), key = visualKey(item);
        if (keys.has(key) || spoken.has(words)) continue;
        others.push(item); keys.add(key); spoken.add(words);
        if (others.length === 3) return fourChoices(q, q, others);
      }
    }
    throw new Error('Missing distinct listening pictures for ' + q.id);
  }
  return { readingVoices, listeningChoices };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = ConstructionListening;
