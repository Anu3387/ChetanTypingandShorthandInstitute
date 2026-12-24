'use client';
import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { db, isLive } from '../lib/data.js';

const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);
export const useT = () => useApp().t;
export const NAME = 'Chetan and Typing Institute', OWNER = 'Jayashree Shivaji Bhosale';
export const LEVELS = { easy: ['सोपा', 'Easy'], medium: ['मध्यम', 'Medium'], hard: ['अवघड', 'Hard'] };
// /media/ मधील फाइल वेबसाइटसोबत येतात
export const asset = u => u?.startsWith('/media/') && process.env.NEXT_PUBLIC_PREVIEW ? u.slice(1) : u;
export const safeUrl = u => /^(https?:\/\/|\/media\/)/i.test(u || '') ? u : '';
export const date = d => new Date(d).toLocaleDateString('mr-IN', { day: 'numeric', month: 'short', year: 'numeric' });
export const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export function useTable(table, opts = {}, on = true) {
  const [s, set] = useState({ rows: [], loading: true, error: '' }), key = JSON.stringify(opts);
  const reload = useCallback(async () => { if (!on) return; try { const rows = await db.list(table, JSON.parse(key)); set({ rows, loading: false, error: '' }); } catch (e) { set({ rows: [], loading: false, error: e.message }); } }, [table, key, on]);
  useEffect(() => { reload(); }, [reload]);
  return { ...s, reload };
}
export function State({ q, empty }) {
  const t = useT();
  if (q.loading) return <p role="status">{t('माहिती येत आहे…', 'Loading…')}</p>;
  if (q.error) return <p className="err" role="alert">{t('माहिती मिळाली नाही.', 'Could not load.')} {q.error} <button className="btn sm" onClick={q.reload}>{t('पुन्हा प्रयत्न करा', 'Retry')}</button></p>;
  return q.rows.length ? null : <p>{empty}</p>;
}
export const Sample = ({ on }) => { const t = useT(); return on ? <span className="tag">{t('नमुना', 'Sample')}</span> : null; };

const NAV = [['/', 'मुख्यपृष्ठ', 'Home'], ['/lessons', 'व्हिडिओ लेक्चर्स', 'Lectures'], ['/dictation', 'डिक्टेशन सराव', 'Dictation'], ['/speed-test', 'वेग चाचणी', 'Speed test'], ['/dashboard', 'माझा अभ्यास', 'My study'], ['/contact', 'संपर्क', 'Contact']];

