'use strict';
const ConstructionGrading = (() => {
  const roles = ['S', 'support', 'predicate', 'P1', 'P2', 'place', 'time'];
  const advancedOptionalRoles = ['P1', 'P2', '場所', '時'];
  const allOptionalRoles = ['疑問主部２', ...advancedOptionalRoles];
  const predicateSupportRoles = ['support', '助動詞', '助動詞＋否定', '否定', 'be', '疑問の支え'];
  const predicateRoles = new Set([...predicateSupportRoles, 'predicate', '述語', '述語の残り']);
  function isSupportRole(role) { return role === '頻度' || predicateSupportRoles.includes(role); }
  // A question moves the first support in front of the subject. Its seat stays right
  // after the subject, and いつも or a second support stay with that seat.
  function seatAfter(roles) {
    const subject = roles.indexOf('S');
    return subject > 0 && roles.slice(0, subject).some(role => role !== '頻度' && isSupportRole(role)) ? subject : -1;
  }
  function cardsFor(q) {
    return q.practiceFormat === 'slots'
      ? roles.filter(r => q.slots[r].ja).map(r => ({ text: q.slots[r].ja, role: r, en: q.slots[r].en }))
      : q.blocks.map(([role, en, text]) => ({ text, role, en }));
  }
  function targetsFor(q) {
    if (q.practiceFormat === 'slots') return roles;
    const targets = q.blocks.map((_, i) => String(i));
    if (q.review) return targets;
    const core = targets.filter(id => !advancedOptionalRoles.includes(targetRole(q, id)));
    if (q.question && !core.some(id => targetRole(q, id) === '疑問主部２')) {
      core.splice(1, 0, '疑問主部２');
    }
    const optional = advancedOptionalRoles.map(role => targets.find(id => targetRole(q, id) === role) ?? role);
    return [...core, ...optional];
  }
  function targetRole(q, id) {
    return q.practiceFormat === 'slots' || allOptionalRoles.includes(id) ? id : q.blocks[Number(id)][0];
  }
  function expectedTarget(q, i) { return q.practiceFormat === 'slots' ? cardsFor(q)[i].role : String(i); }
  function wrongCardTargets(q, placements) {
    const expected = cardsFor(q).map((_, i) => expectedTarget(q, i));
    return targetsFor(q).filter(target => placements.indexOf(target) !== expected.indexOf(target));
  }
  function isCorrect(q, placements) {
    return wrongCardTargets(q, placements).length === 0;
  }
  function choicesCorrect(q, choices) {
    return targetsFor(q).every(role => choiceMatches(q, choices, role));
  }
  function choiceMatches(q, choices, role) {
    if (q.practiceFormat !== 'slots' && allOptionalRoles.includes(role)) return !choices[role];
    if (q.practiceFormat !== 'slots') return choices[role] === q.blocks[Number(role)][2];
    if (['support', 'P1', 'P2', 'place', 'time'].includes(role) && !q.slots[role].ja) return !choices[role];
    return Object.hasOwn(choices, role) && choices[role] === q.slots[role].ja;
  }
  function usesTarget(q, id) {
    return q.practiceFormat === 'slots' ? Boolean(q.slots[id].ja) : !allOptionalRoles.includes(id);
  }
  function enabledTargets(q, filled) {
    const targets = targetsFor(q).filter(id => usesTarget(q, id));
    if (q.practiceFormat === 'ordered') {
      const firstEmpty = targets.findIndex(id => !filled.includes(id));
      return firstEmpty < 0 ? targets : targets.slice(0, firstEmpty + 1);
    }
    const opening = targets.filter(id => targetRole(q, id) === 'S');
    if (opening.some(id => !filled.includes(id))) return opening;
    if (q.practiceFormat === 'modifiers') {
      const support = targets.filter(id => isSupportRole(targetRole(q, id)));
      const firstEmpty = support.findIndex(id => !filled.includes(id));
      if (support.length > 1 && firstEmpty >= 0) {
        return [...opening, ...support.slice(0, firstEmpty + 1)];
      }
    }
    const predicates = targets.filter(id => {
      const role = targetRole(q, id);
      return predicateRoles.has(role) || (q.practiceFormat === 'modifiers' && role === '頻度');
    });
    const missingPredicate = predicates.some(id => !filled.includes(id));
    return missingPredicate ? [...opening, ...predicates] : targets;
  }
  function place(q, placements, index, target) {
    const cards = cardsFor(q);
    if (!Number.isInteger(index) || !cards[index] || (target !== '' && !targetsFor(q).includes(target))) return placements;
    const next = cards.map((_, i) => placements[i] || '');
    if (target !== '') next.forEach((value, i) => { if (i !== index && value === target) next[i] = ''; });
    next[index] = target;
    return next;
  }
  // Kept for clients that build an English-only review.
  function englishReview(q) {
    return {
      id: q.id + '-english', level: q.level, practiceFormat: 'ordered', review: true,
      blocks: cardsFor(q).filter(card => card.en).map(card => [card.role, card.en, card.en])
    };
  }
  function choiceSeed(id) {
    return [...id].reduce((n, c) => (Math.imul(n, 31) + c.charCodeAt(0)) >>> 0, 17);
  }
  function cardPoolIndices(q, cards = cardsFor(q)) {
    if (q.review) return shuffledIndices(q);
    return q.japaneseOrder.split(' ').map(role => cards.findIndex(card => card.role === role));
  }
  // English-only review still starts out of answer order.
  function shuffledIndices(q) {
    const indices = cardsFor(q).map((_, i) => i);
    let seed = choiceSeed(q.id);
    for (let i = indices.length - 1; i > 0; i--) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const j = seed % (i + 1);
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    if (indices.length > 1 && indices.every((value, i) => value === i)) indices.push(indices.shift());
    return indices;
  }
  return { roles, cardsFor, cardPoolIndices, targetsFor, targetRole, usesTarget, isSupportRole, seatAfter,
    expectedTarget, wrongCardTargets, isCorrect, choicesCorrect, choiceMatches, enabledTargets, place,
    englishReview, shuffledIndices, predicateSupportRoles, choiceSeed };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = ConstructionGrading;
