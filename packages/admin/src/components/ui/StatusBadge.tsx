const TONES = {
  green: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  red: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  amber: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  blue: 'bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-400',
  slate: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
} as const;

export type BadgeTone = keyof typeof TONES;

interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
}

export const StatusBadge = ({ label, tone = 'slate' }: StatusBadgeProps) => (
  <span
    className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${TONES[tone]}`}
  >
    {label}
  </span>
);

/** Map common domain statuses to a consistent colour. */
export const statusTone = (status: string): BadgeTone => {
  switch (status) {
    case 'active':
    case 'open':
    case 'resolved':
    case 'admin':
      return 'green';
    case 'suspended':
    case 'cancelled':
    case 'dismissed':
      return 'red';
    case 'pending':
    case 'full':
    case 'reviewed':
      return 'amber';
    case 'completed':
      return 'blue';
    default:
      return 'slate';
  }
};
