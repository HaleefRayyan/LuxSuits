import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SuitForm } from '../../../../../components/admin/suit-form.js';
import { getSuitAdmin } from '../../../../../lib/admin.js';
import { getRole } from '../../../../../lib/role.js';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }) {
  const suit = await getSuitAdmin((await params).slug);
  return { title: suit ? suit.name : 'Setelan' };
}

export default async function SuitEditPage({ params }) {
  const { slug } = await params;
  const suit = await getSuitAdmin(slug);
  if (!suit) notFound();
  return (
    <>
      <p className="crumb"><Link href="/admin/setelan">← Semua setelan</Link></p>
      <header className="admin-head">
        <div>
          <h1>{suit.name}</h1>
          <p>{suit.garments.filter((g) => g.condition !== 'retired').length} barang · {suit.published ? 'tampil di situs' : 'disembunyikan'}</p>
        </div>
        {suit.published && <div className="admin-head-actions"><Link className="button quiet" href={`/suits/${suit.slug}`} target="_blank">Lihat di situs</Link></div>}
      </header>
      <SuitForm key={suit.slug} suit={suit} role={await getRole()} />
    </>
  );
}
