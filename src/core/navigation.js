'use strict';
const ConstructionNavigation = (() => {
  function visibleExamples(data, filters) {
    const term = (filters.search ?? '').trim().toLowerCase();
    const levels = filters.level ? [filters.level] : filters.levels;
    return data.examples.filter(q => levels.includes(q.level) &&
      (q.level > 2 || !filters.group || filters.group === 'all' || q.group === filters.group) &&
      (!term || [q.ja, q.en, q.focus || '', q.id].some(s => s.toLowerCase().includes(term))));
  }
  function sceneExamples(visible, theme) {
    return theme === 'all' ? visible : visible.filter(q => q.theme === theme);
  }
  function practiceSets(lessons) {
    const sets = [];
    let start = 0;
    while (start < lessons.length) {
      const offset = start, remaining = lessons.length - offset;
      const count = Math.ceil(remaining / 10);
      for (let i = 1; i <= count; i++) {
        const end = offset + Math.ceil(i * remaining / count);
        const past = lessons[end - 1], next = lessons[end];
        if (past.meaning === 'past' && next?.meaning === 'experience' && past.contrastFamily === next.contrastFamily) {
          // Keep both in the next set, then rebalance the remaining sets.
          sets.push(lessons.slice(start, end - 1));
          start = end - 1;
          break;
        }
        sets.push(lessons.slice(start, end));
        start = end;
      }
    }
    return sets;
  }
  // The seed and the current example ID are enough to resume the same round.
  function shuffled(lessons, seed) {
    const result = lessons.slice();
    for (let i = result.length - 1; i > 0; i--) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const j = Math.floor(seed / 4294967296 * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }

  // Each scene is indivisible in textbook order, even if it has eleven questions.
  function sceneSets(scenes) {
    const sets = [];
    let current = [];
    let remaining = scenes.reduce((total, group) => total + group.length, 0);
    for (const group of scenes) {
      // Aim for ten, distributing the last few sentences over the remaining sets.
      const target = remaining / Math.max(1, Math.round(remaining / 10));
      if (current.length && current.length + group.length / 2 >= target && remaining - current.length >= 5) {
        sets.push(current);
        remaining -= current.length;
        current = [];
      }
      current.push(...group);
    }
    if (current.length) sets.push(current);
    return sets;
  }

  function courseScenes(data, filters) {
    const byId = new Map(data.examples.map(q => [q.id, q]));
    const modifiers = new Map();
    const groups = new Map();
    const level = filters.level;
    // The direct link to the 40 tense comparisons remains a self-contained drill.
    const tenseDrill = filters.group === 'tense-pictures';
    if (level === 4) {
      for (const q of data.examples) {
        if (q.level !== 3) continue;
        if (!modifiers.has(q.practiceBaseId)) modifiers.set(q.practiceBaseId, []);
        modifiers.get(q.practiceBaseId).push(q);
      }
    }
    for (const q of visibleExamples(data, filters)) {
      if (level === 2 && !tenseDrill && !filters.extraLevel2 && (q.variant ?? 1) > 1) continue;
      const sourceId = level === 2 ? q.contrastFamily ?? q.id : q.practiceBaseId ?? q.id;
      const key = q.theme + '/' + sourceId;
      if (!groups.has(key)) {
        const base = byId.get(sourceId);
        const foundation = byId.get(base.foundationId);
        const items = [];
        if (!tenseDrill && foundation && foundation.en !== base.en) items.push(foundation);
        if (level > 2) items.push(base, ...(modifiers.get(sourceId) ?? []));
        groups.set(key, { theme: q.theme, sourceId, unit: q.unit, items });
      }
      groups.get(key).items.push(q);
    }
    return [...groups.values()];
  }

  // The catalog is sorted by question word. Space each unit's scenes across
  // the course without sampling, dropping questions or splitting a scene.
  function interleaveQuestions(scenes) {
    const totals = new Map(), positions = new Map();
    for (const { unit } of scenes) totals.set(unit, (totals.get(unit) ?? 0) + 1);
    return scenes.map(scene => {
      const index = positions.get(scene.unit) ?? 0;
      positions.set(scene.unit, index + 1);
      return { scene, order: index / totals.get(scene.unit) };
    }).sort((a, b) => a.order - b.order).map(entry => entry.scene);
  }

  function practiceCourse(data, filters) {
    const level = filters.level ?? Math.max(1, ...(filters.levels ?? []));
    const scenes = courseScenes(data, { ...filters, level });
    const byTheme = new Map();
    let sets = [];
    for (const theme of ['all', ...data.themes.map(t => t.id)]) {
      // Shared foundations occur once per scope, including when a single theme is chosen.
      const filtered = theme === 'all' ? scenes : scenes.filter(scene => scene.theme === theme);
      const scope = level === 4 ? interleaveQuestions(filtered) : filtered;
      const sources = new Set(scope.map(scene => scene.sourceId));
      const statements = new Set(scope.flatMap(scene => scene.items.filter(q => q.level === 2).map(q => q.en)));
      const seen = new Set(), groups = [];
      for (const scene of scope) {
        const group = scene.items.filter(q => {
          // Reserve a direct base for its own scene if another scene uses it as a more general example.
          if (q.level === 1 && sources.has(q.id) && scene.sourceId !== q.id) return false;
          if (seen.has(q.id) || (q.level === 1 && statements.has(q.en))) return false;
          seen.add(q.id);
          return true;
        });
        if (group.length) groups.push(group);
      }
      const lessons = groups.flat();
      const ordered = filters.shuffleSeed ? shuffled(lessons, filters.shuffleSeed) : lessons;
      byTheme.set(theme, ordered);
      if (theme === (filters.sceneTheme ?? 'all')) {
        sets = filters.shuffleSeed ? practiceSets(ordered) : sceneSets(groups);
      }
    }
    return { mini: filters.courseView === 'mini', byTheme, matching: byTheme.get(filters.sceneTheme ?? 'all'), sets };
  }
  function listedLessons(lessons, unfinishedOnly, completed) {
    return unfinishedOnly ? lessons.filter(q => !completed.has(q.id)) : lessons;
  }
  function coursePosition(course, current) {
    const setIndex = Math.max(0, course.sets.findIndex(set => set.some(q => q.id === current.id)));
    const lessons = course.mini ? (course.sets[setIndex] ?? []) : course.matching;
    return { lessons, setIndex, index: navigationIndex(lessons, current) };
  }
  // Legacy navigation for clients that advance immediately after an answer.
  function nextAfterAnswer(course, { lessons, setIndex, index }, completed, unfinishedOnly) {
    const firstUnfinished = items => items.find(q => !completed.has(q.id));
    if (unfinishedOnly) {
      const next = firstUnfinished(lessons);
      return next ? { id: next.id, label: '次の未クリア問題へ →' } : { label: 'この範囲はクリア' };
    }
    const next = index < 0 ? null : lessons[index + 1];
    if (next) return { id: next.id, label: '次の場面へ →' };
    if (!course.mini) return { label: '次の場面へ →' };
    const unfinished = firstUnfinished(lessons);
    if (unfinished) return { id: unfinished.id, label: 'セットの残りの問題へ →' };
    const nextSet = course.sets[setIndex + 1];
    if (nextSet) return { id: (firstUnfinished(nextSet) || nextSet[0]).id, label: '次のセットへ →' };
    return { label: '次の場面へ →' };
  }
  function navigationIndex(visible, q) {
    const direct = visible.findIndex(item => item.id === q.id);
    return direct >= 0 ? direct : visible.findIndex(item => item.id === q.contrastFamily);
  }
  return { visibleExamples, sceneExamples, practiceSets, practiceCourse, coursePosition, listedLessons,
    nextAfterAnswer, navigationIndex };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = ConstructionNavigation;
