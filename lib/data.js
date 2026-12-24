import { createClient } from '@supabase/supabase-js';
import { seed } from './sample.js';
const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL, KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const isLive = !!(URL_ && KEY);
export const sb = isLive ? createClient(URL_, KEY) : null;
export const loginEmail = m => `m${m}@students.invalid`; // मोबाईलवरून तयार होणारे अंतर्गत लॉगिन नाव
export const cleanMobile = s => (s || '').replace(/[०-९]/g, d => '०१२३४५६७८९'.indexOf(d)).replace(/\D/g, '').replace(/^(?:91|0)(?=\d{10}$)/, '');
export const newId = () => crypto.randomUUID();
const PK = { speeds: ['wpm'], lesson_progress: ['student_id', 'lesson_id'], enrollments: ['student_id', 'course_id'] };
export const pk = t => PK[t] || ['id'];
const ok = ({ data, error }) => { if (error) throw new Error(error.message); return data; };
export const token = async () => (await sb.auth.getSession()).data.session?.access_token;
const post = async (url, body) => {
  const t = await token(), r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...(t && { authorization: 'Bearer ' + t }) }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'विनंती पूर्ण झाली नाही.');
  return r;
};

const live = {
  async list(t, { eq = {}, order, desc, limit = 1000 } = {}) { let q = sb.from(t).select('*').limit(limit); for (const k in eq) q = q.eq(k, eq[k]); if (order) q = q.order(order, { ascending: !desc }); return ok(await q); },
  async save(t, row) { return ok(await sb.from(t).upsert(row, { onConflict: t === 'passage_audio' ? 'passage_id,wpm' : pk(t).join(',') }).select())[0]; },
  // विद्यार्थ्यांना फक्त नवीन नोंद घालण्याची परवानगी आहे
  async add(t, row) { const { error } = await sb.from(t).insert(row); if (error && error.code !== '23505') throw new Error(error.message); },
  async patch(t, id, row) { ok(await sb.from(t).update(row).eq('id', id)); },
  async remove(t, row) { let q = sb.from(t).delete(); for (const k of pk(t)) q = q.eq(k, row[k]); ok(await q); },
  async me() { const { data } = await sb.auth.getUser(); if (!data.user) return null; const p = (await this.list('profiles', { eq: { id: data.user.id } }))[0]; if (!p?.active) { await sb.auth.signOut(); return null; } return p; },
  async login(m, password) {
    const { error } = await sb.auth.signInWithPassword({ email: loginEmail(m), password });
    if (error) throw new Error(error.status === 400 ? 'मोबाईल क्रमांक किंवा पासवर्ड चुकीचा आहे.' : 'लॉगिन झाले नाही. थोड्या वेळाने पुन्हा प्रयत्न करा.');
    const p = await this.me(); if (!p) throw new Error('हे खाते बंद आहे. संस्थेशी संपर्क साधा.'); return p;
  },
  async register(f) { await post('/api/register', f); return this.login(f.mobile, f.password); },
  async logout() { await sb.auth.signOut(); },
  async upload(file, name, bucket = 'media') {
    const path = `${newId()}.${(name || file.name).split('.').pop().toLowerCase().replace(/[^a-z0-9]/g, '')}`;
    ok(await sb.storage.from(bucket).upload(path, file, { contentType: file.type }));
    return bucket === 'media' ? sb.storage.from(bucket).getPublicUrl(path).data.publicUrl : path;
  },
  async refUrl(path) { return ok(await sb.storage.from('reference').createSignedUrl(path, 600)).signedUrl; },
  async resetPassword(id, password) { await post('/api/admin/password', { id, password }); },
  async tts(text, rate, voice) { return new Int16Array(await (await post('/api/admin/tts', { text, rate, voice })).arrayBuffer()); }
};

// Supabase जोडण्यापूर्वीची नमुना अवस्था: माहिती फक्त याच ब्राउझरमध्ये राहते. पासवर्ड कधीही साठवला जात नाही.
const mem = {}, lk = t => (['courses', 'chapters', 'lessons', 'passages', 'passage_audio'].includes(t) ? 'cti-v2-' : 'cti-') + t;
const get = t => { if (!mem[t]) { let v; try { v = JSON.parse(localStorage.getItem(lk(t))); } catch {} mem[t] = v || structuredClone(seed[t] || []); } return mem[t]; };
const put = (t, v) => { mem[t] = v; try { localStorage.setItem(lk(t), JSON.stringify(v)); } catch {} };
const same = (t, a, b) => pk(t).every(k => a[k] === b[k]);
const demo = {
  async list(t, { eq = {}, order, desc } = {}) { let r = get(t).filter(x => Object.keys(eq).every(k => x[k] === eq[k])); if (order) r = [...r].sort((a, b) => (a[order] > b[order] ? 1 : a[order] < b[order] ? -1 : 0) * (desc ? -1 : 1)); return r; },
  async save(t, row) { const r = [...get(t)], f = { created_at: new Date().toISOString(), ...(pk(t)[0] === 'id' && { id: newId() }), ...row }, i = r.findIndex(x => same(t, x, f) || (t === 'passage_audio' && x.passage_id === f.passage_id && x.wpm === f.wpm)); i < 0 ? r.push(f) : r[i] = { ...r[i], ...row }; put(t, r); return i < 0 ? f : r[i]; },
  async add(t, row) { await this.save(t, row); },
  async patch(t, id, row) { await this.save(t, { id, ...row }); },
  async remove(t, row) { put(t, get(t).filter(x => !same(t, x, row))); },
  async me() { const id = get('session')[0]?.id; return get('profiles').find(p => p.id === id && p.active) || null; },
  async login(m) { const p = get('profiles').find(x => x.mobile === m); if (!p) throw new Error('या क्रमांकाची नोंदणी सापडली नाही.'); if (!p.active) throw new Error('हे खाते बंद आहे. संस्थेशी संपर्क साधा.'); put('session', [{ id: p.id }]); return p; },
  async register({ name, mobile, email }, role = 'student') { if (get('profiles').some(p => p.mobile === mobile)) throw new Error('हा मोबाईल क्रमांक आधीच नोंदलेला आहे.'); const p = await this.save('profiles', { name, mobile, email, role, active: true }); for (const c of get('courses')) if (c.published) await this.save('enrollments', { student_id: p.id, course_id: c.id }); return this.login(mobile); },
  async demoAs(role) { const m = role === 'admin' ? '9000000001' : '9000000002'; return get('profiles').some(p => p.mobile === m) ? this.login(m) : this.register({ name: role === 'admin' ? 'नमुना प्रशासक' : 'नमुना विद्यार्थी', mobile: m, email: '' }, role); },
  async logout() { put('session', []); },
  async upload(file) { return URL.createObjectURL(file); },
  async refUrl(p) { return p; },
  async resetPassword() { throw new Error('ही सोय Supabase जोडल्यावर सुरू होईल.'); },
  async tts() { throw new Error('आवाज तयार करण्यासाठी Supabase आणि Azure Speech जोडणे आवश्यक आहे. तोपर्यंत ध्वनिफीत अपलोड करा.'); }
};
export const db = isLive ? live : demo;
