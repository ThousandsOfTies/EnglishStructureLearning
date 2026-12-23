'use strict';

// Shared by the guide and result only. Keep cues out of grading and speech.
function silentHint(q, parts, role, text) {
  if (role === 'question-marker' && text === 'かどうか') return 'whether';
  if (role !== 'support' || q.question || !['する', 'した'].includes(text)) return '';
  const subject = parts.find(part => part.role === 'S')?.en;
  return text === 'した' ? 'did' : /^(he|she|it)$/i.test(subject) ? 'does'
    : /^(I|you|we|they)$/i.test(subject) ? 'do' : '';
}

function renderSilentHint(q, parts, role, text) {
  const hint = silentHint(q, parts, role, text);
  return hint ? `<span class="support-hint" aria-hidden="true" title="文のしくみを示す目印です。声には出しません。">（${hint}）</span>` : '';
}

function createPartLayout(Construction, examplesById) {
  const labels = { S: '主語', support: '助述部', predicate: '述語', P1: '対象１', P2: '対象２', place: '場所', time: '時',
    'question-marker': '疑問主部１', 疑問主部２: '疑問主部２', there: '主部（仮）' };
  function roleLabel(role) {
    const [prefix, target] = role.split('＝');
    const head = prefix === '疑問主部' ? '疑問主部１' : prefix;
    return target ? `${head}（${labels[target] || target}）` : labels[role] || role;
  }
  function labelParts(parts, q) {
    const frame = q.frame ?? examplesById.get(q.derivedFrom)?.frame;
    const support = parts.filter(part => part.role !== '頻度' && Construction.isSupportRole(part.role));
    const numberedSupport = support.length > 1 || parts.some(part => part.role === '頻度');
    return parts.map(part => {
      if (part.role === 'S' && q.group === 'pronouns-object') {
        return { ...part, label: q.slots.S.en === 'The girl in yellow' ? '見る人（服の色）' : '見る人' };
      }
      if (frame === 'object-description' && q.group === 'make') {
        if (part.role === 'P1') return { ...part, label: '気持ちが変わる人' };
        if (part.role === 'P2') return { ...part, label: 'その人の気持ち' };
      }
      if (part.role === 'P2' && frame === 'object-method') return { ...part, label: 'どんな方法で' };
      if (part.role === 'P2' && (part.en?.startsWith('with ') || part.en === 'by myself')) {
        return { ...part, label: 'だれと・ひとりで' };
      }
      if (part.role === 'P2' && part.en === 'together') return { ...part, label: 'どのように' };
      if (part.role === 'P2' && frame === 'object-purpose' && part.en) return { ...part, label: '何のために' };
      if (part.role === '頻度') return { ...part, role: 'support', label: '助述部修飾', modifier: true };
      const index = support.indexOf(part);
      if (index < 0) return { ...part, label: roleLabel(part.role) };
      const number = numberedSupport ? (index + 1).toLocaleString('ja-JP-u-nu-fullwide') : '';
      return { ...part, role: 'support', label: labels.support + number };
    });
  }
  function renderPartGroups(parts, renderPart) {
    const groups = [];
    for (const part of parts) {
      const previous = groups.at(-1);
      if (part.role === '疑問主部２' && previous?.[0].role.startsWith('疑問主部＝')) previous.push(part);
      else if (part.role === 'support' && previous?.[0].role === 'support') previous.push(part);
      else groups.push([part]);
    }
    return groups.map(group => {
      if (group.length === 1) return renderPart(group[0]);
      if (group[1].role === '疑問主部２') {
        return `<div class="question-group" role="group" aria-label="疑問主部">${group.map(renderPart).join('')}</div>`;
      }
      const columns = Math.max(1, group.filter(part => !part.modifier).length);
      const cells = group.map(part => part.modifier
        ? `<div class="support-modifier">${renderPart(part)}</div>`
        : renderPart(part)).join('');
      return `<div class="support-group" style="--support-columns:${columns}" role="group" aria-label="${labels.support}">${cells}</div>`;
    }).join('');
  }
  const seatTitle = '助述部１が主語の前へ出たあとの、元の席';
  // The seat joins the support group after it, so いつも hangs below the seat.
  function practiceParts(parts, q) {
    const labeled = labelParts(parts, q);
    const subject = Construction.seatAfter(parts.map(part => part.role));
    if (subject >= 0) labeled.splice(subject + 1, 0, { seat: true, role: 'support', label: '空席' });
    return labeled;
  }
  return { labelParts, practiceParts, renderPartGroups, seatTitle };
}
if (typeof module !== 'undefined' && module.exports) module.exports = { createPartLayout };
