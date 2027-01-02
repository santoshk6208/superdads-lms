import type { AffiliateProfile, CommissionEntry, Contact, Order, PayoutRequest } from '../types/sda';

export const EMPTY_AFFILIATE: AffiliateProfile = {
  userId: '',
  referralCode: '',
  tier1RatePct: 20,
  tier2RatePct: 5,
  upiOrBank: '',
};

export interface TraceableCommission extends CommissionEntry {
  affiliateUserId?: string;
  sourcePaymentId?: string;
  commissionRatePct?: number;
  reversedAt?: string;
}

export interface ReferralBalances {
  pendingInr: number;
  approvedInr: number;
  paidInr: number;
  clawedBackInr: number;
  requestedPayoutsInr: number;
  processedPayoutsInr: number;
  availableToWithdrawInr: number;
}

/**
 * Computes separated pending, approved, paid, clawed-back, and available balances
 * strictly from ledger & payout records rather than independent display numbers.
 */
export function calculateReferralBalances(params: {
  commissions: CommissionEntry[];
  payouts: PayoutRequest[];
}): ReferralBalances {
  const { commissions, payouts } = params;
  const pendingInr = commissions
    .filter((c) => c.status === 'pending')
    .reduce((acc, c) => acc + c.amountInr, 0);
  const approvedInr = commissions
    .filter((c) => c.status === 'approved')
    .reduce((acc, c) => acc + c.amountInr, 0);
  const paidInr = commissions
    .filter((c) => c.status === 'paid')
    .reduce((acc, c) => acc + c.amountInr, 0);
  const clawedBackInr = commissions
    .filter((c) => c.status === 'clawed_back')
    .reduce((acc, c) => acc + c.amountInr, 0);

  const requestedPayoutsInr = payouts
    .filter((p) => p.status === 'requested')
    .reduce((acc, p) => acc + p.amountInr, 0);
  const processedPayoutsInr = payouts
    .filter((p) => p.status === 'processed')
    .reduce((acc, p) => acc + p.amountInr, 0);

  const availableToWithdrawInr = Math.max(
    0,
    approvedInr - requestedPayoutsInr - processedPayoutsInr
  );

  return {
    pendingInr,
    approvedInr,
    paidInr,
    clawedBackInr,
    requestedPayoutsInr,
    processedPayoutsInr,
    availableToWithdrawInr,
  };
}

/**
 * Idempotently creates traceable Tier 1 / Tier 2 commissions for a paid order.
 * Duplicate payment events for the same (affiliateCode, orderId, tier) are ignored.
 */
export function createCommissionsForPaidOrder(params: {
  order: Order;
  contact?: Contact;
  affiliates: AffiliateProfile[];
  existingCommissions: TraceableCommission[];
  paymentId?: string;
  nowIso?: string;
}): TraceableCommission[] {
  const {
    order,
    contact,
    affiliates,
    existingCommissions,
    paymentId,
    nowIso = new Date().toISOString(),
  } = params;

  if (order.status !== 'paid' || order.finalAmountInr <= 0) {
    return [];
  }

  const refCode = contact?.referredByCode?.trim().toUpperCase();
  if (!refCode) return [];

  const t1 = affiliates.find((a) => a.referralCode.toUpperCase() === refCode);
  if (!t1 || (order.userId && t1.userId === order.userId)) return [];

  const created: TraceableCommission[] = [];
  const hasExisting = (code: string, tier: 1 | 2) =>
    existingCommissions.some(
      (c) => c.affiliateCode === code && c.orderId === order.id && c.tier === tier
    );

  const t1Amount = Math.round((order.finalAmountInr * t1.tier1RatePct) / 100);
  if (t1Amount > 0 && !hasExisting(t1.referralCode, 1)) {
    created.push({
      id: `com-${order.id}-t1`,
      affiliateUserId: t1.userId,
      affiliateCode: t1.referralCode,
      orderId: order.id,
      receiptId: order.receiptId,
      buyerName: contact?.fullName || 'Customer',
      tier: 1,
      amountInr: t1Amount,
      status: 'approved',
      sourcePaymentId: paymentId ?? order.razorpayPaymentId,
      commissionRatePct: t1.tier1RatePct,
      createdAt: nowIso,
    });
  }

  if (t1.parentReferralCode) {
    const t2 = affiliates.find(
      (a) => a.referralCode.toUpperCase() === t1.parentReferralCode?.toUpperCase()
    );
    if (t2 && (!order.userId || t2.userId !== order.userId)) {
      const t2Amount = Math.round((order.finalAmountInr * t2.tier2RatePct) / 100);
      if (t2Amount > 0 && !hasExisting(t2.referralCode, 2)) {
        created.push({
          id: `com-${order.id}-t2`,
          affiliateUserId: t2.userId,
          affiliateCode: t2.referralCode,
          orderId: order.id,
          receiptId: order.receiptId,
          buyerName: `${contact?.fullName || 'Customer'} (Tier 2 Mirror)`,
          tier: 2,
          amountInr: t2Amount,
          status: 'approved',
          sourcePaymentId: paymentId ?? order.razorpayPaymentId,
          commissionRatePct: t2.tier2RatePct,
          createdAt: nowIso,
        });
      }
    }
  }

  return created;
}

