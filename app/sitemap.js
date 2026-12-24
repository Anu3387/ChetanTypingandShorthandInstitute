import { db } from '../lib/data.js';
export const revalidate = 3600;
const u = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
export default async function sitemap() { let l = []; try { l = await db.list('lessons'); } catch {} return [...['', '/lessons', '/dictation', '/speed-test', '/contact'], ...l.filter(x => x.published).map(x => '/lessons/' + x.id)].map(p => ({ url: u + p })); }
