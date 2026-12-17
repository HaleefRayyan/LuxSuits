import { OwnerOnly } from '../../../../components/admin/owner-only.js';
import { StaffManager } from '../../../../components/admin/staff-manager.js';
import { getRole } from '../../../../lib/role.js';
import { STAFF } from '../../../../lib/staff.js';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Staf' };

export default async function StaffPage() {
  if (await getRole() !== 'owner') return <OwnerOnly title="Staf" />;
  return (
    <>
      <header className="admin-head">
        <div>
          <h1>Staf</h1>
          <p>Siapa yang bisa masuk ke admin, dan apa yang boleh mereka ubah.</p>
        </div>
      </header>
      <StaffManager initial={STAFF} />
    </>
  );
}
