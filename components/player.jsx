'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { asset, useT, clock } from './core.jsx';
import { plan, seconds } from '../lib/speech.js';

const voices = () => (typeof speechSynthesis === 'undefined' ? [] : speechSynthesis.getVoices());
// क्रम: १) याच वेगाची ध्वनिफीत २) जवळच्या वेगाची ध्वनिफीत (स्वर न बदलता) ३) उपकरणातील मराठी आवाज
export default function Player({ passage, wpm, audio, exam, onStart, onDone }) {
  const t = useT(), total = seconds(passage.body, wpm), steps = useMemo(() => plan(passage.body, wpm), [passage.body, wpm]);
  const [phase, setPhase] = useState('idle'), [count, setCount] = useState(3), [at, setAt] = useState(0), [vol, setVol] = useState(1), [voice, setVoice] = useState(null), [err, setErr] = useState('');
  const el = useRef(null), r = useRef({ base: 0, t0: 0, i: 0, timer: 0 }), v = useRef(1), done = useRef(onDone); done.current = onDone;
  const mine = audio.filter(a => a.passage_id === passage.id), exact = mine.find(a => a.wpm === wpm);
  const near = !exact && mine.map(a => ({ a, k: wpm / a.wpm })).filter(x => x.k >= .7 && x.k <= 1.5).sort((x, y) => Math.abs(Math.log(x.k)) - Math.abs(Math.log(y.k)))[0]?.a, file = exact || near;
  useEffect(() => { const f = () => { const l = voices(); setVoice(l.find(x => /^mr/i.test(x.lang)) || l.find(x => /^hi/i.test(x.lang)) || null); }; f(); globalThis.speechSynthesis?.addEventListener?.('voiceschanged', f); return () => globalThis.speechSynthesis?.removeEventListener?.('voiceschanged', f); }, []);
  const halt = () => { clearInterval(r.current.timer); el.current?.pause(); globalThis.speechSynthesis?.cancel(); };
  useEffect(() => { halt(); setPhase('idle'); setAt(0); return halt; }, [passage.id, wpm, file?.url]); // eslint-disable-line
  const finish = () => { halt(); setAt(total); setPhase('done'); done.current?.(); };
  const go = async from => {
    const s = r.current; clearInterval(s.timer); setPhase('play');
    if (file) {
      const a = el.current;
      a.preservesPitch = true; a.webkitPreservesPitch = true; a.volume = v.current;
      try { if (!Number.isFinite(a.duration)) await new Promise((ok, no) => { a.onloadedmetadata = ok; a.onerror = no; a.load(); }); const k = a.duration / total; a.playbackRate = Math.abs(k - 1) < .02 ? 1 : Math.min(2, Math.max(.5, k)); if (from === 0) a.currentTime = 0; await a.play(); }
      catch { setErr(t('ध्वनिफीत वाजवता आली नाही. पुन्हा प्रयत्न करा.', 'The recording could not be played. Try again.')); setPhase('idle'); return; }
      s.timer = setInterval(() => setAt(Math.min(total, a.currentTime / a.playbackRate)), 200); return;
    }
    s.i = Math.max(0, steps.findIndex(p => p.start + p.dur > from)); s.base = steps[s.i]?.start || 0; s.t0 = performance.now();
    const tick = () => {
      const e = s.base + (performance.now() - s.t0) / 1000; setAt(Math.min(total, e));
      while (s.i < steps.length && e >= steps[s.i].start) { const p = steps[s.i++]; if (voice) { const u = new SpeechSynthesisUtterance(p.text); u.voice = voice; u.lang = voice.lang; u.volume = v.current; u.rate = Math.min(1.6, Math.max(.7, wpm / 105)); speechSynthesis.speak(u); } }
      if (e >= total && !(voice && speechSynthesis.speaking)) finish();
    };
    tick(); s.timer = setInterval(tick, 100);
  };
  const start = () => {
    halt(); setErr(''); setAt(0); onStart?.();
    if (file && el.current) { const a = el.current; a.muted = true; a.play().then(() => { a.pause(); a.currentTime = 0; }).catch(() => {}).finally(() => { a.muted = false; }); }
    else if (voice) speechSynthesis.speak(new SpeechSynthesisUtterance(' ')); // मोबाईलवर आवाज सुरू करण्याची परवानगी
    let n = 3; setCount(n); setPhase('count');
    r.current.timer = setInterval(() => { if (--n) setCount(n); else { clearInterval(r.current.timer); go(0); } }, 1000);
  };
  const pause = () => { halt(); setPhase('pause'); };
  const src = exact ? t('या वेगाची स्वतंत्र ध्वनिफीत', 'Recording made for this speed') : near ? t(`${near.wpm} वेगाची ध्वनिफीत या वेगाला जुळवली आहे`, `Recording at ${near.wpm} WPM, time-adjusted`) : voice ? (/^mr/i.test(voice.lang) ? t('उपकरणातील मराठी आवाज (वेग अंदाजे)', 'Device Marathi voice (approximate speed)') : t('मराठी आवाज नाही, उपकरणातील हिंदी आवाज वापरला जाईल', 'No Marathi voice here; the Hindi device voice is used')) : t('या उपकरणावर मराठी आवाज नाही. खालील मजकूर योग्य वेगाने पुढे सरकेल. संगणकावर Edge किंवा Android वर Chrome वापरून पाहा.', 'No Marathi voice on this device. The text below advances at the right speed. Try Edge on a computer or Chrome on Android.');
  const cur = steps.findLast?.(p => p.start <= at);
  return <div className="bg-navy text-white rounded-xl p-5 sm:p-7">
    {file && <audio ref={el} src={asset(file.url)} preload="auto" onEnded={finish} />}
    <div className="flex flex-wrap items-end justify-between gap-3"><div className="text-[44px] leading-none font-bold tabular-nums" aria-live="polite">{phase === 'count' ? count : clock(at)}<span className="text-[18px] font-normal"> / {clock(total)}</span></div><b className="text-saffron text-[20px]">{wpm} {t('शब्द प्रति मिनिट', 'WPM')}</b></div>
    <div className="h-2.5 rounded bg-white/25 my-4 overflow-hidden"><div className="h-full bg-saffron" style={{ width: `${total ? at / total * 100 : 0}%` }} /></div>
    {phase === 'count' && <p>{t('तयार राहा. डिक्टेशन सुरू होत आहे.', 'Get ready. Dictation is about to start.')}</p>}
    {phase === 'done' && <p className="font-semibold">{t('डिक्टेशन पूर्ण झाले.', 'Dictation complete.')}</p>}
    {!file && !voice && phase === 'play' && <p className="text-[22px]">{cur?.text}</p>}
    <div className="flex flex-wrap gap-2 mt-3 items-center">
      {(phase === 'idle' || (exam && phase === 'count')) && <button className="btn main" disabled={phase === 'count'} onClick={start}>{t('सुरू करा', 'Start')}</button>}
      {!exam && phase === 'play' && <button className="btn" onClick={pause}>{t('थांबवा', 'Pause')}</button>}
      {!exam && phase === 'pause' && <button className="btn main" onClick={() => go(at)}>{t('पुढे सुरू करा', 'Resume')}</button>}
      {!exam && phase !== 'idle' && <button className="btn" onClick={start}>{t('पुन्हा ऐका', 'Replay')}</button>}
      <label className="flex items-center gap-2 sm:ml-auto">{t('आवाज', 'Volume')}<input type="range" min="0" max="1" step="0.05" value={vol} className="h-11 w-32 accent-[#f58a1f]" onChange={e => { const x = +e.target.value; setVol(x); v.current = x; if (el.current) el.current.volume = x; }} /></label></div>
    {err && <p role="alert" className="mt-2 font-semibold text-[#ffd2b0]">{err}</p>}
    <p className="text-[15px] mt-3 text-white/85">{src}</p></div>;
}
