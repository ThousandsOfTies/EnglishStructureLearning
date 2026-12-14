'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { app, data, get } = require('./fixtures.cjs');

test('removed negative questions are absent and their saved progress is safely ignored', () => {
  const removed = ['level3-11', 'level3-12', 'level3-13', 'level3-14'];
  assert.ok(removed.every(id => !get(id)));
  const restored = app.restore(data, { version: 1, current: removed[0], level: 3, completed: [...removed, 'level3-06'] });
  assert.ok(get(restored.current));
  assert.deepEqual(restored.completed, ['level3-06']);
});

test('retiring the eight personal introductions and their Who questions preserves other progress', () => {
  const removed = Array.from({ length: 8 }, (_, i) => ['pair-identity-' + i, 'ask-identity-' + i]).flat();
  assert.ok(removed.every(id => !get(id)));
  const saved = app.restore(data, {
    version: 3, level: 4, current: 'ask-identity-6',
    completed: ['intro-have', ...removed, 'ask-date-0'],
    mistakes: ['intro-your-bag', 'pair-identity-7'],
  });
  assert.ok(get(saved.current));
  assert.equal(saved.level, 4);
  assert.deepEqual(saved.completed, ['intro-have', 'ask-date-0']);
  assert.deepEqual(saved.mistakes, ['intro-your-bag']);
});

test('progress follows IDs through renumbering and distinguishes exercises with the same sentence', () => {
  const one = get('pronoun-subject-2'), several = get('pronoun-subject-8');
  assert.equal(one.en, several.en);
  assert.notEqual(one.ja, several.ja);
  const removed = ['intro-mine', 'pair-choice-book', 'pronoun-independent-3', 'ask-choice-book'];
  assert.ok(removed.every(id => !get(id)));
  const before = {
    version: 3, current: 'pair-simple-20', level: 1,
    completed: [one.id, ...removed, 'intro-your-bag'],
    mistakes: ['pair-simple-37', ...removed, several.id],
  };
  const reordered = { ...data, examples: [...data.examples].reverse() };
  const saved = app.restore(reordered, before);
  assert.equal(saved.current, 'pair-simple-20');
  assert.deepEqual(saved.completed, [one.id, 'intro-your-bag']);
  assert.deepEqual(saved.mistakes, ['pair-simple-37', several.id]);
  const retired = app.restore(data, { ...before, current: 'pair-choice-book' });
  assert.ok(get(retired.current));
  assert.deepEqual(retired.completed, saved.completed);
  assert.deepEqual(retired.mistakes, saved.mistakes);
});

test('navigation includes all examples from the selected level', () => {
  const filters = { level: 1, group: 'all', search: '' };
  assert.equal(app.visibleExamples(data, filters).length, data.counts.level1);
  assert.equal(app.visibleExamples(data, { ...filters, level: 2 }).length, data.counts.level2);
  assert.equal(app.visibleExamples(data, { ...filters, level: 3 }).length, data.counts.level3);
  assert.equal(app.visibleExamples(data, { ...filters, level: 2, group: 'go' }).length, 12);
  assert.equal(app.visibleExamples(data, { ...filters, search: 'not-a-real-sentence' }).length, 0);
});

test('selected levels are combined even with a legacy pronoun filter', () => {
  const filters = { levels: [1, 3], group: 'all', scope: 'pronouns', search: '' };
  const mixed = app.visibleExamples(data, filters);
  assert.equal(mixed.filter(q => q.level === 1).length, data.counts.level1);
  assert.equal(mixed.filter(q => q.level === 3).length, data.counts.level3);
  assert.deepEqual(app.visibleExamples(data, { ...filters, levels: [] }), []);
});

test('progress uses stable IDs and ignores legacy, stale, and duplicate completions', () => {
  assert.deepEqual(app.restore(data, { version: 1, answers: [], pictureDone: [true] }).completed, []);
  const restored = app.restore(data, { version: 1, current: 'level3-06', level: 3, group: 'invalid', scope: 'extension', completed: ['level3-06', 'deleted', 'level3-06'] });
  assert.deepEqual(restored.completed, ['level3-06']);
  assert.equal(restored.current, 'level3-06');
  assert.equal(restored.group, 'go');
  assert.ok(!Object.hasOwn(restored, 'scope'));
  assert.equal(app.restore(data, { version: 999 }).completed.length, 0);
});

