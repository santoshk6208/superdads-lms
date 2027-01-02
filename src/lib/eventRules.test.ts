import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeAttendanceUnion,
  resolveProviderReportState,
  shouldDispatchReminder,
} from './eventRules.ts';

test('CE-09: Overlapping attendee reconnect intervals produce unique person and union duration', () => {
  const res = computeAttendanceUnion([
    {
      participantEmail: 'Dad@Example.com',
      joinedAt: '2027-01-10T14:00:00Z',
      leftAt: '2027-01-10T14:30:00Z', // 30 mins
    },
    {
      participantEmail: 'dad@example.com',
      joinedAt: '2027-01-10T14:20:00Z', // overlaps 10 mins
      leftAt: '2027-01-10T14:50:00Z', // union = 14:00 -> 14:50 = 50 mins
    },
    {
      participantEmail: 'dad2@example.com',
      joinedAt: '2027-01-10T14:10:00Z',
      leftAt: '2027-01-10T14:25:00Z', // 15 mins
    },
  ]);

  assert.equal(res.uniqueAttendees, 2);
  assert.equal(res.unionMinutesByEmail['dad@example.com'], 50);
  assert.equal(res.unionMinutesByEmail['dad2@example.com'], 15);
});

test('CE-06 & CE-07: Rescheduled revision or canceled event blocks stale reminder dispatch', () => {
  const stale = shouldDispatchReminder(
    { id: 'r-1', eventId: 'ev-1', eventRevision: 1, status: 'queued' },
    { id: 'ev-1', revision: 2, status: 'rescheduled' }
  );
  assert.equal(stale.send, false);
  assert.equal(stale.reason, 'STALE_EVENT_REVISION');

  const canceled = shouldDispatchReminder(
    { id: 'r-2', eventId: 'ev-1', eventRevision: 2, status: 'queued' },
    { id: 'ev-1', revision: 2, status: 'canceled' }
  );
  assert.equal(canceled.send, false);
  assert.equal(canceled.reason, 'EVENT_CANCELED');

  const valid = shouldDispatchReminder(
    { id: 'r-3', eventId: 'ev-1', eventRevision: 2, status: 'queued' },
    { id: 'ev-1', revision: 2, status: 'rescheduled' }
  );
  assert.equal(valid.send, true);
});

test('CE-08: Unconnected Zoom/Demio reports unavailable rather than zero', () => {
  const unavail = resolveProviderReportState({ platform: 'zoom', providerConnected: false });
  assert.equal(unavail.state, 'unavailable');

  const avail = resolveProviderReportState({ platform: 'demio', providerConnected: true });
  assert.equal(avail.state, 'available');
});
