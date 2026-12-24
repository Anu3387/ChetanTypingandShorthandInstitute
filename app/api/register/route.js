import { no, service } from '../../../lib/server.js';
import { cleanMobile, loginEmail } from '../../../lib/data.js';
const hits = new Map(); // साधी मर्यादा: एका पत्त्यावरून तासाला ४० नोंदण्या (वर्गातील सामायिक इंटरनेट लक्षात घेऊन)
export async function POST(req) {
  const s = service(); if (!s) return no('सर्व्हरची जोडणी अपूर्ण आहे.', 500);
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0], now = Date.now(), h = (hits.get(ip) || []).filter(x => now - x < 36e5); if (h.length >= 40) return no('खूप प्रयत्न झाले. थोड्या वेळाने पुन्हा करा.', 429); hits.set(ip, [...h, now]);
  const b = await req.json().catch(() => ({})), name = String(b.name || '').trim().slice(0, 80), mobile = cleanMobile(String(b.mobile || '')), password = String(b.password || ''), email = String(b.email || '').trim().slice(0, 200) || null;
  if (!name || !/^[6-9]\d{9}$/.test(mobile) || password.length < 8 || password.length > 72) return no('नाव, दहा अंकी मोबाईल आणि किमान ८ अक्षरांचा पासवर्ड आवश्यक आहे.');
  const { data, error } = await s.auth.admin.createUser({ email: loginEmail(mobile), password, email_confirm: true });
  if (error) return no(error.code === 'email_exists' ? 'हा मोबाईल क्रमांक आधीच नोंदलेला आहे.' : 'नोंदणी झाली नाही. वेगळा पासवर्ड वापरून पुन्हा प्रयत्न करा.');
  const p = await s.from('profiles').insert({ id: data.user.id, name, mobile, email });
  if (p.error) { await s.auth.admin.deleteUser(data.user.id); return no('नोंदणी झाली नाही. पुन्हा प्रयत्न करा.', 500); }
  const { data: cs } = await s.from('courses').select('id').eq('published', true); if (cs?.length) await s.from('enrollments').insert(cs.map(c => ({ student_id: data.user.id, course_id: c.id })));
  return Response.json({ ok: true });
}
