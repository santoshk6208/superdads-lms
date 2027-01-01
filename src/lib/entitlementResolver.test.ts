import assert from 'node:assert/strict';
import test from 'node:test';
import type { Entitlement } from '../types/sda.ts';
import { resolveCourseAccess, resolveLessonAccess } from './entitlementResolver.ts';

const USER_A = 'user-a';
const USER_B = 'user-b';
const COURSE_1 = 'course-foundation-test';

test('AC-03: Member A with two grants retains access when one source is revoked', () => {
  const grants: Entitlement[] = [
    {
      id: 'g-1',
      userId: USER_A,
      courseId: COURSE_1,
      offerId: 'offer-1',
      orderId: 'order-1',
      sourceType: 'order',
      sourceId: 'order-1',
      status: 'revoked',
      grantedAt: '2027-01-01T00:00:00Z',
      revokedAt: '2027-01-01T01:00:00Z',
    },
    {
      id: 'g-2',
      userId: USER_A,
      courseId: COURSE_1,
      offerId: 'offer-2',
      orderId: '',
      sourceType: 'admin',
      sourceId: 'offer-2',
      status: 'active',
      grantedAt: '2027-01-01T00:00:00Z',
    },
  ];

  const res = resolveCourseAccess({
    userId: USER_A,
    userRole: 'member',
    courseId: COURSE_1,
    entitlements: grants,
  });

  assert.equal(res.allowed, true);
  assert.equal(res.reasonCode, 'ACTIVE_GRANT');
  assert.equal(res.activeGrantCount, 1);
});

test('AC-03b: Revoking both grants denies access', () => {
  const grants: Entitlement[] = [
    {
      id: 'g-1',
      userId: USER_A,
      courseId: COURSE_1,
      offerId: 'offer-1',
      orderId: 'order-1',
      status: 'revoked',
      grantedAt: '2027-01-01T00:00:00Z',
      revokedAt: '2027-01-01T01:00:00Z',
    },
    {
      id: 'g-2',
      userId: USER_A,
      courseId: COURSE_1,
      offerId: 'offer-2',
      orderId: '',
      status: 'revoked',
      grantedAt: '2027-01-01T00:00:00Z',
      revokedAt: '2027-01-01T02:00:00Z',
    },
  ];

  const res = resolveCourseAccess({
    userId: USER_A,
    userRole: 'member',
    courseId: COURSE_1,
    entitlements: grants,
  });

  assert.equal(res.allowed, false);
  assert.equal(res.reasonCode, 'NO_ACTIVE_GRANT');
  assert.equal(res.activeGrantCount, 0);
});

test('AC-04: Expired short grant + valid lifetime grant preserves access', () => {
  const now = new Date('2027-02-01T00:00:00Z');
  const grants: Entitlement[] = [
    {
      id: 'g-short',
      userId: USER_A,
      courseId: COURSE_1,
      offerId: 'offer-short',
      orderId: 'order-short',
      status: 'active',
      grantedAt: '2027-01-01T00:00:00Z',
      startsAt: '2027-01-01T00:00:00Z',
      expiresAt: '2027-01-15T00:00:00Z', // expired
    },
    {
      id: 'g-lifetime',
      userId: USER_A,
      courseId: COURSE_1,
      offerId: 'offer-life',
      orderId: 'order-life',
      status: 'active',
      grantedAt: '2027-01-10T00:00:00Z',
      startsAt: '2027-01-10T00:00:00Z',
    },
  ];

  const res = resolveCourseAccess({
    userId: USER_A,
    userRole: 'member',
    courseId: COURSE_1,
    entitlements: grants,
    now,
  });

  assert.equal(res.allowed, true);
  assert.equal(res.activeGrantCount, 1);
});

test('AC-06: Member B with no grant can only view free-preview lessons', () => {
  const previewRes = resolveLessonAccess({
    userId: USER_B,
    userRole: 'member',
    courseId: COURSE_1,
    isPreview: true,
    entitlements: [],
  });
  assert.equal(previewRes.allowed, true);
  assert.equal(previewRes.reasonCode, 'FREE_PREVIEW');

  const lockedRes = resolveLessonAccess({
    userId: USER_B,
    userRole: 'member',
    courseId: COURSE_1,
    isPreview: false,
    entitlements: [],
  });
  assert.equal(lockedRes.allowed, false);
  assert.equal(lockedRes.reasonCode, 'NO_ACTIVE_GRANT');
});

test('AC-01: Admin role resolves with ADMIN_ROLE', () => {
  const res = resolveCourseAccess({
    userId: USER_B,
    userRole: 'admin',
    courseId: COURSE_1,
    entitlements: [],
  });
  assert.equal(res.allowed, true);
  assert.equal(res.reasonCode, 'ADMIN_ROLE');
});
