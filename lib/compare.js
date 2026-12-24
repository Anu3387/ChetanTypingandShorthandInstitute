import { words } from './speech.js';
const norm = w => w.normalize('NFC').replace(/[०-९]/g, d => '०१२३४५६७८९'.indexOf(d)).replace(/[^\p{L}\p{M}\p{N}]/gu, '').toLowerCase();
// शब्दांची जुळणी: ok (बरोबर), bad (चुकीचा), miss (राहिलेला), extra (जास्तीचा)
export function compare(answer, typed) {
  const a = words(answer), b = words(typed), A = a.map(norm), B = b.map(norm), W = b.length + 1;
  const d = new Uint32Array((a.length + 1) * W);
  for (let i = 0; i <= a.length; i++) for (let j = 0; j <= b.length; j++)
    d[i * W + j] = !i ? j : !j ? i : Math.min(d[(i - 1) * W + j - 1] + (A[i - 1] !== B[j - 1]), d[(i - 1) * W + j] + 1, d[i * W + j - 1] + 1);
  const ops = [];
  for (let i = a.length, j = b.length; i || j;) {
    const x = d[i * W + j];
    if (i && j && x === d[(i - 1) * W + j - 1] + (A[i - 1] !== B[j - 1])) { i--; j--; ops.push(A[i] === B[j] ? { t: 'ok', w: a[i] } : { t: 'bad', w: a[i], got: b[j] }); }
    else if (i && x === d[(i - 1) * W + j] + 1) ops.push({ t: 'miss', w: a[--i] });
    else ops.push({ t: 'extra', w: b[--j] });
  }
  ops.reverse();
  const n = t => ops.filter(o => o.t === t).length, r = { ops, total: a.length, correct: n('ok'), wrong: n('bad'), missing: n('miss'), extra: n('extra') };
  r.accuracy = r.total ? Math.max(0, Math.round((r.total - r.wrong - r.missing - r.extra) / r.total * 1000) / 10) : 0;
  return r;
}