/**
 * Claws back pending/approved commissions when a qualifying order is refunded or canceled.
 */
export function reverseCommissionsForOrder(params: {
  orderId: string;
  existingCommissions: TraceableCommission[];
  nowIso?: string;
}): TraceableCommission[] {
  const { orderId, existingCommissions, nowIso = new Date().toISOString() } = params;
  return existingCommissions.map((c) => {
    if (c.orderId === orderId && (c.status === 'pending' || c.status === 'approved')) {
      return { ...c, status: 'clawed_back', reversedAt: nowIso };
    }
    return c;
  });
}

/**
 * Validates and creates a payout request, preventing duplicate pending requests,
 * over-withdrawal, missing destination, or disabled payout workflows.
 */
export function validateAndCreatePayoutRequest(params: {
  affiliate: AffiliateProfile;
  requestedAmountInr: number;
  commissions: CommissionEntry[];
  payouts: PayoutRequest[];
  payoutWorkflowEnabled: boolean;
  nowIso?: string;
}): { ok: boolean; error?: string; request?: PayoutRequest } {
  const {
    affiliate,
    requestedAmountInr,
    commissions,
    payouts,
    payoutWorkflowEnabled,
    nowIso = new Date().toISOString(),
  } = params;

  if (!payoutWorkflowEnabled) {
    return {
      ok: false,
      error: 'Automated payout requests are currently disabled until payout processing is enabled.',
    };
  }
  if (!affiliate.userId || !affiliate.referralCode) {
    return { ok: false, error: 'No verified affiliate profile found.' };
  }
  if (!affiliate.upiOrBank?.trim()) {
    return { ok: false, error: 'Payout destination (UPI/Bank) is not configured.' };
  }
  if (!Number.isFinite(requestedAmountInr) || requestedAmountInr <= 0) {
    return { ok: false, error: 'Payout amount must be greater than zero.' };
  }

  const myCommissions = commissions.filter((c) => c.affiliateCode === affiliate.referralCode);
  const myPayouts = payouts.filter((p) => p.affiliateCode === affiliate.referralCode);

  if (myPayouts.some((p) => p.status === 'requested')) {
    return { ok: false, error: 'A payout request is already pending.' };
  }

  const balances = calculateReferralBalances({
    commissions: myCommissions,
    payouts: myPayouts,
  });

  if (requestedAmountInr > balances.availableToWithdrawInr) {
    return {
      ok: false,
      error: `Requested ₹${requestedAmountInr} exceeds available balance ₹${balances.availableToWithdrawInr}.`,
    };
  }

  return {
    ok: true,
    request: {
      id: `payreq-${Date.now()}`,
      affiliateCode: affiliate.referralCode,
      amountInr: requestedAmountInr,
      upiOrBank: affiliate.upiOrBank,
      status: 'requested',
      createdAt: nowIso,
    },
  };
}

/**
 * Enforces affiliate ownership: a member only sees their own profile, commissions, and payouts.
 */
export function scopeReferralViewForUser(params: {
  userId: string;
  affiliates: AffiliateProfile[];
  commissions: TraceableCommission[];
  payouts: PayoutRequest[];
}): {
  affiliate: AffiliateProfile;
  commissions: TraceableCommission[];
  payouts: PayoutRequest[];
} {
  const { userId, affiliates, commissions, payouts } = params;
  const ownAffiliate = affiliates.find((a) => a.userId === userId) ?? EMPTY_AFFILIATE;
  if (!ownAffiliate.referralCode) {
    return { affiliate: EMPTY_AFFILIATE, commissions: [], payouts: [] };
  }
  return {
    affiliate: ownAffiliate,
    commissions: commissions.filter(
      (c) => c.affiliateUserId === userId || c.affiliateCode === ownAffiliate.referralCode
    ),
    payouts: payouts.filter((p) => p.affiliateCode === ownAffiliate.referralCode),
  };
}
