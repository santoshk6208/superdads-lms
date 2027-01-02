import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateReferralBalances,
  createCommissionsForPaidOrder,
  reverseCommissionsForOrder,
  scopeReferralViewForUser,
  validateAndCreatePayoutRequest,
  type TraceableCommission,
} from './referralRules.ts';

const AFF_A = {
  userId: 'user-a',
  referralCode: 'ARJUN20',
  tier1RatePct: 20,
  tier2RatePct: 5,
  parentReferralCode: 'MENTORB',
  upiOrBank: 'arjun@okicici',
};

const AFF_B = {
  userId: 'user-b',
  referralCode: 'MENTORB',
  tier1RatePct: 20,
  tier2RatePct: 5,
  upiOrBank: 'mentor@okicici',
};

const PAID_ORDER = {
  id: 'ord-100',
  contactId: 'cnt-100',
  userId: 'buyer-1',
  offerId: 'off-gold',
  paymentPlanId: 'plan-1',
  baseAmountInr: 10000,
  discountInr: 0,
  finalAmountInr: 10000,
  status: 'paid' as const,
  razorpayPaymentId: 'pay_rzp_100',
  receiptId: 'SDA-100',
  createdAt: '2027-01-02T00:00:00Z',
};

const CONTACT_100 = {
  id: 'cnt-100',
  fullName: 'Vikram Buyer',
  email: 'vikram@example.com',
  phone: '+919999999999',
  sourceCheckoutSlug: 'alliance-gold',
  referredByCode: 'ARJUN20',
  status: 'customer' as const,
  createdAt: '2027-01-02T00:00:00Z',
};

test('Module 2: Member with no referrals has empty profile and zero balances', () => {
  const scoped = scopeReferralViewForUser({
    userId: 'user-no-ref',
    affiliates: [AFF_A, AFF_B],
    commissions: [],
    payouts: [],
  });
  assert.equal(scoped.affiliate.referralCode, '');
  assert.equal(scoped.commissions.length, 0);
  const bal = calculateReferralBalances({
    commissions: scoped.commissions,
    payouts: scoped.payouts,
  });
  assert.equal(bal.approvedInr, 0);
  assert.equal(bal.availableToWithdrawInr, 0);
});

test('Module 2: Verified qualifying referral creates traceable Tier 1 & Tier 2 commissions and ignores duplicate payment event', () => {
  const created = createCommissionsForPaidOrder({
    order: PAID_ORDER,
    contact: CONTACT_100,
    affiliates: [AFF_A, AFF_B],
    existingCommissions: [],
    paymentId: 'pay_rzp_100',
  });
  assert.equal(created.length, 2);
  assert.equal(created[0].affiliateCode, 'ARJUN20');
  assert.equal(created[0].amountInr, 2000);
  assert.equal(created[0].sourcePaymentId, 'pay_rzp_100');
  assert.equal(created[0].commissionRatePct, 20);
  assert.equal(created[1].affiliateCode, 'MENTORB');
  assert.equal(created[1].amountInr, 500);

  // Duplicate payment event must NOT create duplicate commissions
  const duplicate = createCommissionsForPaidOrder({
    order: PAID_ORDER,
    contact: CONTACT_100,
    affiliates: [AFF_A, AFF_B],
    existingCommissions: created,
    paymentId: 'pay_rzp_100',
  });
  assert.equal(duplicate.length, 0);
});

test('Module 2: Refunded qualifying order claws back commissions and zeros available balance', () => {
  const created = createCommissionsForPaidOrder({
    order: PAID_ORDER,
    contact: CONTACT_100,
    affiliates: [AFF_A, AFF_B],
    existingCommissions: [],
  });
  const reversed = reverseCommissionsForOrder({
    orderId: 'ord-100',
    existingCommissions: created,
  });
  assert.equal(reversed[0].status, 'clawed_back');
  assert.ok(reversed[0].reversedAt);

  const scopedA = scopeReferralViewForUser({
    userId: 'user-a',
    affiliates: [AFF_A, AFF_B],
    commissions: reversed,
    payouts: [],
  });
  const balA = calculateReferralBalances({
    commissions: scopedA.commissions,
    payouts: scopedA.payouts,
  });
  assert.equal(balA.approvedInr, 0);
  assert.equal(balA.clawedBackInr, 2000);
  assert.equal(balA.availableToWithdrawInr, 0);
});

test('Module 2: Two different affiliates only see their own referral records', () => {
  const allComms: TraceableCommission[] = createCommissionsForPaidOrder({
    order: PAID_ORDER,
    contact: CONTACT_100,
    affiliates: [AFF_A, AFF_B],
    existingCommissions: [],
  });

  const viewA = scopeReferralViewForUser({
    userId: 'user-a',
    affiliates: [AFF_A, AFF_B],
    commissions: allComms,
    payouts: [],
  });
  const viewB = scopeReferralViewForUser({
    userId: 'user-b',
    affiliates: [AFF_A, AFF_B],
    commissions: allComms,
    payouts: [],
  });

  assert.equal(viewA.commissions.length, 1);
  assert.equal(viewA.commissions[0].affiliateCode, 'ARJUN20');
  assert.equal(viewB.commissions.length, 1);
  assert.equal(viewB.commissions[0].affiliateCode, 'MENTORB');
});

test('Module 2: Prevents repeated payout requests, over-withdrawal, and disabled payout requests', () => {
  const comms = createCommissionsForPaidOrder({
    order: PAID_ORDER,
    contact: CONTACT_100,
    affiliates: [AFF_A],
    existingCommissions: [],
  });

  // 1. Disabled workflow blocks request
  const disabledRes = validateAndCreatePayoutRequest({
    affiliate: AFF_A,
    requestedAmountInr: 2000,
    commissions: comms,
    payouts: [],
    payoutWorkflowEnabled: false,
  });
  assert.equal(disabledRes.ok, false);

  // 2. Enabled workflow: over-withdrawal rejected
  const overRes = validateAndCreatePayoutRequest({
    affiliate: AFF_A,
    requestedAmountInr: 2500,
    commissions: comms,
    payouts: [],
    payoutWorkflowEnabled: true,
  });
  assert.equal(overRes.ok, false);

  // 3. Enabled workflow: valid request succeeds
  const firstRes = validateAndCreatePayoutRequest({
    affiliate: AFF_A,
    requestedAmountInr: 2000,
    commissions: comms,
    payouts: [],
    payoutWorkflowEnabled: true,
  });
  assert.equal(firstRes.ok, true);
  assert.ok(firstRes.request);

  // 4. Repeated payout request against same balance while pending is rejected
  const secondRes = validateAndCreatePayoutRequest({
    affiliate: AFF_A,
    requestedAmountInr: 2000,
    commissions: comms,
    payouts: [firstRes.request!],
    payoutWorkflowEnabled: true,
  });
  assert.equal(secondRes.ok, false);
});
