'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { ROLES } from '../../lib/staff.js';

// Preview only: switches the admin between the owner's and staff view.
export function RoleSwitch({ role }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  function choose(next) {
    document.cookie = `admin_role=${next}; path=/admin; max-age=31536000; samesite=lax`;
    start(() => router.refresh());
  }
  return (
    <fieldset className="role-switch" disabled={pending}>
      <legend>Lihat sebagai</legend>
      {Object.entries(ROLES).map(([key, label]) => (
        <button key={key} type="button" aria-pressed={role === key} onClick={() => choose(key)}>{label}</button>
      ))}
    </fieldset>
  );
}
