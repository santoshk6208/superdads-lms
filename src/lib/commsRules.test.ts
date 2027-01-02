import assert from 'node:assert/strict';
import test from 'node:test';
import {
  planOutboxRetry,
  renderTemplateSnapshot,
  resolveBroadcastAudience,
} from './commsRules.ts';

test('CE-01 & CE-02: Deduplicates contacts across multiple offers and exclusion overrides inclusion', () => {
  const contacts = [
    {
      id: 'c1',
      fullName: 'Arjun',
      email: 'arjun@example.com',
      phone: '+91 9876543210',
      sourceCheckoutSlug: 'offer-a',
      status: 'customer' as const,
      createdAt: '2027-01-01T00:00:00Z',
    },
    {
      id: 'c1-dup',
      fullName: 'Arjun Duplicate',
      email: 'ARJUN@example.com',
      phone: '+91 9876543210',
      sourceCheckoutSlug: 'offer-b',
      status: 'customer' as const,
      createdAt: '2027-01-01T00:00:00Z',
    },
    {
      id: 'c2',
      fullName: 'Rohan (Excluded)',
      email: 'rohan@example.com',
      phone: '+91 9999999999',
      sourceCheckoutSlug: 'offer-a',
      status: 'customer' as const,
      createdAt: '2027-01-01T00:00:00Z',
    },
  ];

  const res = resolveBroadcastAudience({
    contacts,
    channel: 'email_resend',
    includeOfferIds: ['offer-a', 'offer-b'],
    excludeOfferIds: ['offer-vip'],
    suppressions: [],
    activeGrantOfferIdsByContact: {
      c1: ['offer-a'],
      'c1-dup': ['offer-b'],
      c2: ['offer-a', 'offer-vip'],
    },
  });

  assert.equal(res.eligible.length, 1);
  assert.equal(res.eligible[0].identifier, 'arjun@example.com');
  assert.equal(res.excludedCount, 1);
});

test('CE-03 & CE-04: Suppressed WhatsApp and Email recipients are separated before dispatch', () => {
  const contacts = [
    {
      id: 'c1',
      fullName: 'Suppressed Dad',
      email: 'dad1@example.com',
      phone: '+91 98111 22233',
      sourceCheckoutSlug: 'offer-a',
      status: 'customer' as const,
      createdAt: '2027-01-01T00:00:00Z',
    },
    {
      id: 'c2',
      fullName: 'Active Dad',
      email: 'dad2@example.com',
      phone: '+91 98111 22244',
      sourceCheckoutSlug: 'offer-a',
      status: 'customer' as const,
      createdAt: '2027-01-01T00:00:00Z',
    },
  ];

  const res = resolveBroadcastAudience({
    contacts,
    channel: 'whatsapp_wati',
    includeOfferIds: ['offer-a'],
    excludeOfferIds: [],
    activeGrantOfferIdsByContact: {
      c1: ['offer-a'],
      c2: ['offer-a'],
    },
    suppressions: [
      {
        id: 'sup-1',
        channel: 'whatsapp',
        identifier: '919811122233',
        reason: 'STOP',
        source: 'webhook',
      },
    ],
  });

  assert.equal(res.eligible.length, 1);
  assert.equal(res.eligible[0].contactId, 'c2');
  assert.equal(res.suppressed.length, 1);
  assert.equal(res.suppressed[0].contactId, 'c1');
});

test('CE-05: Template snapshot renders variables cleanly and outbox retry caps at maxAttempts', () => {
  const rendered = renderTemplateSnapshot(
    {
      subjectOrTemplate: 'Welcome to {{offer_title}}',
      body: 'Hi {{name}}, your order for {{offer_title}} is confirmed.',
    },
    { name: 'Vikram', offer_title: 'SuperDads Initiation' }
  );
  assert.equal(rendered.subjectOrTemplate, 'Welcome to SuperDads Initiation');
  assert.equal(rendered.body, 'Hi Vikram, your order for SuperDads Initiation is confirmed.');

  const retry1 = planOutboxRetry({ attempts: 0, maxAttempts: 3 }, 'SMTP timeout', new Date('2027-01-01T10:00:00Z'));
  assert.equal(retry1.status, 'pending');
  assert.equal(retry1.attempts, 1);
  assert.ok(retry1.nextRetryAt);

  const retryFinal = planOutboxRetry({ attempts: 2, maxAttempts: 3 }, 'SMTP timeout');
  assert.equal(retryFinal.status, 'failed');
  assert.equal(retryFinal.attempts, 3);
});
