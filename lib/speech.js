// वेगाचे गणित: प्रत्येक वाक्यांश ठरलेल्या क्षणी सुरू होतो, म्हणून एकूण वेळ = शब्द × ६० ÷ वेग.
export const words = t => (t || '').normalize('NFC').split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w));
export const seconds = (t, wpm) => words(t).length * 60 / wpm;

export function plan(text, wpm, max = 5) {
  const out = []; let done = 0;
  for (const s of (text || '').normalize('NFC').trim().split(/(?<=[.?!।])\s+/)) {
    const w = words(s);
    for (let i = 0; i < w.length;) {
      let n = Math.min(max, w.length - i);
      const c = w.slice(i, i + n).findIndex(x => /[,;:]$/.test(x));
      if (c > 0) n = c + 1;
      else if (w.length - i - n === 1) n = n > 3 ? n - 1 : n + 1; // एकटा शब्द मागे राहू नये
      out.push({ text: w.slice(i, i + n).join(' '), n, start: done * 60 / wpm, dur: n * 60 / wpm, last: i + n >= w.length });
      i += n; done += n;
    }
  }
  return out;
}

const trim = p => { // सुरुवातीची व शेवटची शांतता काढणे
  let a = 0, b = p.length; const q = 250;
  while (a < b && Math.abs(p[a]) < q) a++; while (b > a && Math.abs(p[b - 1]) < q) b--;
  return p.subarray(Math.max(0, a - 160), Math.min(p.length, b + 480));
};

// synth(text, rate) => Int16Array. परत मिळणारी WAV नेमक्या वेगाची असते.
export async function buildWav(text, wpm, synth, sr = 16000, onStep = () => {}) {
  const ps = plan(text, wpm), all = new Int16Array(Math.round(seconds(text, wpm) * sr));
  const base = wpm < 60 ? 0.85 : 1;
  for (const [i, p] of ps.entries()) {
    const slot = Math.floor(p.dur * sr * (p.last ? 0.92 : 0.98));
    let rate = base, pcm = trim(await synth(p.text, rate));
    for (let k = 0; pcm.length > slot && k < 3; k++) {
      rate = Math.min(2, rate * pcm.length / slot * 1.04);
      pcm = trim(await synth(p.text, rate));
    }
    if (pcm.length > p.dur * sr) throw new Error(`"${p.text}" हा भाग ${wpm} वेगात बसत नाही. वेग कमी करा.`);
    all.set(pcm.subarray(0, all.length - Math.round(p.start * sr)), Math.round(p.start * sr));
    onStep(i + 1, ps.length);
  }
  return wav(all, sr);
}
export function wav(pcm, sr) {
  const b = new ArrayBuffer(44 + pcm.length * 2), v = new DataView(b), s = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  s(0, 'RIFF'); v.setUint32(4, 36 + pcm.length * 2, true); s(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, sr, true); v.setUint32(28, sr * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); s(36, 'data'); v.setUint32(40, pcm.length * 2, true);
  new Int16Array(b, 44).set(pcm); return b;
}
