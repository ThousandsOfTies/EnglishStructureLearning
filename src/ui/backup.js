'use strict';

// Only the app's own export format can change the resume point. The storage
// layer filters obsolete IDs when merging a file from a previous curriculum.
function exportBackup(record) {
  return JSON.stringify({ format: 'construction-workshop-progress', progress: record }, null, 2);
}

function readBackup(text, data) {
  const file = JSON.parse(text);
  const record = file?.progress;
  const settings = item => item && typeof item.current === 'string' && item.current.length > 0 &&
    data.levels.some(level => level.id === item.level) &&
    ['cards', 'listen', 'select'].includes(item.mode) && ['mini', 'all'].includes(item.courseView) &&
    Number.isInteger(item.shuffleSeed) && item.shuffleSeed >= 0 && item.shuffleSeed <= 0xffffffff &&
    typeof item.extraLevel2 === 'boolean' && typeof item.unfinishedOnly === 'boolean' &&
    (item.sceneTheme === 'all' || data.themes.some(theme => theme.id === item.sceneTheme));
  const ids = values => Array.isArray(values) && values.every(value => typeof value === 'string');
  if (file?.format !== 'construction-workshop-progress' || record?.version !== 3 ||
      !settings(record) || (record.drill !== undefined && (!settings(record.drill) || record.drill.level !== 2)) ||
      !ids(record.completed) || !ids(record.mistakes) || !Array.isArray(record.seenGuides) ||
      !record.seenGuides.every(Number.isInteger)) throw new Error('Invalid progress file');
  return record;
}

function enableProgressBackup({ $, progress, data, onImport }) {
  const dialog = $('backupDialog'), input = $('backupFile'), status = $('backupStatus');
  const confirm = $('importProgress');
  let pending = null;
  function reset() {
    pending = null;
    input.value = '';
    confirm.hidden = true;
    status.textContent = '';
  }
  $('openBackup').addEventListener('click', () => {
    reset();
    dialog.showModal();
  });
  $('exportProgress').addEventListener('click', () => {
    reset();
    const file = new Blob([exportBackup(progress.snapshot())], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = 'ことばのならべかた-' + new Date().toLocaleDateString('sv-SE') + '.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  });
  $('chooseBackup').addEventListener('click', () => {
    reset();
    input.click();
  });
  input.addEventListener('change', async () => {
    const file = input.files[0];
    if (!file) return;
    try {
      if (file.size > 1024 * 1024) throw new Error('File too large');
      const record = readBackup(await file.text(), data);
      if (file !== input.files[0]) return;
      const known = new Set(data.examples.map(q => q.id));
      const count = new Set(record.completed.filter(id => known.has(id))).size;
      status.textContent = file.name + '（クリア ' + count + ' 問）を読み込みますか？';
      pending = record;
      confirm.hidden = false;
      confirm.focus();
    } catch {
      if (file !== input.files[0]) return;
      status.textContent = '読み込めませんでした。この教材で書き出した JSON ファイルを選んでください。';
    }
  });
  confirm.addEventListener('click', () => {
    if (!pending) return;
    const saved = progress.applyBackup(pending);
    reset();
    onImport();
    status.textContent = '読み込みました。クリアは合計 ' + progress.completed.size + ' 問です。' +
      (saved ? '' : ' この端末には保存できないため、開いている間だけ利用できます。');
    dialog.querySelector('form button').focus();
  });
}
if (typeof module !== 'undefined' && module.exports) module.exports = { exportBackup, readBackup };
