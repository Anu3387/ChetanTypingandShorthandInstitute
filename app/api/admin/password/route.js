import { adminOnly, no } from '../../../../lib/server.js';
export async function POST(req) {
  const s = await adminOnly(req); if (!s) return no('परवानगी नाही.', 403);
  const { id, password } = await req.json(); if (typeof password !== 'string' || password.length < 8 || password.length > 72) return no('पासवर्ड ८ ते ७२ अक्षरांचा ठेवा.');
  const { error } = await s.auth.admin.updateUserById(id, { password }); return error ? no(error.message) : Response.json({ ok: true });
}
