import { STATUS } from '../../lib/admin-labels.js';

export function StatusBadge({ status }) {
  return <span className="badge" data-status={status}>{STATUS[status]}</span>;
}
