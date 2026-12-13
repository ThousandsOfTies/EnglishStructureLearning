'use strict';
const ConstructionComparison = (() => {
  const tenseOrder = { routine: 0, state: 0, ongoing: 1, past: 2, experience: 3 };

  function tenseRows(examples, q) {
    if (q.contrastFamily) {
      return examples.filter(item => item.level === 2 && item.contrastFamily === q.contrastFamily)
        .sort((a, b) => tenseOrder[a.meaning] - tenseOrder[b.meaning]);
    }
    // Some individual scenes link directly to a present-tense introduction.
    // A pronoun exercise may share that link but change who acts or receives.
    if (!q.foundationId || !q.slots) return [];
    const matches = item => item.slots && ['S', 'P1', 'P2'].every(role => item.slots[role].ja === q.slots[role].ja);
    const pair = examples.find(item => item.level === 2 && !item.contrastFamily &&
      item.foundationId === q.foundationId && tenseOrder[item.meaning] !== tenseOrder[q.meaning] && matches(item));
    if (pair) return [q, pair].sort((a, b) => tenseOrder[a.meaning] - tenseOrder[b.meaning]);
    const present = examples.find(item => item.id === q.foundationId);
    return tenseOrder[q.meaning] > 0 && present && matches(present) ? [present, q] : [];
  }

  function comparisonRows(examples, q) {
    let rows;
    if (q.level === 2) {
      rows = tenseRows(examples, q);
    } else if (q.level >= 3 && q.practiceBaseId) {
      const source = examples.find(item => item.id === q.practiceBaseId);
      // A question can change the speaker or add a modal to its source scene.
      const base = q.base && q.base !== source?.en ? { id: 'base', en: q.base, ja: 'もとの文' } : source;
      if (!base) return [];
      rows = [base, ...examples.filter(item => item.level === q.level && item.practiceBaseId === q.practiceBaseId)];
    } else return [];
    return rows.length >= 2 ? rows : [];
  }

  // Longest common subsequence. On a tie keep the earlier word in the
  // statement, so “You are …” → “Are you …?” marks the moved auxiliary.
  function commonWords(a, b) {
    let previous = Array(b.length + 1).fill([]);
    for (const word of a) {
      const line = [[]];
      for (let j = 0; j < b.length; j++) {
        const left = line[j], above = previous[j + 1];
        line.push(word === b[j] ? [...previous[j], word] : left.length > above.length ? left : above);
      }
      previous = line;
    }
    return previous.at(-1);
  }

  function comparisonParts(rows, row) {
    if (rows.length < 2) return [{ text: row.en, changed: false }];
    const words = text => text.replace(/[.?]$/, '').split(' ');
    const common = rows.map(item => words(item.en.toLowerCase())).reduce(commonWords);
    const parts = [];
    let index = 0;
    for (const text of words(row.en)) {
      const changed = text.toLowerCase() !== common[index];
      if (!changed) index++;
      const last = parts.at(-1);
      if (last?.changed === changed) last.text += ' ' + text;
      else {
        if (last) parts.push({ text: ' ', changed: false });
        parts.push({ text, changed });
      }
    }
    if (/[.?]$/.test(row.en)) parts.push({ text: row.en.at(-1), changed: false });
    return parts;
  }

  return { comparisonRows, comparisonParts };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = ConstructionComparison;
