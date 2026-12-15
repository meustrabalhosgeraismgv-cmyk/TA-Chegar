import { Check } from 'lucide-react';
import { STATUS_FLOW } from '../data/site';

interface TrackingTimelineProps {
  statusIndex: number;
  className?: string;
}

const TrackingTimeline = ({ statusIndex, className = '' }: TrackingTimelineProps) => (
  <ol className={`relative flex flex-col gap-4 ${className}`}>
    {STATUS_FLOW.map((label, index) => {
      const done = index < statusIndex;
      const current = index === statusIndex;
      return (
        <li key={label} className="relative flex items-start gap-3">
          {index < STATUS_FLOW.length - 1 && (
            <span
              aria-hidden="true"
              className={`absolute left-[14px] top-7 h-[calc(100%+4px)] w-0.5 ${
                done ? 'bg-success' : 'bg-light-outline-variant'
              }`}
            />
          )}
          <span
            className={`relative z-10 grid h-7 w-7 shrink-0 place-items-center rounded-full text-[11px] font-bold ${
              done
                ? 'bg-success text-white'
                : current
                  ? 'bg-brand-orange text-white ring-4 ring-brand-orange/15'
                  : 'bg-light-surface-container-high text-light-on-surface-variant'
            }`}
          >
            {done ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : index + 1}
          </span>
          <span
            className={`pt-0.5 text-body-sm ${
              current
                ? 'font-semibold text-brand-navy'
                : done
                  ? 'text-brand-navy'
                  : 'text-light-on-surface-variant'
            }`}
          >
            {label}
            {current && (
              <span className="ml-2 rounded-full bg-brand-orange-tint px-2 py-0.5 text-[10px] font-semibold text-light-secondary">
                Actual
              </span>
            )}
          </span>
        </li>
      );
    })}
  </ol>
);

export default TrackingTimeline;
