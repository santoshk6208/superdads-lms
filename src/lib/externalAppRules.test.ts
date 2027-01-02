import assert from 'node:assert/strict';
import test from 'node:test';
import { canLaunchExternalApp, consumeSsoExchangeToken } from './externalAppRules.ts';

test('AC-10: External app launch enforces active state and required offering entitlements', () => {
  const app = {
    id: 'app-1',
    slug: 'activation-hub',
    name: 'SuperDads Activation Hub',
    category: 'activation_hub' as const,
    launchUrl: 'https://superdadsalliance.com',
    ssoMode: 'signed_handoff' as const,
    requiredOfferIds: ['offer-gold'],
    isActive: true,
  };

  assert.equal(
    canLaunchExternalApp({ userRole: 'member', userOfferIds: [], app }).allowed,
    false
  );
  assert.equal(
    canLaunchExternalApp({ userRole: 'member', userOfferIds: ['offer-gold'], app }).allowed,
    true
  );
  assert.equal(
    canLaunchExternalApp({ userRole: 'admin', userOfferIds: [], app: { ...app, isActive: false } }).allowed,
    true
  );
});

test('AC-10: SSO handoff token is single-use and rejects expired tokens', () => {
  const token = {
    token: 'tok-123',
    userId: 'u1',
    appSlug: 'activation-hub',
    expiresAt: '2027-01-02T10:05:00Z',
  };

  const first = consumeSsoExchangeToken(token, new Date('2027-01-02T10:01:00Z'));
  assert.equal(first.valid, true);
  assert.ok(first.nextRecord?.usedAt);

  // Replay attempt must fail
  const replay = consumeSsoExchangeToken(first.nextRecord!, new Date('2027-01-02T10:02:00Z'));
  assert.equal(replay.valid, false);

  // Expired token must fail
  const expired = consumeSsoExchangeToken(token, new Date('2027-01-02T10:10:00Z'));
  assert.equal(expired.valid, false);
});
