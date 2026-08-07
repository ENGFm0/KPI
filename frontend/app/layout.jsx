import './globals.css';
import { IBM_Plex_Sans_Arabic, JetBrains_Mono } from 'next/font/google';

const sans = IBM_Plex_Sans_Arabic({ subsets: ['arabic', 'latin'], weight: ['400', '500', '600', '700'], variable: '--font-sans', display: 'swap' });
const mono = JetBrains_Mono({ subsets: ['latin'], weight: ['500', '700'], variable: '--font-mono', display: 'swap' });

export const metadata = { title: 'إنجاز — Enjaz', description: 'منصة إدارة المهام والأداء' };

export default function RootLayout({ children }) {
  return (
    <html lang="ar" dir="rtl" data-theme="light" className={`${sans.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
