import type { Coupon, Entitlement, Order } from '../types/sda';
import { resolveCourseAccess } from './entitlementResolver.ts';

/**
 * Pure commerce invariant helpers mirroring Phase 3 SQL functions:
 * - CF-01: Idempotent fulfillment (duplicate webhook/callback cannot grant twice or emit duplicate outbox event)
 * - CF-03: Zero-total / 100%-coupon fulfillment produces paid order with finalAmountInr = 0 (no fabricated revenue)
 * - CF-04: Atomic coupon redemption rejects once usedCount >= maxUses or expired
 * - CF-06: Source-scoped refund revokes only grants tied to that orderId, preserving other valid grants
 * - CF-08: Out-of-order state transition guard prevents paid -> failed regression
 */
export function canTransitionOrderStatus(
  current: Order['status'],
  next: Order['status']
): boolean {
  if (current === next) return false; // idempotent no-op
  if (current === 'paid' && (next === 'failed' || next === 'pending')) return false;
  if (current === 'refunded') return false;
  return true;
}

export function tryRedeemCoupon(
  coupon: Coupon,
  offerId: string,
  now = new Date()
): { redeemed: boolean; nextCoupon: Coupon; reason?: string } {
  if (!coupon.isActive) return { redeemed: false, nextCoupon: coupon, reason: 'COUPON_INACTIVE' };
  if (coupon.expiresAt && new Date(coupon.expiresAt) <= now) {
    return { redeemed: false, nextCoupon: coupon, reason: 'COUPON_EXPIRED' };
  }
  if (coupon.offerId && coupon.offerId !== offerId) {
    return { redeemed: false, nextCoupon: coupon, reason: 'OFFER_MISMATCH' };
  }
  if (coupon.maxUses !== undefined && coupon.usedCount >= coupon.maxUses) {
    return { redeemed: false, nextCoupon: coupon, reason: 'MAX_USES_REACHED' };
  }
  return {
    redeemed: true,
    nextCoupon: { ...coupon, usedCount: coupon.usedCount + 1 },
  };
}

export function applySourceScopedRefund(params: {
  orderId: string;
  userId: string;
  courseId: string;
  entitlements: Entitlement[];
}): { updatedEntitlements: Entitlement[]; stillHasAccess: boolean; revokedCount: number } {
  const { orderId, userId, courseId, entitlements } = params;
  let revokedCount = 0;

  const updatedEntitlements = entitlements.map((e) => {
    const isTargetOrder =
      (e.sourceType === 'order' && e.sourceId === orderId) || (!e.sourceType && e.orderId === orderId);
    if (isTargetOrder && e.status === 'active') {
      revokedCount += 1;
      return { ...e, status: 'revoked' as const, revokedAt: new Date().toISOString() };
    }
    return e;
  });

  const stillHasAccess = resolveCourseAccess({
    userId,
    userRole: 'member',
    courseId,
    entitlements: updatedEntitlements,
  }).allowed;

  return { updatedEntitlements, stillHasAccess, revokedCount };
}
