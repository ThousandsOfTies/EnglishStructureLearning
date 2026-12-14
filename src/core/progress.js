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
    // Progress uses exercise IDs. Display numbers change as lessons are edited,
    // and identical English can describe different scenes (e.g. singular and plural you).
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

  function courseSettings({ current, level, shuffleSeed, extraLevel2, unfinishedOnly, mode, courseView, sceneTheme }) {
    return { current, level, shuffleSeed, extraLevel2, unfinishedOnly, mode, courseView, sceneTheme };
  }

  function serializeProgress({ state, completed }) {
    return { ...courseSettings(state), mistakes: [...state.mistakes], seenGuides: [...state.seenGuides],
      completed: [...completed], version: 3 };
  }

  function openProgress(data, onStorageError, getStorage = () => localStorage) {
    function read() {
      try { return getStorage().getItem(KEY); }
      catch { onStorageError(); }
    }
    function parse(text) {
      try { return JSON.parse(text); }
      catch { return null; }
    }
    const drillExamples = data.examples.filter(q => q.group === 'tense-pictures');
    function drillSettings(saved) {
      const settings = courseSettings(restore(data, { courseView: 'all', ...saved, version: 3,
        level: drillExamples[0].level, extraLevel2: true }));
      const themed = drillExamples.filter(q => q.theme === settings.sceneTheme);
      if (!themed.length) settings.sceneTheme = 'all';
      const available = themed.length ? themed : drillExamples;
      if (!available.some(q => q.id === settings.current)) settings.current = available[0].id;
      return settings;
    }

    let lastRead = read();
    const initial = parse(lastRead);
    const { state, completed } = restoreSession(data, initial);
    let inDrill = false;
    let normal = courseSettings(state);
    let drill = initial?.version === 3 && initial.drill ? drillSettings(initial.drill) : null;
    // Only freshly graded answers may change another tab's latest result.
    // Keep them pending until storage succeeds, including during a temporary failure.
    const pending = new Set();
    function mergeHistory(saved) {
      for (const id of saved.completed) completed.add(id);
      state.seenGuides = [...new Set([...state.seenGuides, ...saved.seenGuides])];
    }
    function sync({ reconcile = false } = {}) {
      const text = read();
      if (text === undefined) return false;
      if (text === lastRead) return true;
      lastRead = text;
      const raw = parse(text);
      if (!raw) return true;
      const saved = restore(data, raw);
      mergeHistory(saved);
      const mistakes = new Set(saved.mistakes);
      for (const id of pending) {
        if (state.mistakes.includes(id)) mistakes.add(id);
        else mistakes.delete(id);
      }
      state.mistakes = [...mistakes];
      // Keep the open page stable but don't overwrite a different course's resume point.
      if (inDrill) normal = courseSettings(saved);
      else if (raw.version === 3 && raw.drill) drill = drillSettings(raw.drill);
      // Two tabs can both read before either writes. Restore missing check marks
      // on the storage event without replacing the last writer's resume point.
      if (reconcile && !pending.size && raw.version === 3 &&
          (completed.size > saved.completed.length || state.seenGuides.length > saved.seenGuides.length)) {
        return write({ ...raw, completed: [...completed], seenGuides: state.seenGuides });
      }
      return true;
    }
    function rememberCourse() {
      if (inDrill) drill = courseSettings(state);
      else normal = courseSettings(state);
    }
    function showCourse() {
      if (inDrill && !drill) drill = drillSettings();
      Object.assign(state, inDrill ? drill : normal, { group: inDrill ? 'tense-pictures' : 'all', search: '' });
    }
    function switchCourse(isDrill) {
      if (isDrill === inDrill) return;
      sync();
      rememberCourse();
      inDrill = isDrill;
      showCourse();
    }
    function record() {
      rememberCourse();
      const result = serializeProgress({ state: { ...state, ...normal }, completed });
      if (drill) result.drill = { ...drill };
      return result;
    }
    function snapshot() {
      sync();
      return record();
    }
    function write(value = record()) {
      try {
        const text = JSON.stringify(value);
        getStorage().setItem(KEY, text);
        lastRead = text;
        pending.clear();
        return true;
      } catch {
        onStorageError();
        return false;
      }
    }
    function save({ answered } = {}) {
      if (answered) pending.add(answered);
      return sync() && write();
    }
    function applyBackup(record) {
      const available = sync();
      rememberCourse();
      const saved = restore(data, record);
      // A backup provides answers only for exercises not yet attempted here.
      const mistakes = new Set(state.mistakes);
      for (const id of saved.mistakes) {
        if (completed.has(id) || mistakes.has(id)) continue;
        mistakes.add(id);
        pending.add(id);
      }
      state.mistakes = [...mistakes];
      mergeHistory(saved);
      normal = courseSettings(saved);
      if (record.drill) drill = drillSettings(record.drill);
      showCourse();
      return available && write();
    }
    return { state, completed, save, sync, switchCourse, snapshot, applyBackup };
  }

  return { KEY, migrateProgress, restore, restoreSession, serializeProgress, openProgress };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = ConstructionProgress;
