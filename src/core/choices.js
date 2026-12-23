'use strict';
const ConstructionChoices = (() => {
  const { timeChoiceOrders, overlappingPictureLabels, locationDistractors, recipientThingChoices, pictureVocabulary, objectsByVerb, objectChoiceOverrides, foundationChoices } =
    typeof module !== 'undefined' && module.exports ? require('../construction-vocab.js') : ConstructionVocab;
  const { targetRole, isSupportRole, predicateSupportRoles } =
    typeof module !== 'undefined' && module.exports ? require('./grading.js') : ConstructionGrading;
  const basicSupportChoices = ['する', 'した', 'である', 'であった'];
  const presentSupports = ['する', 'である'];
  const perfectSupports = [...basicSupportChoices, 'もっている'];
  const polaritySupports = [...perfectSupports, '〜しない', '〜しなかった', '〜ではない', '〜ではなかった', 'もっていない'];
  const supportLabels = {
    する: '（→）する',
    した: '（→）した',
    である: '（＝）である',
    であった: '（＝）であった',
    もっている: '（〜）もっている',
    '〜しない': '（→）〜しない',
    '〜しなかった': '（→）〜しなかった',
    '〜ではない': '（＝）〜ではない',
    '〜ではなかった': '（＝）〜ではなかった',
    もっていない: '（〜）もっていない',
  };
  function supportLabel(role, value) {
    return isSupportRole(role) && Object.hasOwn(supportLabels, value) ? supportLabels[value] : value;
  }
  function supportChoices(data, q, category, correct) {
    if (category === '助動詞＋否定') {
      const modals = data.level2Choices['助動詞'];
      const negativeModals = data.level2Choices['助動詞＋否定'];
      return [...new Set([
        correct,
        modals.can, negativeModals.cannot,
        modals.might, negativeModals['might not'],
      ])];
    }
    if (!Object.hasOwn(supportLabels, correct)) return null;
    if (q.level === 1) return [...presentSupports];
    const hasModal = q.practiceFormat !== 'slots' &&
      q.blocks.some(([role]) => role === '助動詞' || role === '助動詞＋否定');
    if (hasModal && category === 'be') return ['である'];
    if (category === '否定' || (q.practiceFormat === 'modifiers' && !hasModal)) return [...polaritySupports];
    const hasExperience = q.level === 2 && q.contrastFamily && q.meaning !== 'ongoing' &&
      choiceIndex(data.examples).byId.has(q.contrastFamily + '-experience');
    if (hasExperience || q.question?.token === 'whether' || correct === 'もっている') return [...perfectSupports];
    return [...basicSupportChoices];
  }
  function rotateChoices(options, seed) {
    // Rotation uses a character sum to preserve the published menu order.
    const offset = [...seed].reduce((sum, char) => sum + char.charCodeAt(0), 0) % options.length;
    return options.slice(offset).concat(options.slice(0, offset));
  }
  const questionChoices = {
    whether: 'かどうか', what: 'なに（何）', who: 'だれ（誰）', where: 'どこ（何処）',
    when: 'いつ（何時）', why: 'なぜ（何故）', which: 'どれ・どの', how: 'どう', whose: 'だれの'
  };
  const subjectChoices = ['私', 'あなた', '彼', '彼女', '私たち', 'あなたたち', '彼ら', 'それ'];
  const frequencyChoiceOrder = new Map(['いつも', 'たいてい', 'よく', 'ときどき'].map((label, rank) => [label, rank]));
  const timeChoiceRanks = timeChoiceOrders.map(labels => new Map(labels.map((label, rank) => [label, rank])));
  const preferredChoiceOrder = new Map([
    ...Object.values(supportLabels),
    '〜できる（可能だと言える）', '〜できない（可能だとは言えない）',
    '〜するかもしれない（言い切れないが、ありえる）', '〜しないかもしれない（言い切れないが、ありえる）',
    ...Object.values(questionChoices),
    ...subjectChoices, '彼女たち',
  ].map((label, index) => [label, index]));
  const japaneseOrder = new Intl.Collator('ja');
  function distinctAlternatives(correct, values) {
    return [...new Set(values)].filter(text => text && text !== correct);
  }
  const pictureConflicts = {};
  for (const [role, groups] of Object.entries(overlappingPictureLabels)) {
    const conflicts = new Map();
    for (const group of groups) {
      const labels = new Set(group.split(' '));
      for (const label of labels) {
        if (!conflicts.has(label)) conflicts.set(label, new Set());
        for (const other of labels) conflicts.get(label).add(other);
      }
    }
    pictureConflicts[role] = conflicts;
  }
  function pictureAlternatives(role, correct, ordered, limit) {
    const key = { 場所: 'place', 時: 'time', 述語: 'predicate', 述語の残り: 'predicate' }[role] ?? role;
    const conflicts = pictureConflicts[key];
    if (!conflicts) return ordered.slice(0, limit);
    const blocked = new Set(conflicts.get(correct));
    const selected = [];
    for (const label of ordered) {
      // Without a pointing gesture, "here" can fit any pictured location.
      if (blocked.has(label) || (label === 'ここ' && (key === 'P1' || key === 'place'))) continue;
      selected.push(label);
      if (selected.length === limit) break;
      for (const other of conflicts.get(label) ?? []) blocked.add(other);
    }
    return selected;
  }
  function partLabel(q, role, value, showHint = q.level === 1) {
    if (!showHint || !['predicate', '述語', '述語の残り', 'いるもの'].includes(role)) return supportLabel(role, value);
    // The symbol describes the predicate, even with have + been or a modal.
    const be = q.practiceFormat === 'slots'
      ? ['である', 'であった'].includes(q.slots.support.ja) || (q.meaning === 'experience' && q.group.startsWith('be-'))
      : role === 'いるもの' || role === '述語の残り' ||
        q.blocks.some(([r, en]) => (predicateSupportRoles.includes(r) && /^(am|is|are|was|were|be)( not)?$/i.test(en)) ||
          (r === '述語' && /^been\b/i.test(en)));
    return (be ? '（＝）' : '（→）') + value;
  }
  function choiceLabel(q, target, value, showHint) {
    // With a following be, use the same wording whether or not might is correct.
    if (q.blocks?.[target]?.[0] === '助動詞' && q.blocks.some(([role]) => role === 'be')) {
      return value.replace(/^〜するかもしれない/, '〜かもしれない');
    }
    if (target === 'predicate' && q.group === 'make' && q.frame === 'object-description') {
      if (value === 'させる') value = '〜な気持ちにする';
      if (value === 'させている') value = '〜な気持ちにしている';
      if (value === 'させた') value = '〜な気持ちにした';
    }
    return partLabel(q, targetRole(q, target), value, showHint);
  }
  function predicateForm(q, [category, english]) {
    if (q.practiceFormat === 'slots') {
      if (q.meaning === 'ongoing' || q.meaning === 'experience') return q.meaning;
      if (q.slots.support.en) return 'complement';
    } else {
      if (category === '述語の残り') return 'complement';
      const supports = q.blocks.filter(([role]) => predicateSupportRoles.includes(role));
      if (supports.some(([, en]) => /^(?:am|is|are|was|were|be)(?: not)?$/i.test(en))) {
        return /^\w+ing(?: |$)/i.test(english) ? 'ongoing' : 'complement';
      }
    }
    return 'simple';
  }
  // The exercise catalog is fixed for the lifetime of a practice session.
  const indexes = new WeakMap();
  function choiceIndex(examples) {
    if (indexes.has(examples)) return indexes.get(examples);
    const byId = new Map(), slotsByLevel = new Map(), orderedLabels = new Map();
    const predicatesByForm = new Map();
    for (const item of examples) {
      byId.set(item.id, item);
      if (item.practiceFormat === 'slots') {
        if (!slotsByLevel.has(item.level)) slotsByLevel.set(item.level, []);
        slotsByLevel.get(item.level).push(item);
        continue;
      }
      for (const part of item.blocks) {
        const [role, , text] = part;
        if (item.practiceFormat === 'ordered') {
          if (!orderedLabels.has(role)) orderedLabels.set(role, new Set());
          orderedLabels.get(role).add(text);
        }
        if ((role === '述語' || role === '述語の残り') && text && text !== 'する') {
          const key = role + ':' + predicateForm(item, part);
          if (!predicatesByForm.has(key)) predicatesByForm.set(key, []);
          predicatesByForm.get(key).push({ item, text });
        }
      }
    }
    const index = { byId, slotsByLevel, orderedLabels, predicatesByForm };
    indexes.set(examples, index);
    return index;
  }
  function advancedPredicateChoices(data, q, target, block) {
    const [category, , correct] = block;
    const form = predicateForm(q, block);
    const nearby = new Set();
    const other = new Set();
    const pool = choiceIndex(data.examples).predicatesByForm.get(category + ':' + form) ?? [];
    for (const { item, text } of pool) {
      if (item.practiceFormat !== q.practiceFormat && !(q.practiceFormat === 'ordered' && item.practiceFormat === 'modifiers')) continue;
      if (text !== correct) (item.theme === q.theme ? nearby : other).add(text);
    }
    const seed = q.id + target;
    const ordered = [...new Set([...rotateChoices([...nearby], seed), ...rotateChoices([...other], seed)])];
    return [correct, ...pictureAlternatives(category, correct, ordered, 3)];
  }
  function advancedChoices(data, category, english, correct, seed) {
    const entries = Object.entries(data.level2Choices[category]);
    // Vary the distractors between exercises instead of always taking the first entries.
    const ordered = rotateChoices(distinctAlternatives(correct, entries
      .filter(([en]) => en !== english)
      .map(([, ja]) => ja)), seed);
    const limit = !correct || category === '助動詞' ? 4 : 3;
    const alternatives = pictureAlternatives(category, correct, ordered, limit);
    return correct ? [correct, ...alternatives] : alternatives;
  }
  const vocabularyByAnswer = {};
  for (const [role, rows] of Object.entries(pictureVocabulary)) {
    const byAnswer = new Map();
    for (const row of rows) {
      const labels = row.split(' ');
      for (const label of labels) byAnswer.set(label, [...(byAnswer.get(label) ?? []), ...labels]);
    }
    vocabularyByAnswer[role] = byAnswer;
  }
  function foundationCandidates(q, role) {
    if (q.level === 1 && q.slots?.[role]) {
      const { en, ja } = q.slots[role];
      let words = foundationChoices[role]?.[en];
      if (q.group === 'comparison') {
        if (role === 'predicate' && en.startsWith('your ')) {
          return ['私', 'あなた', '彼', '彼女'].map(person => person + 'の' + ja.slice('あなたの'.length));
        }
        if (role === 'predicate') {
          const peers = vocabularyByAnswer.comparisonPredicate.get(ja);
          if (peers) return [ja, ...distinctAlternatives(ja, peers).slice(0, 3)];
        }
      }
      if (role === 'P2' && q.frame === 'object-companion' && en !== 'together') {
        words = 'ひとりで お父さんと お母さんと 友だちと 先生と';
      }
      if (words) return [ja, ...distinctAlternatives(ja, words.split(' ')).slice(0, 3)];
    }
  }
  function objectCandidates(data, q, block, objectRole, scene) {
    let choices = scene?.frame === 'recipient-thing' && recipientThingChoices[scene.group];
    if (!scene && q.blocks.some(([category, en]) => category === '述語' && ['give', 'gives', 'gave', 'giving'].includes(en))) {
      choices = recipientThingChoices.give;
    }
    if (choices) {
      const correct = block ? block[2] : q.slots[objectRole].ja;
      const words = choices[objectRole];
      const options = words.map(en => data.level2Choices[objectRole][en]);
      const alternatives = distinctAlternatives(correct, options);
      return [correct, ...(scene?.group === 'show'
        ? pictureAlternatives(objectRole, correct, alternatives, 3)
        : alternatives.slice(0, 3))];
    }
    if (objectRole === 'P2' && scene?.frame === 'object-location' && locationDistractors[scene.group]) {
      const correct = block ? block[2] : q.slots.P2.ja;
      const locations = locationDistractors[scene.group]
        .map(en => data.level2Choices.P2[en]);
      return [correct, ...distinctAlternatives(correct, locations).slice(0, 3)];
    }
  }
  function pictureCandidates(data, q, menuRole, answer, scene) {
    if (menuRole === 'S') {
      const peers = vocabularyByAnswer.S.get(answer);
      if (peers) return [answer, ...distinctAlternatives(answer, peers).slice(0, 3)];
      return;
    }
    if (scene?.group === 'pronouns-object' && menuRole === 'P1') return [...subjectChoices];
    if (scene?.group === 'pronouns-reflexive' && menuRole === 'P1') {
      return [answer, 'お父さん', 'お母さん', '先生'];
    }
    if (q.question && menuRole === '頻度') {
      // Keep ever available on the other questions too, without pairing
      // the visually similar よく and たいてい.
      return ['いつも', answer === 'たいてい' ? 'たいてい' : 'よく', 'ときどき', '今まで'];
    }
    if (!answer && (menuRole === 'P1' || menuRole === 'P2')) {
      return menuRole === 'P1' ? ['鉛筆', '定規', '消しゴム', '色鉛筆'] : ['本', 'ボール', '花', 'くまのぬいぐるみ'];
    }
    if (menuRole === '疑問主部２') {
      if (!answer) return ['くだもの', '色', 'スポーツ', '時刻'];
      const peers = vocabularyByAnswer['疑問主部２']?.get(answer);
      if (peers) return [answer, ...distinctAlternatives(answer, peers).slice(0, 3)];
    }
    const related = vocabularyByAnswer[menuRole]?.get(answer);
    if (related) {
      const dictionaryRole = { place: '場所', time: '時' }[menuRole] ?? menuRole;
      const available = new Set(Object.values(data.level2Choices[dictionaryRole]));
      const base = scene?.group === 'tense-pictures' ? choiceIndex(data.examples).byId.get(scene.contrastFamily) : null;
      const verb = base?.slots.predicate.en ?? scene?.group ?? q.blocks?.find(([r]) => r === '述語')?.[1];
      const preferred = menuRole === 'P1' ? preferredObjects(verb, q.level, answer) : null;
      const labels = preferred ? [...preferred.split(' '), ...related] : related;
      const alternatives = distinctAlternatives(answer, labels.filter(label => q.practiceFormat === 'slots' || available.has(label)));
      if (menuRole === 'place') {
        // A table can also look like a desk or be in a kitchen. Keep fallback
        // settings subject to the same conflict checks as the closest peers.
        for (const label of ['公園で', '駅で', '庭で', 'お店で', '図書館で']) {
          if (label !== answer && available.has(label) && !alternatives.includes(label)) alternatives.push(label);
        }
      }
      return [answer, ...pictureAlternatives(menuRole, answer, alternatives, 3)];
    }
  }
  function preferredObjects(verb, level, answer) {
    const rule = objectChoiceOverrides[verb];
    if (rule && (!rule.level || rule.level === level) && (!rule.answer || rule.answer === answer) && rule.except !== answer) {
      return rule.words;
    }
    return objectsByVerb[verb];
  }
  function orderedCandidates(data, q, role, block) {
    const token = q.question?.token;
    const [category, english, correct] = block ?? [role];
    if (Object.hasOwn(questionChoices, token) && (category === 'question-marker' || category.startsWith('疑問主部＝'))) {
      return Object.values({ ...questionChoices, [token]: correct });
    }
    if (category === 'support' || category === '疑問の支え' || category === 'be') {
      return supportChoices(data, q, category, correct) ?? [...new Set([...basicSupportChoices, correct])];
    }
    if (isSupportRole(category)) return advancedChoices(data, category, english, correct, q.id + role);
    const candidates = choiceIndex(data.examples).orderedLabels.get(category) ?? [];
    const others = distinctAlternatives(correct, [...candidates, ...Object.values(data.level2Choices[category] ?? {})]);
    const alternatives = pictureAlternatives(category, correct, rotateChoices(others, q.id + role), correct ? 3 : 4);
    return [correct, ...alternatives].filter(Boolean);
  }
  function slotCandidates(data, q, role) {
    if (role === 'support') {
      return supportChoices(data, q, 'support', q.slots.support.ja) ?? [...basicSupportChoices];
    }
    // Reuse all four choices, so even the distractors do not reveal the tense.
    if (role === 'predicate' && q.contrastFamily && (q.meaning === 'past' || q.meaning === 'experience')) {
      q = choiceIndex(data.examples).byId.get(q.contrastFamily);
    }
    const form = role === 'predicate'
      ? predicateForm(q, ['predicate', q.slots.predicate.en]) : null;
    const pool = choiceIndex(data.examples).slotsByLevel.get(q.level) ?? [];
    const candidates = [...pool.filter(item => item.group === q.group),
      ...pool.filter(item => item.theme === q.theme),
      ...pool];
    const correct = q.slots[role].ja;
    const labels = candidates.filter(item => {
      const slot = item.slots[role];
      if (role === 'predicate' && q.group === 'make' && item.group === 'make') return false;
      if (q.group === 'tense-pictures' && slot.en === q.slots[role].en) return false;
      return !form || predicateForm(item, [role, slot.en]) === form;
    }).map(item => item.slots[role].ja);
    const ordered = distinctAlternatives(correct, labels);
    const pictureRole = q.level === 1 && role === 'predicate' ? 'foundationPredicate' : role;
    const alternatives = pictureAlternatives(pictureRole, correct, ordered, 3);
    return [correct, ...alternatives].filter(Boolean);
  }
  function choiceCandidates(data, q, role) {
    const foundation = foundationCandidates(q, role);
    if (foundation) return foundation;
    const block = q.practiceFormat !== 'slots' && q.blocks[Number(role)];
    const objectRole = block ? block[0] : role;
    let scene;
    if ((q.practiceFormat === 'slots' || block) && (objectRole === 'P1' || objectRole === 'P2')) {
      scene = q.practiceFormat === 'slots' ? q : choiceIndex(data.examples).byId.get(q.derivedFrom);
      const options = objectCandidates(data, q, block, objectRole, scene);
      if (options) return options;
    }
    const menuRole = { 場所: 'place', 時: 'time' }[objectRole] ?? objectRole;
    const answer = block ? block[2] : q.slots?.[role]?.ja;
    const picture = pictureCandidates(data, q, menuRole, answer, scene);
    if (picture) return picture;
    if (targetRole(q, role) === 'S') {
      const subject = q.practiceFormat === 'slots' ? q.slots.S.ja : block[2];
      return subject && !subjectChoices.includes(subject) ? [...subjectChoices, subject] : [...subjectChoices];
    }
    if (block && (block[0] === '述語' || block[0] === '述語の残り')) {
      return advancedPredicateChoices(data, q, role, block);
    }
    if (q.practiceFormat === 'ordered') return orderedCandidates(data, q, role, block);
    if (q.practiceFormat === 'modifiers') {
      const [category, english, correct] = block ?? [role];
      const support = isSupportRole(category) ? supportChoices(data, q, category, correct) : null;
      if (support) return support;
      return advancedChoices(data, category, english, correct, q.id + role);
    }
    return slotCandidates(data, q, role);
  }
  function choicesFor(data, q, role) {
    const block = q.blocks?.[role];
    if (q.practiceFormat !== 'slots' && block?.[0] === '助動詞') {
      return Object.entries(data.level2Choices['助動詞']).map(([word, label]) =>
        word === block[1].toLowerCase() ? block[2] : label);
    }
    // Order by the displayed labels, including the shared label for Which questions.
    const candidates = choiceCandidates(data, q, role);
    const category = block?.[0] ?? role;
    let order = preferredChoiceOrder;
    if (category === '頻度') order = frequencyChoiceOrder;
    if (category === 'time' || category === '時') {
      if (candidates.every(label => /^\d+時に$/.test(label))) {
        return candidates.sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
      }
      order = timeChoiceRanks.find(ranks => candidates.every(label => ranks.has(label))) ?? preferredChoiceOrder;
    }
    return candidates.sort((a, b) => {
      const left = choiceLabel(q, role, a);
      const right = choiceLabel(q, role, b);
      const last = order.size;
      const rank = (order.get(left) ?? last) - (order.get(right) ?? last);
      return rank || japaneseOrder.compare(left, right) || (left < right ? -1 : Number(left > right));
    });
  }
  return { choicesFor, choiceLabel, supportLabel, partLabel };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = ConstructionChoices;
