'use strict';
const ConstructionListening = (() => {
  const commonJS = typeof module !== 'undefined' && module.exports;
  const { foundationGroups } = commonJS ? require('./listening-foundation.js') : ConstructionListeningFoundation;
  const { tenseGroups } = commonJS ? require('./listening-tense.js') : ConstructionListeningTense;
  const { advancedGroups } = commonJS ? require('./listening-advanced.js') : ConstructionListeningAdvanced;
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

  // Build from the complete curriculum, never from the shuffled course or the
  // first question a learner visits. A board is always in row-major order.
  const indexes = new WeakMap();
  function buildBoards(examples, visualKey) {
    const byId = new Map(examples.map(q => [q.id, q]));
    const boards = new Map();
    function register(cards, level, targets = cards) {
      if (cards.length !== 4 || cards.some(q => !q || q.level > level || Boolean(q.question) !== (level === 4))) return false;
      if (new Set(cards.map(q => q.en.toLowerCase())).size !== 4 ||
          new Set(cards.map(visualKey)).size !== 4) return false;
      // A review sentence can support another board without losing its own.
      for (const q of targets) {
        if (q.level === level && !boards.has(q.id)) boards.set(q.id, cards);
      }
      return true;
    }
    function registerRows(rows, level) {
      for (const row of rows) register(row.split(' ').map(id => byId.get(id)), level);
    }
    const context = { examples, byId, boards, register, registerRows };
    foundationGroups(context);
    tenseGroups(context);
    advancedGroups(context);
    return boards;
  }

  function listeningChoices(q, examples, visualKey) {
    let index = indexes.get(examples);
    if (index?.visualKey !== visualKey) {
      index = { visualKey, boards: buildBoards(examples, visualKey) };
      indexes.set(examples, index);
    }
    const cards = index.boards.get(q.id);
    if (!cards) throw new Error('Missing listening group for ' + q.id);
    return cards;
  }
  return { readingVoices, listeningChoices };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = ConstructionListening;
