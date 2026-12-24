import { useSyncExternalStore } from 'react';
export const toHash = p => '#' + (p === '/' ? 'home' : p.slice(1).replace('/', '--'));
const path = () => { const h = location.hash.slice(1); return !h || h === 'home' ? '/' : '/' + h.replace('--', '/'); };
const sub = f => { const g = () => { f(); scrollTo(0, 0); }; addEventListener('hashchange', g); return () => removeEventListener('hashchange', g); };
export const usePathname = () => useSyncExternalStore(sub, path);
export const useParams = () => ({ id: usePathname().split('/')[2] });
export const useRouter = () => ({ push: p => { location.hash = toHash(p); } });
