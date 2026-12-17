import Image from 'next/image';
import Link from 'next/link';
import { LoginForm } from '../../../components/admin/login-form.js';
import { Logo } from '../../../components/logo.js';
import hero from '../../../public/photos/hero.jpg';

export const metadata = { title: 'Masuk' };

export default function LoginPage() {
  return (
    <main className="login">
      <div className="login-photo">
        <Image src={hero} alt="" fill sizes="50vw" priority placeholder="blur" />
        <p>Setiap jas siap sebelum pelanggan datang.</p>
      </div>
      <div className="login-form">
        <Logo />
        <LoginForm />
        <p className="login-back"><Link href="/">Kembali ke situs</Link></p>
      </div>
    </main>
  );
}