export function Shell({ children }) {
  const [lang, setLang] = useState('mr'), [user, setUser] = useState(undefined), [open, setOpen] = useState(false), path = usePathname();
  useEffect(() => { try { if (localStorage.getItem('cti-lang') === 'en') setLang('en'); } catch {} db.me().then(u => setUser(u || null), () => setUser(null)); }, []);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  useEffect(() => { setOpen(false); }, [path]);
  const t = (m, e) => lang === 'mr' ? m : e;
  const flip = () => { const l = lang === 'mr' ? 'en' : 'mr'; setLang(l); try { localStorage.setItem('cti-lang', l); } catch {} };
  const st = useTable('settings'), info = st.rows[0] || {};
  const nav = [...NAV, ...(user?.role === 'admin' ? [['/admin', 'प्रशासक', 'Admin']] : [])];
  const links = nav.map(([h, m, e]) => <Link key={h} href={h} aria-current={(h === '/' ? path === '/' : path.startsWith(h)) ? 'page' : undefined} className="block py-3 font-semibold border-b-4 border-transparent hover:border-rule aria-[current]:border-saffron whitespace-nowrap">{t(m, e)}</Link>);
  return <Ctx.Provider value={{ t, lang, user, setUser, info, reloadInfo: st.reload }}>
    {!isLive && <p className="bg-pale text-[#7a3d00] text-[15px] px-4 py-2 text-center">{t('पूर्वावलोकन: सर्व माहिती फक्त या ब्राउझरमध्ये राहते. खरी माहिती किंवा पासवर्ड टाकू नका.', 'Preview: data stays only in this browser. Do not enter real details or passwords.')}</p>}
    <header className="bg-white border-b-2 border-rule sticky top-0 z-20"><div className="wrap flex items-center gap-3 py-3">
      <Link href="/" className="flex items-center gap-3 mr-auto">
        {safeUrl(info.logo_url) || info.logo_url?.startsWith('blob:') ? <img src={info.logo_url} alt="" className="w-12 h-12 object-contain" /> : <svg viewBox="0 0 48 48" className="w-12 h-12 shrink-0" aria-hidden="true"><rect width="48" height="48" rx="10" fill="#12275a" /><path d="M10 33c6-17 13-20 15-13s-6 12-2 14 9-6 15-17" fill="none" stroke="#f58a1f" strokeWidth="4" strokeLinecap="round" /></svg>}
        <span className="leading-tight"><b className="block text-navy text-[17px] sm:text-[20px]">{NAME}</b><span className="text-[13px] sm:text-[14px]">{t('मराठी लघुलेखन शिक्षण व सराव केंद्र', 'Marathi Shorthand Learning & Practice Centre')}</span></span></Link>
      <button className="btn sm hidden sm:inline-flex" onClick={flip}>{lang === 'mr' ? 'English' : 'मराठी'}</button>
      <span className="hidden lg:flex gap-2 items-center">{user ? <button className="btn sm" onClick={async () => { await db.logout(); setUser(null); }}>{t('बाहेर पडा', 'Log out')}</button> : <Link className="btn sm navy" href="/login">{t('लॉगिन', 'Log in')}</Link>}</span>
      <button className="btn sm lg:hidden" aria-expanded={open} onClick={() => setOpen(!open)}>{t('मेनू', 'Menu')}</button></div>
      <nav className="wrap hidden lg:flex gap-7">{links}</nav>
      {open && <nav className="wrap lg:hidden pb-4 grid grid-cols-2 gap-x-6">{links}{user ? <button className="btn sm mt-3" onClick={async () => { await db.logout(); setUser(null); }}>{t('बाहेर पडा', 'Log out')}</button> : <Link className="btn sm navy mt-3" href="/login">{t('लॉगिन', 'Log in')}</Link>}<button className="btn sm mt-3 sm:hidden" onClick={flip}>{lang === 'mr' ? 'English' : 'मराठी'}</button></nav>}
    </header>
    <main className="min-h-[60vh]">{children}</main>
    <footer className="bg-deep text-white mt-16"><div className="wrap py-10 grid gap-6 md:grid-cols-[1.4fr_1fr_1fr]">
      <div><b className="text-[20px]">{NAME}</b><p>{t('सातारा, महाराष्ट्र, भारत', 'Satara, Maharashtra, India')}</p><p>{t('मालक', 'Proprietor')}: {OWNER}</p></div>
      <div className="grid content-start">{NAV.slice(1, 5).map(([h, m, e]) => <Link key={h} href={h} className="py-1.5 underline underline-offset-4">{t(m, e)}</Link>)}</div>
      <div>{info.phone && <p>{t('फोन', 'Phone')}: {info.phone}</p>}{info.email && <p>{info.email}</p>}<Link href="/contact" className="py-1.5 inline-block underline underline-offset-4">{t('संपर्क करा', 'Contact us')}</Link></div>
    </div></footer></Ctx.Provider>;
}
export function Page({ title, intro, children }) { return <div className="wrap pt-9"><h1>{title}</h1>{intro && <p className="max-w-[68ch] mt-2">{intro}</p>}<div className="mt-7">{children}</div></div>; }
export function Gate({ admin, children }) {
  const { user, t } = useApp();
  if (user === undefined) return <p role="status">{t('तपासत आहे…', 'Checking…')}</p>;
  if (!user) return <div className="panel max-w-xl"><p>{t('हा भाग पाहण्यासाठी लॉगिन करा.', 'Please log in to see this section.')}</p><div className="flex flex-wrap gap-3 mt-4"><Link className="btn navy" href="/login">{t('लॉगिन', 'Log in')}</Link><Link className="btn" href="/register">{t('नवीन नोंदणी', 'Register')}</Link></div></div>;
  if (admin && user.role !== 'admin') return <p className="err">{t('हा विभाग फक्त संस्थेच्या अधिकृत प्रशासकांसाठी आहे.', 'Only authorised administrators can open this section.')}</p>;
  return children;
}
export function Delete({ onYes }) { const t = useT(), [ask, set] = useState(false); return ask ? <span className="flex gap-2 flex-wrap"><button className="btn sm red" onClick={onYes}>{t('होय, काढा', 'Yes, delete')}</button><button className="btn sm" onClick={() => set(false)}>{t('नको', 'Cancel')}</button></span> : <button className="btn sm red" onClick={() => set(true)}>{t('काढा', 'Delete')}</button>; }
export const Pick = ({ items, value, set, label }) => <div role="group" aria-label={label} className="flex flex-wrap gap-2">{items.map(([v, l]) => <button key={v} className="btn sm" aria-pressed={v === value} onClick={() => set(v)}>{l}</button>)}</div>;
