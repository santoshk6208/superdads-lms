import assert from 'node:assert/strict';
import test from 'node:test';
import type { Contact } from '../types/sda.ts';
import {
  isRecipientSuppressed,
  parseCsvText,
  stageContactImport,
  type SuppressionRecord,
} from './crmImportRules.ts';

test('CE-03: Suppressed email or WhatsApp recipient is blocked at dispatch check', () => {
  const suppressions: SuppressionRecord[] = [
    {
      id: 's-1',
      channel: 'email',
      identifier: 'optout@example.com',
      reason: 'user_unsubscribed',
      source: 'user_unsubscribe',
      createdAt: '2027-01-01T00:00:00Z',
    },
    {
      id: 's-2',
      channel: 'whatsapp',
      identifier: '919876543210',
      reason: 'STOP',
      source: 'user_unsubscribe',
      createdAt: '2027-01-01T00:00:00Z',
    },
  ];

  assert.equal(isRecipientSuppressed('email', 'OPTOUT@example.com', suppressions), true);
  assert.equal(isRecipientSuppressed('email', 'active@example.com', suppressions), false);
  assert.equal(isRecipientSuppressed('whatsapp', '+91 98765-43210', suppressions), true);
});

test('CE-04 & CRM-02: Re-importing an unsubscribed contact preserves suppression and deduplicates CSV', () => {
  const existing: Contact[] = [
    {
      id: 'c-1',
      fullName: 'Aarav Dad',
      email: 'optout@example.com',
      phone: '+91 9876543210',
      sourceCheckoutSlug: 'free-starter',
      status: 'lead',
      createdAt: '2027-01-01T00:00:00Z',
    },
  ];
  const suppressions: SuppressionRecord[] = [
    {
      id: 's-1',
      channel: 'email',
      identifier: 'optout@example.com',
      reason: 'user_unsubscribed',
      source: 'user_unsubscribe',
      createdAt: '2027-01-01T00:00:00Z',
    },
  ];

  const csv = [
    'full_name,email,phone',
    'Aarav Dad,optout@example.com,+919876543210',
    'Vikram Dad,vikram@example.com,+919999988888',
    'Duplicate Vikram,vikram@example.com,+919999988888',
    'Bad Row,not-an-email,+91000',
  ].join('\n');

  const rawRows = parseCsvText(csv);
  const preview = stageContactImport({ rawRows, existingContacts: existing, suppressions });

  assert.equal(preview.insertCount, 1);
  assert.equal(preview.updateCount, 1);
  assert.equal(preview.errorCount, 2);
  assert.equal(preview.suppressedPreservedCount, 1);
  assert.equal(preview.rows[0].emailSuppressed, true);
  assert.equal(preview.rows[1].action, 'insert');
});
