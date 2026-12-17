import Link from 'next/link';

export function OwnerOnly({ title }) {
  return (
    <div className="admin-empty">
      <h1>{title}</h1>
      <p>Halaman ini hanya untuk pemilik.</p>
      <Link className="button quiet" href="/admin">Kembali ke Hari ini</Link>
    </div>
  );
}
