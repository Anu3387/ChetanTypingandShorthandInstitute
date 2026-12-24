import { createClient } from '@supabase/supabase-js';
export const no = (error, status = 400) => Response.json({ error }, { status });
export const service = () => { const u = process.env.NEXT_PUBLIC_SUPABASE_URL, k = process.env.SUPABASE_SERVICE_ROLE_KEY; return u && k ? createClient(u, k, { auth: { persistSession: false, autoRefreshToken: false } }) : null; };
export async function adminOnly(req) {
  const s = service(), t = (req.headers.get('authorization') || '').replace(/^Bearer /, ''); if (!s || !t) return null;
  const { data } = await s.auth.getUser(t); if (!data.user) return null;
  const { data: p } = await s.from('profiles').select('role,active').eq('id', data.user.id).single(); return p?.role === 'admin' && p.active ? s : null;
}
