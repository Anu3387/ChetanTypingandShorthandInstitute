import { Lesson } from '../../../components/views.jsx';
import { db } from '../../../lib/data.js';
export async function generateMetadata({ params }) { const { id } = await params; try { const l = (await db.list('lessons', { eq: { id } }))[0]; if (l) return { title: l.title, description: l.description }; } catch {} return { title: 'धडा' }; }
export default function P() { return <Lesson />; }
