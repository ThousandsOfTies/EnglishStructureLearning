'use strict';
const ConstructionNavigation = (() => {
  function visibleExamples(data, filters) {
    const term = filters.search.trim().toLowerCase();
    const levels = filters.levels ?? [filters.level];
    return data.examples.filter(q => levels.includes(q.level) &&
      (q.level > 2 || filters.group === 'all' || q.group === filters.group) &&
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
  function practiceCourse(data, filters) {
    const available = visibleExamples(data, filters);
    const visible = available.filter(q => filters.extraLevel2 !== false || q.level !== 2 || (q.variant ?? 1) === 1);
    const byTheme = new Map([['all', visible]]);
    for (const theme of data.themes) byTheme.set(theme.id, []);
    for (const q of visible) byTheme.get(q.theme).push(q);
    const matching = byTheme.get(filters.sceneTheme);
    const mini = filters.courseView === 'mini';
    return { mini, byTheme, matching, sets: practiceSets(matching) };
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
