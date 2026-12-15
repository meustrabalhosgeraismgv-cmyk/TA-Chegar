import { STATUS_FLOW } from './tariff';
import { TimelineEvent } from '../types';

export const buildEmptyTimeline = (): TimelineEvent[] =>
  STATUS_FLOW.map((label) => ({ label, at: null, done: false }));

export const advanceTimeline = (timeline: TimelineEvent[], upTo: number): TimelineEvent[] => {
  const now = new Date().toISOString();
  return STATUS_FLOW.map((label, index) => {
    const existing = timeline[index];
    const done = index <= upTo;
    return {
      label,
      done,
      at: done ? existing?.at || now : null,
      note: existing?.note,
    };
  });
};

export const setNote = (
  timeline: TimelineEvent[],
  index: number,
  note: string
): TimelineEvent[] =>
  timeline.map((event, i) => (i === index ? { ...event, note } : event));
