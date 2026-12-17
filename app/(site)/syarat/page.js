import { pageMeta } from '../../../lib/seo.js';

export const metadata = pageMeta({ title: 'Syarat dan privasi', description: 'Syarat sewa LuxSuits: deposit, ganti tanggal, pembatalan, keterlambatan, kerusakan, dan cara kami menjaga data Anda.', path: '/syarat' });

export default function Syarat() {
  return (
    <div className="wrap page prose">
      <h1>Syarat dan privasi</h1>
      <h2>Syarat sewa</h2>
      <p>Setelan diambil atau diantar sehari sebelum acara dan dikembalikan sehari setelahnya. Pemesanan paling lambat 2 hari sebelum acara.</p>
      <p>Deposit dibayar bersama sewa dan dikembalikan setelah setelan diperiksa. Biaya keterlambatan dan perbaikan dipotong dari deposit.</p>
      <p>Tanggal bisa diganti tanpa biaya sampai 7 hari sebelum acara selama setelan tersedia. Pembatalan setelah itu mendapat pengembalian sebagian.</p>
      <h2>Privasi</h2>
      <p>Nama, nomor WhatsApp, email, dan alamat hanya dipakai untuk memproses sewa Anda.</p>
    </div>
  );
}
