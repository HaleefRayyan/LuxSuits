import { Bodoni_Moda, Hanken_Grotesk } from 'next/font/google';
import './globals.css';

const display = Bodoni_Moda({ subsets: ['latin'], axes: ['opsz'], variable: '--font-display' });
const text = Hanken_Grotesk({ subsets: ['latin'], variable: '--font-text' });

const site = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const metadata = {
  metadataBase: new URL(site ? `https://${site}` : 'http://localhost:3000'),
  title: { default: 'LuxSuits: sewa jas untuk wisuda dan acara', template: '%s | LuxSuits' },
  description: 'Sewa jas dan tuksedo untuk wisuda, pesta, dan acara formal.',
};

// The public site adds its header and footer in app/(site)/layout.js; the
// admin has its own in app/admin.
export default function RootLayout({ children }) {
  return (
    <html lang="id" data-scroll-behavior="smooth" className={`${display.variable} ${text.variable}`}>
      <body>{children}</body>
    </html>
  );
}
