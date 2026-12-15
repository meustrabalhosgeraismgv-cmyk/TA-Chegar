interface StatusBadgeProps {
  statusIndex: number;
  label: string;
}

export const statusTone = (statusIndex: number) => {
  if (statusIndex >= 7)
    return {
      pill: 'bg-success-container text-on-success-container',
      dot: 'bg-success',
      text: 'text-success',
    };
  if (statusIndex >= 6)
    return {
      pill: 'bg-brand-orange-tint text-light-secondary',
      dot: 'bg-brand-orange',
      text: 'text-light-secondary',
    };
  if (statusIndex >= 4)
    return {
      pill: 'bg-warning-container text-on-warning-container',
      dot: 'bg-warning',
      text: 'text-warning',
    };
  return {
    pill: 'bg-light-surface-container text-brand-navy',
    dot: 'bg-brand-navy',
    text: 'text-brand-navy',
  };
};

const StatusBadge = ({ statusIndex, label }: StatusBadgeProps) => {
  const tone = statusTone(statusIndex);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-label-sm font-semibold ${tone.pill}`}
    >
      <span className={`h-2 w-2 rounded-full ${tone.dot}`} aria-hidden="true" />
      {label}
    </span>
  );
};

export default StatusBadge;
