import type { ApplicationEventType, ApplicationRecord, ApplicationStage } from './api';

export const CLOSED_APPLICATION_STAGES = new Set<ApplicationStage>(['rejected', 'withdrawn']);

export const STAGE_LABEL: Record<ApplicationStage, string> = {
  considering: 'Considering',
  applied: 'Applied',
  online_test: 'Online test',
  interview: 'Interview',
  waiting: 'Awaiting reply',
  final: 'Final',
  offer: 'Offer',
  rejected: 'Rejected',
  withdrawn: 'Withdrawn',
};

export const EVENT_LABEL: Record<ApplicationEventType, string> = {
  deadline: 'Deadline',
  test_window: 'Test window',
  interview: 'Interview',
  other: 'Other',
};

export function eventUrgency({
  stage,
  next_event,
}: Pick<ApplicationRecord, 'stage' | 'next_event'>): 'overdue' | 'soon' | 'later' | 'none' {
  const iso = next_event?.at;
  if (!iso) return 'none';
  const at = new Date(iso).getTime();
  if (Number.isNaN(at)) return 'none';
  const now = Date.now();
  // Once you're waiting on them, the interview or test that already happened isn't overdue.
  if (at < now) return stage === 'waiting' ? 'none' : 'overdue';
  if (at - now < 7 * 24 * 60 * 60 * 1000) return 'soon';
  return 'later';
}