test('level guides are remembered per level and old saves can start them', () => {
  assert.deepEqual(app.restore(data, { version: 1, completed: ['build-go-1'] }).seenGuides, []);
  assert.deepEqual(app.restore(data, { version: 1, seenGuides: [3, 1, 3, 9, '2'] }).seenGuides, [2, 4]);
});

test('next-scene navigation starts from the current tense variant', () => {
  const visible = app.visibleExamples(data, { level: 2, group: 'go', search: '' });
  const index = app.navigationIndex(visible, get('build-go-1-past'));
  assert.equal(visible[index].id, 'build-go-1-past');
  assert.equal(visible[index + 1].id, 'build-go-1-experience');
  assert.equal(visible[index + 2].id, 'build-go-2');
  const saved = app.restore(data, { version: 2, levels: [2], current: 'build-go-1-past', completed: ['build-go-1-past'] });
  assert.equal(saved.current, 'build-go-1-past');
  assert.deepEqual(saved.completed, ['build-go-1-past']);
  assert.equal(app.navigationIndex([], get('build-go-1')), -1);
});

test('mini sets partition the selected levels and scene themes into short ordered practices', () => {
  const filters = { levels: [1, 2, 3, 4], group: 'all', search: '' };
  assert.equal(new Set(data.themes.map(theme => theme.id)).size, data.themes.length);
  assert.ok(data.themes.every(theme => !/代名詞|時制|倒置|助動詞/.test(theme.label)));
  for (const options of [filters, { ...filters, levels: [1] }, { ...filters, levels: [2] }]) {
    const visible = app.visibleExamples(data, options);
    const themes = data.themes.map(theme => app.sceneExamples(visible, theme.id));
    assert.deepEqual(themes.flat().map(q => q.id).sort(), visible.map(q => q.id).sort());
    for (const lessons of [...themes, app.sceneExamples(visible, 'all')]) {
      const sets = app.practiceSets(lessons);
      assert.deepEqual(sets.flat(), lessons);
      assert.ok(sets.every(set => set.length >= Math.min(5, lessons.length) && set.length <= 10));
      for (let i = 1; i < sets.length; i++) {
        const before = sets[i - 1].at(-1), after = sets[i][0];
        assert.ok(!(before.meaning === 'past' && after.meaning === 'experience' &&
          before.contrastFamily === after.contrastFamily), before.id);
      }
    }
  }
  const foodAtLevel3 = app.sceneExamples(app.visibleExamples(data, { ...filters, levels: [4] }), 'theme-eat');
  assert.ok(['level3-01', 'level3-30'].every(id => foodAtLevel3.some(q => q.id === id)));
  assert.ok(foodAtLevel3.every(q => q.level === 4 && q.theme === 'theme-eat'));
  const paperHat = [get('build-make-1'), get('level2-12'), get('level3-17')];
  assert.deepEqual(app.sceneExamples(paperHat, 'theme-like'), paperHat);
  assert.equal(get('pronoun-reflexive-1').theme, get('tense-paint').theme);
});

test('the position bar and lesson list follow the same filters across set boundaries', () => {
  const filters = { level: 4, group: 'all', search: '', sceneTheme: 'theme-eat', courseView: 'mini' };
  const mini = app.practiceCourse(data, filters);
  const current = mini.sets[1][0];
  const visible = mini.byTheme.get('all');
  assert.deepEqual(mini.matching.filter(q => q.level === 4).map(q => q.id).sort(),
    data.examples.filter(q => q.level === 4 && q.theme === filters.sceneTheme).map(q => q.id).sort());
  assert.ok(mini.matching.some(q => q.level < 4));
  assert.deepEqual(app.coursePosition(mini, current), { lessons: mini.sets[1], setIndex: 1, index: 0 });

  const all = app.practiceCourse(data, { ...filters, courseView: 'all' });
  const themed = mini.matching;
  assert.deepEqual(app.coursePosition(all, current), { lessons: themed, setIndex: 1, index: themed.indexOf(current) });
  const unthemed = app.practiceCourse(data, { ...filters, sceneTheme: 'all', courseView: 'all' });
  assert.deepEqual(app.coursePosition(unthemed, current), { lessons: visible, setIndex: unthemed.sets.findIndex(set => set.includes(current)), index: visible.indexOf(current) });
  const empty = app.practiceCourse(data, { ...filters, search: 'no-such-example' });
  assert.deepEqual(app.coursePosition(empty, current), { lessons: [], setIndex: 0, index: -1 });
});

