interface StatusBadgeProps {
  status: string;
}

function getToneClass(status: string): string {
  switch (status) {
    case 'active':
    case 'done':
    case 'completed':
    case 'ready':
      return status === 'ready' ? 'badge-sky' : 'badge-emerald';
    case 'in-progress':
    case 'maintenance':
      return 'badge-sky';
    case 'paused':
    case 'requested':
      return 'badge-amber';
    case 'blocked':
      return 'badge-rose';
    case 'draft':
    case 'archived':
    case 'unknown':
    default:
      return 'badge-slate';
  }
}

export function StatusBadge({ status }: StatusBadgeProps) {
  return <span className={`badge ${getToneClass(status)}`}>{status}</span>;
}
