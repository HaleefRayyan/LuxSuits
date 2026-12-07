'use client';

export default function ErrorPage({ reset }) {
  return (
    <div className="wrap page narrow">
      <h1>Halaman gagal dimuat</h1>
      <p>Periksa koneksi Anda, lalu coba lagi.</p>
      <button type="button" className="button" onClick={() => reset()}>Coba lagi</button>
    </div>
  );
}