test('the unfinished list follows first completion without changing the set or current position', () => {
  const filters = { level: 4, sceneTheme: 'all', courseView: 'mini', group: 'all', search: '' };
  const normal = app.practiceCourse(data, filters);
  const current = normal.sets[1][0];
  const position = app.coursePosition(normal, current);
  const set = normal.sets[1];
  const completed = new Set([normal.sets[0][0].id]);
  assert.deepEqual(app.listedLessons(position.lessons, true, completed), set);
  completed.add(current.id);
  assert.deepEqual(app.listedLessons(position.lessons, true, completed), set.slice(1));
  assert.deepEqual(app.listedLessons(position.lessons, false, completed), set);
  assert.deepEqual(app.listedLessons(position.lessons, true, new Set(set.map(q => q.id))), []);
  assert.deepEqual(app.coursePosition(normal, current), { lessons: set, setIndex: 1, index: 0 });
});

test('three-level saves retain completed exercises, filters and the moved current lesson', () => {
  const old = { version: 1, levels: [3], seenGuides: [2], current: 'level3-79',
    completed: ['level3-18', 'level3-79'], mode: 'cards' };
  const migrated = app.migrateProgress(data, old);
  assert.deepEqual(migrated.levels, [4, 2]);
  assert.deepEqual(migrated.seenGuides, [3]);
  assert.deepEqual(app.restore(data, migrated).completed, old.completed);
  assert.equal(app.restore(data, migrated).current, old.current);
  assert.deepEqual(app.migrateProgress(data, migrated), migrated);
  assert.deepEqual(app.migrateProgress(data, { version: 1, levels: [] }).levels, []);
});

test('expanding the foundation resumes the saved exercise by ID and leaves new lessons uncompleted', () => {
  const saved = { version: 2, level: 1, levels: [1], group: 'all', mode: 'select',
    current: 'intro-flower', completed: ['intro-student', 'intro-wake', 'level3-18'] };
  const state = app.restore(data, saved);
  assert.equal(state.current, saved.current);
  assert.deepEqual(state.completed, saved.completed);
  const visible = app.visibleExamples(data, state);
  const soccer = visible.findIndex(q => q.id === 'intro-soccer');
  assert.ok(soccer >= 0 && soccer < visible.findIndex(q => q.id === state.current));
  assert.ok(!state.completed.includes('intro-soccer'));
});

test('the unfinished list respects the standard and extended Level 2 selections', () => {
  const filters = {level:2, group:'all', search:'', sceneTheme:'all', courseView:'all', extraLevel2:false};
  const course = options => app.practiceCourse(data, {...filters, ...options}).matching;
  assert.equal(course({}).filter(q => q.level === 2).length, 431);
  assert.equal(course({extraLevel2:true}).filter(q => q.level === 2).length, 1243);
  const extra = course({extraLevel2:true}).find(q=>q.variant===2);
  const completed = new Set(course({}).map(q => q.id));
  assert.deepEqual(app.listedLessons(course({}), true, completed), []);
  assert.ok(app.listedLessons(course({extraLevel2:true}), true, completed).includes(extra));
});

test('saved reply sessions reopen the same question in picture mode with their progress', () => {
  const current = 'level3-q-can-ride-2';
  const saved = { version: 2, current, mode: 'reply', completed: [current], seenGuides: [4] };
  const restored = app.restore(data, saved);
  assert.equal(restored.mode, 'select');
  assert.equal(restored.current, current);
  assert.deepEqual(restored.completed, [current]);
  assert.deepEqual(restored.seenGuides, [4]);
  for (const mode of ['cards', 'select', 'listen']) {
    assert.equal(app.restore(data, { ...saved, mode }).mode, mode);
  }
});

