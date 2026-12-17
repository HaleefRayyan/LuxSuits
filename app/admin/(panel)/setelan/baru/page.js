import Link from 'next/link';
import { SuitForm } from '../../../../../components/admin/suit-form.js';

export const metadata = { title: 'Tambah setelan' };

export default function NewSuitPage() {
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
