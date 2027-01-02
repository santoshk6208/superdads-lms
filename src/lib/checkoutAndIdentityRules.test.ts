import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ANON_USER,
  resolveCheckoutPrefill,
  resolveCountdownState,
  resolveHeaderIdentity,
  resolvePublicCheckoutState,
} from './checkoutAndIdentityRules.ts';

test('F01: Fresh signed-out visitor sees neutral navigation and empty personal fields', () => {
  const header = resolveHeaderIdentity({
    authReady: true,
    isAuthenticated: false,
    user: ANON_USER,
  });
  assert.equal(header.showAdminLink, false);
  assert.equal(header.showAccountAvatar, false);
  assert.equal(header.showSignInLink, true);
  assert.equal(header.initials, '');

  const prefill = resolveCheckoutPrefill({
    authReady: true,
    isAuthenticated: false,
    user: ANON_USER,
    currentDraft: { fullName: '', email: '', phone: '' },
    hasUserEdited: false,
  });
  assert.deepEqual(prefill, { fullName: '', email: '', phone: '' });
});

test('F01: Signed-in ordinary member sees own details and no Admin link', () => {
  const member = {
    id: 'mem-1',
    email: 'arjun@example.com',
    fullName: 'Arjun Mehta',
    phone: '+919811122233',
    role: 'member' as const,
    streakDays: 3,
    points: 100,
  };
  const header = resolveHeaderIdentity({
    authReady: true,
    isAuthenticated: true,
    user: member,
  });
  assert.equal(header.showAdminLink, false);
  assert.equal(header.showAccountAvatar, true);
  assert.equal(header.initials, 'AR');

  const prefill = resolveCheckoutPrefill({
    authReady: true,
    isAuthenticated: true,
    user: member,
    currentDraft: { fullName: '', email: '', phone: '' },
    hasUserEdited: false,
  });
  assert.deepEqual(prefill, {
    fullName: 'Arjun Mehta',
    email: 'arjun@example.com',
    phone: '+919811122233',
  });
});

test('F01: Signed-in administrator sees Admin link and own details without clobbering typed edits', () => {
  const admin = {
    id: 'adm-1',
    email: 'santosh@superdadsalliance.com',
    fullName: 'Santosh Acharya',
    phone: '+919876543210',
    role: 'admin' as const,
    streakDays: 14,
    points: 650,
  };
  const header = resolveHeaderIdentity({
    authReady: true,
    isAuthenticated: true,
    user: admin,
  });
  assert.equal(header.showAdminLink, true);
  assert.equal(header.showAccountAvatar, true);
  assert.equal(header.initials, 'SA');

  const edited = resolveCheckoutPrefill({
    authReady: true,
    isAuthenticated: true,
    user: admin,
    currentDraft: { fullName: 'Custom Buyer', email: 'buyer@example.com', phone: '+911111111111' },
    hasUserEdited: true,
  });
  assert.deepEqual(edited, {
    fullName: 'Custom Buyer',
    email: 'buyer@example.com',
    phone: '+911111111111',
  });
});

test('F02: Slow offer loading stays in loading state and missing/unpublished offer never falls back to sample', () => {
  const samplePage = {
    id: 'cp-1',
    slug: 'alliance-gold',
    offerId: 'off-1',
    headline: 'Alliance Gold',
    subheadline: 'Core',
    bannerUrl: '',
    description: 'Saved copy',
    highlights: [],
    ctaText: 'Continue to Enrollment',
    allowCoupons: true,
    showTimer: false,
    isPublished: true,
  };
  const sampleOffer = {
    id: 'off-1',
    slug: 'alliance-gold',
    name: 'Alliance Gold',
    description: '',
    isFree: false,
    isActive: true,
    courseIds: [],
    membershipIds: [],
    paymentPlans: [],
  };

  // Slow loading
  const loading = resolvePublicCheckoutState({
    catalogReady: false,
    slug: 'alliance-gold',
    checkoutPages: [],
    offers: [],
  });
  assert.equal(loading.status, 'loading');

  // Missing slug -> unavailable (never substitutes checkoutPages[0])
  const missing = resolvePublicCheckoutState({
    catalogReady: true,
    slug: 'does-not-exist',
    checkoutPages: [samplePage],
    offers: [sampleOffer],
  });
  assert.equal(missing.status, 'unavailable');

  // Ready with saved offer
  const ready = resolvePublicCheckoutState({
    catalogReady: true,
    slug: 'alliance-gold',
    checkoutPages: [samplePage],
    offers: [sampleOffer],
  });
  assert.equal(ready.status, 'ready');
  if (ready.status === 'ready') {
    assert.equal(ready.page.ctaText, 'Continue to Enrollment');
  }

  // Countdown hidden when showTimer is false
  const timerOff = resolveCountdownState({
    showTimer: false,
    timerDeadline: '2028-01-01T00:00:00Z',
    nowMs: new Date('2027-01-01T00:00:00Z').getTime(),
  });
  assert.equal(timerOff.visible, false);

  // Countdown visible only when showTimer is true with future deadline
  const timerOn = resolveCountdownState({
    showTimer: true,
    timerDeadline: '2027-01-01T02:00:00Z',
    nowMs: new Date('2027-01-01T00:00:00Z').getTime(),
  });
  assert.equal(timerOn.visible, true);
  assert.equal(timerOn.secondsLeft, 7200);
});
