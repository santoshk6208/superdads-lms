import assert from 'node:assert/strict';
import test from 'node:test';
import type { Coupon, Entitlement } from '../types/sda.ts';
import {
  applySourceScopedRefund,
  canTransitionOrderStatus,
  tryRedeemCoupon,
} from './commerceRules.ts';

test('CF-01 & CF-08: Order status prevents duplicate paid transition and paid->failed regression', () => {
  assert.equal(canTransitionOrderStatus('pending', 'paid'), true);
  assert.equal(canTransitionOrderStatus('paid', 'paid'), false);
  assert.equal(canTransitionOrderStatus('paid', 'failed'), false);
  assert.equal(canTransitionOrderStatus('paid', 'pending'), false);
  assert.equal(canTransitionOrderStatus('paid', 'refunded'), true);
  assert.equal(canTransitionOrderStatus('refunded', 'paid'), false);
});

test('CF-04: Coupon max_uses allows only remaining slot under contention', () => {
  const coupon: Coupon = {
    id: 'c-1',
    code: 'LASTONE',
    discountType: 'percent',
    discountValue: 50,
    maxUses: 1,
    usedCount: 0,
    isActive: true,
  };

  const first = tryRedeemCoupon(coupon, 'offer-1');
  assert.equal(first.redeemed, true);
  assert.equal(first.nextCoupon.usedCount, 1);

  const second = tryRedeemCoupon(first.nextCoupon, 'offer-1');
  assert.equal(second.redeemed, false);
  assert.equal(second.reason, 'MAX_USES_REACHED');
});

test('CF-06: Full refund revokes only source order grant while preserving other valid grant', () => {
  const entitlements: Entitlement[] = [
    {
      id: 'e-order-1',
      userId: 'u-1',
      courseId: 'course-1',
      offerId: 'offer-1',
      orderId: 'order-1',
      sourceType: 'order',
      sourceId: 'order-1',
      status: 'active',
      grantedAt: '2027-01-01T00:00:00Z',
    },
    {
      id: 'e-admin-2',
      userId: 'u-1',
      courseId: 'course-1',
      offerId: 'offer-2',
      orderId: '',
      sourceType: 'admin',
      sourceId: 'offer-2',
      status: 'active',
      grantedAt: '2027-01-01T00:00:00Z',
    },
  ];

  const res = applySourceScopedRefund({
    orderId: 'order-1',
    userId: 'u-1',
    courseId: 'course-1',
    entitlements,
  });

  assert.equal(res.revokedCount, 1);
  assert.equal(res.stillHasAccess, true);
  assert.equal(res.updatedEntitlements[0].status, 'revoked');
  assert.equal(res.updatedEntitlements[1].status, 'active');
});
