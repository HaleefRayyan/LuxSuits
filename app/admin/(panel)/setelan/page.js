import Link from 'next/link';
import { listSuitsAdmin } from '../../../../lib/admin.js';
import { formatPrice, OCCASIONS } from '../../../../lib/options.js';
import { getRole } from '../../../../lib/role.js';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Setelan' };

export default async function SuitsPage() {
  const suits = await listSuitsAdmin();
  const owner = await getRole() === 'owner';
  const hidden = suits.filter((s) => !s.published).length;
  return (
    <>
      <header className="admin-head">
        <div>
          <h1>Setelan</h1>
          <p>{suits.length} setelan{hidden ? `, ${hidden} disembunyikan dari situs` : ', semuanya tampil di situs'}.</p>
        </div>
        {owner && (
          <div className="admin-head-actions">
            <Link className="button" href="/admin/setelan/baru">Tambah setelan</Link>
          </div>
        )}
      </header>

      <ul className="suit-cards">
        {suits.map((s) => {
          const inService = s.garments - s.retired;
          return (
            <li key={s.slug} className={s.published ? 'suit-card' : 'suit-card hidden'}>
              {s.photo ? <img src={s.photo} alt="" width="88" height="117" loading="lazy" /> : <span className="thumb" />}
              <div>
                <h2><Link href={`/admin/setelan/${s.slug}`}>{s.name}</Link></h2>
                <p>{formatPrice(s.rental_price)} <span className="muted">· deposit {formatPrice(s.deposit)}</span></p>
                <p className="muted">{s.color} · {s.occasions.map((o) => OCCASIONS[o]).join(', ')}</p>
                <p className="muted">{inService} barang{s.repair ? <>, <span className="error">{s.repair} perbaikan</span></> : ''}</p>
                <span className="badge" data-status={s.published ? 'confirmed' : 'cancelled'}>{s.published ? 'Tampil' : 'Disembunyikan'}</span>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
