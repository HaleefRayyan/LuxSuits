import { notFound } from 'next/navigation';
import './admin.css';

export const metadata = {
  title: { default: 'Admin', template: '%s | Admin LuxSuits' },
  robots: { index: false, follow: false },
};

// The admin has no real sign-in yet, so the live site hides it unless
// ADMIN_PREVIEW=1 is set. Local development and preview deployments show it.
export default function AdminLayout({ children }) {
  if (process.env.VERCEL_ENV === 'production' && process.env.ADMIN_PREVIEW !== '1') notFound();
  return children;
}
