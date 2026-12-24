import { writeFileSync } from 'node:fs'; import { seed } from '../lib/sample.js';
const q = v => typeof v === 'string' ? `'${v.replace(/'/g, "''")}'` : v;
writeFileSync('supabase/seed.sql', '-- इनामदार प्रणालीवर आधारित पहिले धडे आणि नमुना उतारे.\n' + Object.entries(seed).map(([t, r]) => `insert into ${t}(${Object.keys(r[0]).join(',')}) values\n${r.map(x => `(${Object.values(x).map(q).join(',')})`).join(',\n')}\non conflict do nothing;`).join('\n\n') + '\n');
