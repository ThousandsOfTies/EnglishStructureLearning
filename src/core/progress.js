'use strict';

const ConstructionProgress = (() => {
  // The storage key predates the four-level record format.
  const KEY = 'construction-workshop-original-v1';
  const replacements = new Map([
    ['build-bring-3', 'build-send-1'],
    ['build-bring-3-ongoing', 'build-send-1'],
    ['build-bring-3-past', 'build-send-1'],
    ['level3-who-ing-bring-3-ongoing', 'level3-who-ing-teach-1-ongoing'],
    ['level3-when-did-bring-3-past', 'level3-when-did-thank-1-past'],
  ]);

  function migrateProgress(data, saved) {
    if (saved?.version !== 1) return saved;
    const shift = values => [1, 2, 3].filter(id => values.includes(id)).map(id => id + 1);
    const current = data.examples.find(q => q.id === saved.current);
    const levels = Array.isArray(saved.levels) ? shift(saved.levels)
      : saved.level == null && current ? [current.level] : shift([saved.level ?? 1]);
    if (levels.includes(4) && current?.unit === 'there' && !levels.includes(current.level)) levels.push(current.level);
    return { ...saved, version: 2, levels, level: levels[0],
      seenGuides: shift(Array.isArray(saved.seenGuides) ? saved.seenGuides : []) };
  }

  function restore(data, raw) {
    const migrated = migrateProgress(data, raw);
    const saved = [2, 3].includes(migrated?.version) ? migrated : {};
    const byId = new Map(data.examples.map(q => [q.id, q]));
    const knownIds = values => Array.isArray(values) ? [...new Set(values.filter(id => byId.has(id)))] : [];
    const levelIds = data.levels.map(level => level.id);
    const knownLevels = values => levelIds.filter(id => Array.isArray(values) && values.includes(id));
    const resume = byId.get(saved.current) ?? byId.get(replacements.get(saved.current));
    // In older multi-select saves prefer the level containing the open exercise.
    // A v3 save can be showing an earlier lesson inside a higher-level course.
    const selected = knownLevels(saved.levels);
    const level = saved.version === 3 && levelIds.includes(saved.level) ? saved.level
      : resume && (!selected.length || selected.includes(resume.level)) ? resume.level
      : selected.at(-1) ?? (levelIds.includes(saved.level) ? saved.level : 1);
    const extraLevel2 = typeof saved.extraLevel2 === 'boolean' ? saved.extraLevel2
      : resume?.level === 2 && resume.variant > 1;
    return {
      current: (resume ?? data.examples[0]).id,
      completed: knownIds(saved.completed),
      mistakes: knownIds(saved.mistakes),
      seenGuides: knownLevels(saved.seenGuides),
      level,
      shuffleSeed: Number.isInteger(saved.shuffleSeed) && saved.shuffleSeed > 0 && saved.shuffleSeed <= 0xffffffff
        ? saved.shuffleSeed : 0,
      group: saved.group === 'all' || data.groups.some(g => g.key === saved.group) ? saved.group : 'go',
      search: typeof saved.search === 'string' ? saved.search.slice(0, 200) : '',
      extraLevel2,
      unfinishedOnly: (saved.unfinishedOnly ?? saved.mistakesOnly) === true,
      mode: ['cards', 'listen'].includes(saved.mode) ? saved.mode : 'select',
      courseView: saved.courseView === 'all' ? 'all' : 'mini',
      sceneTheme: data.themes.some(theme => theme.id === saved.sceneTheme) ? saved.sceneTheme : 'all',
    };
  }

  function restoreSession(data, raw) {
    const { completed, ...state } = restore(data, raw);
    state.group = 'all';
    state.search = '';
    return { state, completed: new Set(completed) };
  }

  function serializeProgress({ state, completed }) {
    const { group, search, ...preferences } = state;
    return { ...preferences, completed: [...completed], version: 3 };
  }

  function openProgress(data, onStorageError, getStorage = () => localStorage) {
    let raw = null;
    try { raw = JSON.parse(getStorage().getItem(KEY)); }
    catch (error) { if (error.name !== 'SyntaxError') onStorageError(); }
    const progress = restoreSession(data, raw);
    function save() {
      try { getStorage().setItem(KEY, JSON.stringify(serializeProgress(progress))); }
      catch { onStorageError(); }
    }
    return { ...progress, save };
  }

  return { migrateProgress, restore, restoreSession, serializeProgress, openProgress };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = ConstructionProgress;
