import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeReconciledAnalytics,
  issueCertificateSnapshot,
  rollbackThemeSnapshot,
  toCsvString,
} from './analyticsAndCertRules.ts';

test('PR-05 & PR-06: Reconciled analytics separates gross, refunded, and net revenue over date range and exports CSV', () => {
  const orders = [
    {
      id: 'o1',
      contactId: 'c1',
      offerId: 'off-1',
      paymentPlanId: 'p1',
      amountInr: 5000,
      discountInr: 0,
      finalAmountInr: 5000,
      status: 'paid' as const,
      createdAt: '2027-01-01T10:00:00Z',
    },
    {
      id: 'o2',
      contactId: 'c2',
      offerId: 'off-1',
      paymentPlanId: 'p1',
      amountInr: 2000,
      discountInr: 0,
      finalAmountInr: 2000,
      status: 'refunded' as const,
      createdAt: '2027-01-02T10:00:00Z',
    },
    {
      id: 'o3',
      contactId: 'c3',
      offerId: 'off-1',
      paymentPlanId: 'p1',
      amountInr: 9000,
      discountInr: 0,
      finalAmountInr: 9000,
      status: 'paid' as const,
      createdAt: '2026-12-15T10:00:00Z',
    },
  ];
  const contacts = [
    {
      id: 'c1',
      fullName: 'Dad 1',
      email: 'd1@example.com',
      phone: '9999999991',
      sourceCheckoutSlug: 's1',
      status: 'customer' as const,
      createdAt: '2027-01-01T10:00:00Z',
    },
    {
      id: 'c2',
      fullName: 'Dad 2',
      email: 'd2@example.com',
      phone: '9999999992',
      sourceCheckoutSlug: 's1',
      status: 'lead' as const,
      createdAt: '2027-01-02T10:00:00Z',
    },
  ];

  const summary = computeReconciledAnalytics({
    orders,
    contacts,
    startDate: '2027-01-01',
    endDate: '2027-01-05',
  });

  assert.equal(summary.netRevenueInr, 5000);
  assert.equal(summary.refundedRevenueInr, 2000);
  assert.equal(summary.grossRevenueInr, 7000);
  assert.equal(summary.leadToCustomerPct, 50);

  const csv = toCsvString(['Metric', 'Value'], [['Net Revenue', summary.netRevenueInr]]);
  assert.equal(csv, 'Metric,Value\nNet Revenue,5000');
});

test('CE-14 & LM-06: Certificate issuance is idempotent and preserves immutable course snapshot', () => {
  const first = issueCertificateSnapshot([], {
    userId: 'u1',
    courseId: 'course-1',
    recipientName: 'Arjun',
    courseTitle: 'SuperDads Initiation v1',
    nowIso: '2027-01-02T00:00:00Z',
  });
  assert.equal(first.created, true);
  assert.equal(first.issued.courseTitle, 'SuperDads Initiation v1');

  // Retry with renamed course title must NOT create duplicate or mutate original snapshot
  const second = issueCertificateSnapshot([first.issued], {
    userId: 'u1',
    courseId: 'course-1',
    recipientName: 'Arjun',
    courseTitle: 'SuperDads Initiation v2 (Renamed)',
  });
  assert.equal(second.created, false);
  assert.equal(second.issued.courseTitle, 'SuperDads Initiation v1');
});

test('PR-03: Theme version rollback restores prior snapshot and updates active flag', () => {
  const v1 = {
    id: 'tv-1',
    versionNumber: 1,
    label: 'Classic Blue',
    isPublished: false,
    createdAt: '2027-01-01T00:00:00Z',
    snapshot: {
      id: 'default',
      siteName: 'SuperDads v1',
      tagline: 'Tagline 1',
      logoUrl: '',
      primaryColor: '#2563eb',
      navLinks: [],
    },
  };
  const v2 = {
    id: 'tv-2',
    versionNumber: 2,
    label: 'Amber',
    isPublished: true,
    createdAt: '2027-01-02T00:00:00Z',
    snapshot: {
      id: 'default',
      siteName: 'SuperDads v2',
      tagline: 'Tagline 2',
      logoUrl: '',
      primaryColor: '#d97706',
      navLinks: [],
    },
  };

  const rolled = rollbackThemeSnapshot([v1, v2], 'tv-1');
  assert.ok(rolled);
  assert.equal(rolled.targetSnapshot.siteName, 'SuperDads v1');
  assert.equal(rolled.nextVersions.find((v) => v.id === 'tv-1')?.isPublished, true);
  assert.equal(rolled.nextVersions.find((v) => v.id === 'tv-2')?.isPublished, false);
});
