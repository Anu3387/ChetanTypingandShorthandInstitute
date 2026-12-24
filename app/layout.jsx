import './globals.css';
import { Shell } from '../components/core.jsx';
const base = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
export const metadata = { metadataBase: new URL(base), title: { default: 'Chetan and Typing Institute | मराठी लघुलेखन', template: '%s | Chetan and Typing Institute' }, description: 'मराठी लघुलेखन ऑनलाइन शिका: व्हिडिओ लेक्चर्स, डिक्टेशन सराव, वेग चाचणी आणि उत्तर तपासणी. सातारा, महाराष्ट्र.', openGraph: { siteName: 'Chetan and Typing Institute', locale: 'mr_IN', type: 'website' } };
export default function Layout({ children }) { return <html lang="mr" suppressHydrationWarning><head><link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" /><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+Devanagari:wght@400;600;700&display=swap" /></head><body><Shell>{children}</Shell></body></html>; }
