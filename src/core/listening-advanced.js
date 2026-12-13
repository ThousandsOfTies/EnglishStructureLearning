'use strict';
const ConstructionListeningAdvanced = (() => {
  function buckets(items, key) {
    const groups = new Map();
    for (const item of items) {
      const value = key(item);
      if (!groups.has(value)) groups.set(value, []);
      groups.get(value).push(item);
    }
    return groups.values();
  }

  function advancedGroups({ examples, byId, boards, register, registerRows }) {
    const base = q => byId.get(q.practiceBaseId);
    const scene = q => base(q)?.contrastFamily || q.practiceBaseId || q.id;
    const tense = q => base(q)?.meaning;
    const subject = q => base(q)?.slots?.S?.en;
    const pending = q => !boards.has(q.id);
    const modifiers = examples.filter(q => q.level === 3 && !q.question);
    const questions = examples.filter(q => q.level === 4 && q.question);

    // Keep the last few examples in their own family. Reused pictures keep their
    // positions. Alternate which row is replaced first across incomplete sets.
    let bottomFirst = false;
    function setsOfFour(items, level) {
      if (items.length < 4) return;
      if (items.length % 4) bottomFirst = !bottomFirst;
      for (let i = 0; i < items.length; i += 4) {
        const cards = items.slice(i, i + 4);
        if (cards.length < 4) cards.push(...items.slice(i - 4 + cards.length, i));
        if (items.length % 4 && bottomFirst) cards.push(...cards.splice(0, 2));
        register(cards, level);
      }
    }
    // Two scenes, one per row. Match the grammar down each column. Reuse a
    // previously assigned row only if there is no equally good unused partner.
    function pairRows(rows, level, score) {
      let flip = false;
      const unused = row => row.some(q => q.level === level && pending(q));
      for (const row of rows) {
        if (!unused(row)) continue;
        const partners = rows.filter(other => scene(other[0]) !== scene(row[0]))
          .flatMap(other => level === 4 ? [other, [other[1], other[0]]] : [other])
          .map(other => ({ other, rank: score(row, other) * 2 + Number(unused(other)) }))
          .sort((a, b) => b.rank - a.rank);
        for (const { other } of partners) {
          const [a, b] = row, [c, d] = other;
          if (register(flip ? [b, a, d, c] : [a, b, c, d], level)) {
            flip = !flip;
            break;
          }
        }
      }
    }

    const sameForm = (a, b) => 8 * Number(a.unit === b.unit) + 2 * Number(tense(a) === tense(b)) +
      Number(subject(a) === subject(b)) + Number(a.theme === b.theme);
    const match = ([a, b], [c, d]) => sameForm(a, c) + sameForm(b, d) +
      10 * Number((a.unit === b.unit) === (c.unit === d.unit));

    // The four negative location statements follow the order of their basic forms.
    const locations = ['location-here', 'location-home', 'location-cat-there', 'location-ball-chair'];
    register(locations.map(key => modifiers.find(q => q.listeningFamily === key)), 3);

    // Level 3. Compare modal verbs for one action; a third variant plus the
    // unmodified statement also makes a complete scene.
    const modifier = q => q.blocks?.find(([role]) => role === '助動詞' || role === '頻度')?.[1];
    const doublets = [];
    for (const group of buckets(modifiers.filter(pending), q => q.practiceBaseId || q.id)) {
      if (group.length === 2) doublets.push(group);
      if (group.length === 3) register([base(group[0]), ...group], 3);
      if (group.length >= 4) setsOfFour(group, 3);
    }
    pairRows(doublets, 3, match);
    for (const group of buckets(modifiers.filter(q => pending(q) && base(q)), q => q.unit)) {
      pairRows(group.map(q => [q, base(q)]), 3, ([a], [b]) =>
        8 * Number(tense(a) === tense(b)) +
        4 * Number(modifier(a) === modifier(b)) +
        2 * Number(subject(a) === subject(b)) + Number(a.theme === b.theme));
    }

    // Level 4. Ask different questions about one statement before bringing
    // in the same action at a different time or another scene.
    registerRows([
      // Four ways of asking about soccer after school.
      'level3-21 level3-26 level3-44 level3-07',
      // Size, height, weight and age; quantity versus frequency.
      'level3-70 level3-71 level3-72 level3-73',
      'level3-74 level3-75 ask-frequency-come-3 ask-frequency-rest-3',
      'level3-74 level3-76 ask-frequency-come-3 ask-frequency-dance-3',
    ], 4);
    const pairs = [], extraPairs = [], singles = [];
    for (const group of buckets(questions.filter(pending), scene)) {
      const statements = [...buckets(group, q => q.practiceBaseId)].sort((a, b) => b.length - a.length);
      const ordered = statements.flatMap(items => {
        const types = [...buckets(items, q => q.unit)];
        return [...types.map(type => type[0]), ...types.flatMap(type => type.slice(1))];
      });
      if (ordered.length > 4 && statements.length > 1) {
        // In a large family, compare the questions about each tense together.
        for (const items of statements) {
          if (items.length >= 4) setsOfFour(items, 4);
          else {
            const others = ordered.filter(q => !items.includes(q));
            register([...items, ...others].slice(0, 4), 4, items);
          }
        }
      } else if (ordered.length >= 4) setsOfFour(ordered, 4);
      else if (ordered.length === 1) singles.push(ordered[0]);
      else {
        const [a, b, c] = ordered;
        pairs.push([a, b]);
        if (c) extraPairs.push([b.unit === c.unit ? b : a, c]);
      }
    }
    pairRows(pairs, 4, match);
    pairRows([...pairs, ...extraPairs], 4, match);

    // "How much", "how long" and "how far" each have enough examples
    // to vary the object alone. Keep the measurement being asked for fixed.
    const measurements = singles.filter(q => q.unit === 'how' && q.blocks[1][0] === '疑問主部２');
    for (const items of buckets(measurements, q => q.blocks[1][1])) setsOfFour(items, 4);

    // With no related question, keep the question word and, where possible,
    // the tense and grammatical role being asked about constant.
    for (const group of buckets(singles.filter(pending), q => q.unit)) {
      for (const items of buckets(group, tense)) {
        const ordered = [...buckets(items, q => q.question.target)].flat();
        if (ordered.length >= 4) setsOfFour(ordered, 4);
      }
      const remaining = group.filter(pending);
      if (remaining.length >= 4) setsOfFour(remaining, 4);
      else if (remaining.length) register([...remaining, ...group.filter(q => !pending(q))].slice(0, 4), 4);
    }
  }
  return { advancedGroups };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = ConstructionListeningAdvanced;