test('the next exercise respects unfinished practice and mini-set boundaries', () => {
  const sets = [['a', 'b'], ['c', 'd']].map(set => set.map(id => ({ id })));
  const course = { mini: true, sets };
  const position = { lessons: sets[0], setIndex: 0, index: 1 };
  const completed = new Set(['b', 'c']);
  assert.deepEqual(app.nextAfterAnswer(course, position, completed, false), { id: 'a', label: 'セットの残りの問題へ →' });
  assert.deepEqual(app.nextAfterAnswer(course, position, completed, true), { id: 'a', label: '次の未クリア問題へ →' });
  completed.add('a');
  assert.deepEqual(app.nextAfterAnswer(course, position, completed, false), { id: 'd', label: '次のセットへ →' });
  assert.deepEqual(app.nextAfterAnswer(course, position, completed, true), { label: 'この範囲はクリア' });
});

test('each theme has every selected lesson exactly once, with its direct base in the same set', () => {
  const ids = items => items.map(q => q.id).sort();
  for (const options of [{ level: 1 }, { level: 2 }, { level: 2, extraLevel2: true }, { level: 3 }, { level: 4 }]) {
    const { level } = options;
    const targets = data.examples.filter(q => q.level === level &&
      (level !== 2 || options.extraLevel2 || (q.variant ?? 1) === 1));
    if (level === 2) assert.equal(targets.length, options.extraLevel2 ? 1243 : 431);
    const all = app.practiceCourse(data, options);
    for (const [sceneTheme, items] of all.byTheme) {
      const filters = { ...options, sceneTheme, courseView: 'mini' };
      const course = app.practiceCourse(data, filters);
      const expected = targets.filter(q => sceneTheme === 'all' || q.theme === sceneTheme);
      assert.deepEqual(ids(items.filter(q => q.level === level)), ids(expected));
      assert.ok(items.every(q => q.level <= level));
      assert.equal(new Set(ids(items)).size, items.length);
      assert.deepEqual(course.sets.flat(), items);
      const setOf = new Map(course.sets.flatMap((set, i) => set.map(q => [q.id, i])));
      for (const q of expected) {
        const base = level === 2 ? q.contrastFamily : q.practiceBaseId;
        if (base) assert.equal(setOf.get(base), setOf.get(q.id), q.id);
      }
      const random = app.practiceCourse(data, { ...filters, shuffleSeed: 781 });
      assert.deepEqual(ids(random.matching), ids(items));
      assert.deepEqual(random.sets.flat(), random.matching);
    }
  }
});

test('questions alternate by scene and an eleven-item comparison remains intact', () => {
  const course = app.practiceCourse(data, { level: 4, courseView: 'mini' });
  const questions = course.matching.filter(q => q.level === 4);
  assert.equal(new Set(questions.slice(0, 12).map(q => q.unit)).size, 9);
  // A neighbouring scene can share the set, but all eleven library items must stay together in order.
  const set = course.sets.find(items => items.some(q => q.en === 'Must we be quiet in the library?'));
  const start = set.findIndex(q => q.id === 'intro-quiet-we');
  const library = set.slice(start, start + 11);
  assert.deepEqual(library.slice(2), data.examples.filter(q => q.practiceBaseId === 'build-be-adjective-3'));
  assert.deepEqual(library.map(q => q.level), [1, 2, 3, 3, 3, 4, 4, 4, 4, 4, 4]);
  assert.equal(library[0].en, 'We are quiet.');
  assert.equal(library[1].en, 'We are quiet in the library.');
  const third = app.practiceCourse(data, { level: 3 });
  assert.deepEqual(third.matching.filter(q => library.includes(q)), library.slice(0, 5));
  const drill = app.practiceCourse(data, { level: 2, group: 'tense-pictures' });
  assert.equal(drill.matching.length, 40);
  assert.ok(drill.matching.every(q => q.group === 'tense-pictures'));
});
