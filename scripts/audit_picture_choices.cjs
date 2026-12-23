'use strict';
// Run after building the curriculum. IDs, not row numbers, identify exercises
// because the illustration gallery and the lesson drawer have different orders.
const data = require('../data/construction-examples.json');
const app = require('../src/construction-practice.js');

function field(role) {
  if (role === '頻度') return '助述部修飾';
  if (app.isSupportRole(role)) return '助述部';
  if (role === 'question-marker' || role.startsWith('疑問主部＝')) return '疑問主部１';
  return ({ S: '主語', predicate: '述語', P1: '対象１', P2: '対象２',
    place: '場所', time: '時' })[role] ?? role;
}

function menu(q, target) {
  const options = app.choicesFor(data, q, target);
  const labels = options.map(v => app.choiceLabel(q, target, v));
  const correct = options.filter(v => app.choiceMatches(q, { [target]: v }, target));
  if (correct.length !== 1 || new Set(labels).size !== labels.length) {
    throw new Error(q.id + ' ' + target + ' has missing or ambiguous choices');
  }
  return { id: q.id, level: q.level, field: field(app.targetRole(q, target)), labels,
    answer: app.choiceLabel(q, target, correct[0]) };
}

const slots = data.examples.flatMap(q => app.targetsFor(q)
  .filter(target => app.usesTarget(q, target)).map(target => menu(q, target)));
const fixed = slots.filter(s => s.labels.length === 1);
const multiple = slots.filter(s => s.labels.length > 1);
const sameMenu = Object.groupBy(multiple, s => JSON.stringify([s.field, ...s.labels]));
const neverVaries = Object.values(sameMenu)
  .filter(group => group.length >= 2 && group.every(s => s.answer === group[0].answer))
  .sort((a, b) => b.length - a.length);
const known = new Set(multiple.map(s => JSON.stringify([s.field, s.answer])));
const onlyKnownAnswer = multiple.filter(s =>
  s.labels.filter(label => known.has(JSON.stringify([s.field, label]))).length === 1);
const progressive = slots.filter(s => s.field === '述語' && /[てで]いる$/u.test(s.answer));
const progressiveIds = new Set(progressive.map(s => s.id));
const progressiveBe = multiple.filter(s => s.field === '助述部' && progressiveIds.has(s.id) &&
  s.labels.length === 2 && s.labels.includes('（＝）である') && s.labels.includes('（＝）であった'));

function counts(rows) {
  return { slots: rows.length, questions: new Set(rows.map(s => s.id)).size };
}
function summarize(group) {
  const { field, labels, answer } = group[0];
  return { field, labels, answer, count: group.length, ids: group.map(s => s.id) };
}
const often = neverVaries.filter(group => group.length >= 10);
const summary = {
  total: counts(slots), fixed: counts(fixed),
  repeated: { menus: neverVaries.length, ...counts(neverVaries.flat()) },
  repeatedAtLeastTenTimes: { menus: often.length, ...counts(often.flat()) },
  onlyKnownAnswer: counts(onlyKnownAnswer),
  progressiveBe: Object.fromEntries(Object.entries(Object.groupBy(progressiveBe, s => s.level))
    .map(([level, rows]) => [level, { ...counts(rows), answers: [...new Set(rows.map(s => s.answer))] }])),
};
const details = {
  fixed: Object.values(Object.groupBy(fixed, s => JSON.stringify([s.field, s.answer]))).map(summarize),
  repeated: neverVaries.map(summarize), onlyKnownAnswer, progressiveBe,
};
console.log(JSON.stringify(process.argv.includes('--details') ? { summary, ...details } : summary, null, 2));
