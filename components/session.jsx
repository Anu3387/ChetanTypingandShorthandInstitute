'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useApp } from './core.jsx';
import Player from './player.jsx';
import { compare } from '../lib/compare.js';
import { db } from '../lib/data.js';

export function Result({ r }) {
  const { t } = useApp(), C = { ok: 'text-[#0b6b3a]', bad: 'bg-[#fde3e0] text-[#a01c12]', miss: 'bg-[#fff0c9] text-[#6d4a00]', extra: 'bg-[#e6e8f5] text-[#3b3f8f] line-through' };
  const N = [[t('बरोबर', 'Correct'), r.correct], [t('चुकीचे', 'Incorrect'), r.wrong], [t('राहिलेले', 'Missing'), r.missing], [t('जास्तीचे', 'Extra'), r.extra]];
  return <div><div className="flex flex-wrap gap-x-9 gap-y-3 items-end"><div><b className="text-[52px] leading-none text-navy">{r.accuracy}%</b><div>{t('अचूकता', 'Accuracy')}</div></div>{N.map(([l, n]) => <div key={l}><b className="text-[26px] leading-none">{n}</b><div>{l}</div></div>)}</div>
    <p className="text-[21px] leading-[2.1] mt-5">{r.ops.map((o, i) => <span key={i}><span className={`rounded px-1 ${C[o.t]}`}>{o.t === 'bad' ? <><s>{o.got}</s> → {o.w}</> : o.t === 'miss' ? `[${o.w}]` : o.w}</span> </span>)}</p>
    <p className="text-[15px] mt-3"><b className="text-[#0b6b3a]">{t('हिरवा: बरोबर', 'Green: correct')}</b> · <b className="text-[#a01c12]">{t('लाल: चुकीचा → योग्य शब्द', 'Red: wrong → correct word')}</b> · <b className="text-[#6d4a00]">{t('[चौकटी कंस]: राहिलेला', '[Brackets]: missing')}</b> · <b className="text-[#3b3f8f]">{t('खोडलेला: जास्तीचा', 'Struck: extra')}</b><br />{t('अचूकता = (एकूण शब्द − चुकीचे − राहिलेले − जास्तीचे) ÷ एकूण शब्द. विरामचिन्हे मोजली जात नाहीत.', 'Accuracy = (total − incorrect − missing − extra) ÷ total. Punctuation is ignored.')}</p></div>;
}
export default function Session({ passage, wpm, audio, exam, onSaved }) {
  const { t, user } = useApp(), [mode, setMode] = useState(''), [typed, setTyped] = useState(''), [res, setRes] = useState(null), [show, setShow] = useState(false), [run, setRun] = useState(0), [note, setNote] = useState(''), [began, setBegan] = useState(false), [ended, setEnded] = useState(false);
  const retry = () => { setMode(''); setTyped(''); setRes(null); setShow(false); setNote(''); setBegan(false); setEnded(false); setRun(run + 1); };
  const check = async () => {
    const r = compare(passage.body, typed); setRes(r); setNote('');
    if (!user) { setNote(t('निकाल जतन करण्यासाठी लॉगिन करा.', 'Log in to save results.')); return; }
    if (!exam && show) { setNote(t('उत्तर आधी पाहिल्यामुळे हा निकाल जतन केलेला नाही.', 'Not saved because the answer was already revealed.')); return; }
    try { const { ops, ...n } = r; await db.add('attempts', { student_id: user.id, passage_id: passage.id, passage_title: passage.title, kind: exam ? 'test' : 'practice', wpm, typed, ...n }); setNote(t('निकाल जतन झाला.', 'Result saved.')); onSaved?.(); }
    catch (e) { setNote(t('निकाल जतन झाला नाही: ', 'Result not saved: ') + e.message); }
  };
  const box = <div><label htmlFor="typed" className="font-semibold">{t('तुमचा मराठी मजकूर येथे टाइप करा', 'Type your Marathi transcription here')}</label><textarea id="typed" className="field mt-1 text-[19px]" rows={7} value={typed} readOnly={!!res} onChange={e => setTyped(e.target.value)} spellCheck={false} />
    {!res && <button className="btn navy mt-3" disabled={!typed.trim() || (exam && !ended)} onClick={check}>{exam ? t('चाचणी जमा करा', 'Submit test') : t('मजकूर तपासा', 'Check my text')}</button>}{exam && !ended && <p className="text-[15px] mt-2">{t('डिक्टेशन संपल्यावर चाचणी जमा करता येईल.', 'You can submit after the dictation ends.')}</p>}</div>;
  return <div className="grid gap-6">
    <Player key={run} passage={passage} wpm={wpm} audio={audio} exam={exam} onStart={() => setBegan(true)} onDone={() => setEnded(true)} />
    {exam ? began && box : !mode ? <div><button className="btn main text-[19px]" disabled={!began} onClick={() => setMode('ask')}>{t('उत्तर तपासा', 'Check answer')}</button></div>
      : <div className="panel grid gap-5"><h2>{t('उत्तर कसे तपासायचे?', 'How do you want to check?')}</h2><div className="flex flex-wrap gap-3"><button className="btn" aria-pressed={mode === 'read'} onClick={() => { setMode('read'); setShow(true); }}>{t('अचूक उत्तर वाचा', 'Read the correct answer')}</button><button className="btn" aria-pressed={mode === 'type'} onClick={() => setMode('type')}>{t('माझा मजकूर टाइप करा', 'Type my transcription')}</button></div>{mode === 'type' && box}</div>}
    {res && <div className="panel"><h2 className="mb-4">{t('तुमचा निकाल', 'Your result')}</h2><Result r={res} /></div>}
    {note && <p role="status" className="font-semibold">{note} {!user && <Link className="underline" href="/login">{t('लॉगिन', 'Log in')}</Link>}</p>}
    {(mode === 'type' || res) && !show && <div><button className="btn" onClick={() => setShow(true)}>{t('पूर्ण उत्तर दाखवा', 'Reveal full answer')}</button></div>}
    {show && <div className="panel"><h3>{t('अचूक उतारा', 'Correct passage')}</h3><p className="text-[21px] leading-[2] mt-2">{passage.body}</p></div>}
    {(mode || res) && <div><button className="btn navy" onClick={retry}>{t('हाच उतारा पुन्हा घ्या', 'Retry this passage')}</button></div>}
    <p className="text-[15px] border-l-0 bg-pale rounded-lg p-4">{t('स्वयंचलित तपासणी फक्त तुम्ही टाइप केलेल्या मराठी मजकुराची होते. हाताने लिहिलेली लघुलेखन चिन्हे येथे तपासली जात नाहीत. ती तुमच्या वहीत लिहा आणि शिक्षकांना दाखवा.', 'Automatic checking compares only your typed Marathi text. Handwritten shorthand symbols are not checked here; write them in your notebook and show your teacher.')}</p></div>;
}
