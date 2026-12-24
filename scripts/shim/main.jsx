import { createRoot } from 'react-dom/client';
import { usePathname } from './nav.js';
import { Shell } from '../../components/core.jsx';
import * as V from '../../components/views.jsx';
import Admin from '../../components/admin.jsx';
const R = { '': V.Home, lessons: V.Lessons, dictation: V.Dictation, 'speed-test': V.SpeedTest, dashboard: V.Dashboard, contact: V.Contact, admin: Admin, login: () => <V.Auth key="l" />, register: () => <V.Auth key="r" join /> };
const Login = R.login, Reg = R.register;
function App() { const [, a, id] = usePathname().split('/'); const C = id ? { lessons: V.Lesson, dictation: V.DictationOne }[a] : a === 'login' ? Login : a === 'register' ? Reg : R[a]; return <Shell>{C ? <C key={a + (id || '')} /> : <V.Home />}</Shell>; }
createRoot(document.getElementById('root')).render(<App />);
