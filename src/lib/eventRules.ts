export interface AttendanceInterval {
  participantEmail: string;
  joinedAt: string;
  leftAt: string;
}

export interface EventReminderRecord {
  id: string;
  eventId: string;
  eventRevision: number;
  status: 'queued' | 'sent' | 'canceled';
}

export interface EventScheduleState {
  id: string;
  revision: number;
  status: 'scheduled' | 'rescheduled' | 'canceled' | 'completed';
}

/**
 * CE-09: Merges overlapping join/leave intervals per unique participant email
 * and computes exact union duration in minutes without double-counting reconnects.
 */
export function computeAttendanceUnion(intervals: AttendanceInterval[]): {
  uniqueAttendees: number;
  unionMinutesByEmail: Record<string, number>;
} {
  const byEmail = new Map<string, Array<{ start: number; end: number }>>();

  for (const iv of intervals) {
    const email = iv.participantEmail.trim().toLowerCase();
    const start = new Date(iv.joinedAt).getTime();
    const end = new Date(iv.leftAt).getTime();
    if (!email || Number.isNaN(start) || Number.isNaN(end) || end <= start) continue;
    const list = byEmail.get(email) ?? [];
    list.push({ start, end });
    byEmail.set(email, list);
  }

  const unionMinutesByEmail: Record<string, number> = {};
  for (const [email, list] of byEmail.entries()) {
    list.sort((a, b) => a.start - b.start);
    const merged: Array<{ start: number; end: number }> = [];
    for (const cur of list) {
      const last = merged[merged.length - 1];
      if (!last || cur.start > last.end) {
        merged.push({ ...cur });
      } else {
        last.end = Math.max(last.end, cur.end);
      }
    }
    const totalMs = merged.reduce((acc, m) => acc + (m.end - m.start), 0);
    unionMinutesByEmail[email] = Math.round(totalMs / 60000);
  }

  return {
    uniqueAttendees: Object.keys(unionMinutesByEmail).length,
    unionMinutesByEmail,
  };
}

/**
 * CE-06 & CE-07: Checks whether a queued reminder is still valid to dispatch
 * against the event's current revision and cancellation state.
 */
export function shouldDispatchReminder(
  reminder: EventReminderRecord,
  event: EventScheduleState
): { send: boolean; reason?: string } {
  if (reminder.status !== 'queued') {
    return { send: false, reason: 'REMINDER_NOT_QUEUED' };
  }
  if (event.status === 'canceled') {
    return { send: false, reason: 'EVENT_CANCELED' };
  }
  if (reminder.eventRevision !== event.revision) {
    return { send: false, reason: 'STALE_EVENT_REVISION' };
  }
  return { send: true };
}

/**
 * CE-08: Distinguishes provider-unavailable from genuine zero-attendee reports.
 */
export function resolveProviderReportState(params: {
  platform: 'manual' | 'zoom' | 'demio';
  providerConnected: boolean;
  providerError?: string;
}): { state: 'available' | 'unavailable' | 'manual'; message: string } {
  if (params.platform === 'manual') {
    return { state: 'manual', message: 'Manual / local RSVP & attendance tracking' };
  }
  if (!params.providerConnected || params.providerError) {
    return {
      state: 'unavailable',
      message:
        params.providerError ||
        `${params.platform.toUpperCase()} credentials not connected — provider report unavailable.`,
    };
  }
  return { state: 'available', message: `${params.platform.toUpperCase()} reporting active` };
}
