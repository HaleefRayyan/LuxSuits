import Link from 'next/link';
import { AdminNav } from '../../../components/admin/admin-nav.js';
import { RoleSwitch } from '../../../components/admin/role-switch.js';
import { Logo } from '../../../components/logo.js';
import { listBookings } from '../../../lib/admin.js';
import { effectiveStatus } from '../../../lib/admin-labels.js';
import { today } from '../../../lib/dates.js';
import { getCurrentStaff, getRole } from '../../../lib/role.js';
import { ROLES } from '../../../lib/staff.js';

export const dynamic = 'force-dynamic';

export default async function PanelLayout({ children }) {
  const now = today();
  const role = await getRole();
  const me = await getCurrentStaff();
  const out = (await listBookings({ status: 'picked_up', today: now }))
    .map((booking) => effectiveStatus(booking, now));
  return (
    <div className="admin">
      <a href="#isi" className="skip">Langsung ke isi</a>
      <aside className="admin-side">
        <Link href="/admin" className="admin-brand" aria-label="LuxSuits Admin, hari ini">
          <Logo />
          <span>Admin</span>
        </Link>
        <AdminNav returns={out.length} late={out.includes('late')} role={role} />
        <div className="admin-side-foot">
          <p>{me?.name} · {ROLES[role]}</p>
          <RoleSwitch role={role} />
          <Link href="/" target="_blank">Lihat situs</Link>
          <Link href="/admin/masuk">Keluar</Link>
        </div>
      </aside>
      <main id="isi" className="admin-main" tabIndex={-1}>{children}</main>
    </div>
  );
}
