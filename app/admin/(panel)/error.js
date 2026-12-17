'use client';

export default function AdminError({ reset }) {
  return (
    <div className="admin-empty">
      <h1>Halaman gagal dimuat</h1>
      <p>Data tidak bisa diambil. Periksa koneksi, lalu coba lagi.</p>
      <button type="button" className="button" onClick={() => reset()}>Coba lagi</button>
    </div>
  );
}
