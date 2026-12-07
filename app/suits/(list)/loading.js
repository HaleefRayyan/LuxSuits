export default function Loading() {
  return (
    <div className="wrap page" role="status">
      <h1>Koleksi</h1>
      <p className="muted">Memuat koleksi…</p>
      <ul className="grid" aria-hidden="true">
        {[1, 2, 3, 4, 5, 6].map((n) => <li key={n}><span className="photo" /></li>)}
      </ul>
    </div>
  );
}
