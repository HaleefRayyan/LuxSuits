import Link from 'next/link';
import { OwnerOnly } from '../../../../../components/admin/owner-only.js';
import { SuitForm } from '../../../../../components/admin/suit-form.js';
import { getRole } from '../../../../../lib/role.js';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Tambah setelan' };

export default async function NewSuitPage() {
  if (await getRole() !== 'owner') return <OwnerOnly title="Tambah setelan" />;
  return (
    <>
      <p className="crumb"><Link href="/admin/setelan">← Semua setelan</Link></p>
      <header className="admin-head">
        <div>
          <h1>Tambah setelan</h1>
          <p>Setelan baru disembunyikan dulu sampai Anda menampilkannya.</p>
        </div>
      </header>
      <SuitForm />
    </>
  );
}
