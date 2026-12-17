import Link from 'next/link';

export default function AdminNotFound() {
  return (
    <div className="admin-empty">
      <h1>Tidak ditemukan</h1>
      <p>Pesanan atau setelan ini tidak ada. Mungkin alamatnya salah ketik.</p>
      <Link className="button quiet" href="/admin">Kembali ke Hari ini</Link>
    </div>
  );
}
