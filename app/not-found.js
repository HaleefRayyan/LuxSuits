import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="wrap page narrow">
      <h1>Halaman tidak ditemukan</h1>
      <p><Link href="/suits">Lihat koleksi</Link></p>
    </div>
  );
}
