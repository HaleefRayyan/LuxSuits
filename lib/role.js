// Preview of staff roles until real sign-in exists: a cookie set by the
// "Lihat sebagai" switch in the admin sidebar. Defaults to owner.
import { cookies } from 'next/headers';
import { STAFF } from './staff.js';

export async function getRole() {
  return (await cookies()).get('admin_role')?.value === 'staff' ? 'staff' : 'owner';
}

export async function getCurrentStaff() {
  const role = await getRole();
  return STAFF.find((s) => s.role === role && s.status === 'active');
}
