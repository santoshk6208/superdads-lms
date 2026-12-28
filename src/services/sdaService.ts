import {
  DEFAULT_USER,
  SEED_CHECKOUT_PAGES,
  SEED_CONTACTS,
  SEED_COUPONS,
  SEED_COURSES,
  SEED_ENTITLEMENTS,
  SEED_FLIPBOOKS,
  SEED_MEMBERSHIPS,
  SEED_OFFERS,
  SEED_ORDERS,
  SEED_TIMERS,
} from '../data/sdaSeed';
import type {
  CheckoutPage,
  Contact,
  CountdownTimer,
  Coupon,
  Course,
  Entitlement,
  FlipbookResource,
  LessonProgress,
  Membership,
  Offer,
  Order,
  UserProfile,
} from '../types/sda';

const KEYS = {
  user: 'sda_user_v1',
  courses: 'sda_courses_v1',
  flipbooks: 'sda_flipbooks_v1',
  memberships: 'sda_memberships_v1',
  offers: 'sda_offers_v1',
  coupons: 'sda_coupons_v1',
  timers: 'sda_timers_v1',
  checkoutPages: 'sda_checkout_pages_v1',
  contacts: 'sda_contacts_v1',
  orders: 'sda_orders_v1',
  entitlements: 'sda_entitlements_v1',
  progress: 'sda_progress_v1',
} as const;

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      localStorage.setItem(key, JSON.stringify(fallback));
      return fallback;
    }
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function write<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage errors
  }
}

export const sdaService = {
  getUser: () => read<UserProfile>(KEYS.user, DEFAULT_USER),
  saveUser: (u: UserProfile) => write(KEYS.user, u),

  getCourses: () => read<Course[]>(KEYS.courses, SEED_COURSES),
  getFlipbooks: () => read<FlipbookResource[]>(KEYS.flipbooks, SEED_FLIPBOOKS),
  getMemberships: () => read<Membership[]>(KEYS.memberships, SEED_MEMBERSHIPS),

  getOffers: () => read<Offer[]>(KEYS.offers, SEED_OFFERS),
  saveOffers: (v: Offer[]) => write(KEYS.offers, v),

  getCoupons: () => read<Coupon[]>(KEYS.coupons, SEED_COUPONS),
  saveCoupons: (v: Coupon[]) => write(KEYS.coupons, v),

  getTimers: () => read<CountdownTimer[]>(KEYS.timers, SEED_TIMERS),

  getCheckoutPages: () => read<CheckoutPage[]>(KEYS.checkoutPages, SEED_CHECKOUT_PAGES),
  saveCheckoutPages: (v: CheckoutPage[]) => write(KEYS.checkoutPages, v),

  getContacts: () => read<Contact[]>(KEYS.contacts, SEED_CONTACTS),
  saveContacts: (v: Contact[]) => write(KEYS.contacts, v),

  getOrders: () => read<Order[]>(KEYS.orders, SEED_ORDERS),
  saveOrders: (v: Order[]) => write(KEYS.orders, v),

  getEntitlements: () => read<Entitlement[]>(KEYS.entitlements, SEED_ENTITLEMENTS),
  saveEntitlements: (v: Entitlement[]) => write(KEYS.entitlements, v),

  getProgress: () => read<Record<string, LessonProgress>>(KEYS.progress, {}),
  saveProgress: (v: Record<string, LessonProgress>) => write(KEYS.progress, v),

  resolveOfferCourseIds(offer: Offer, memberships: Membership[]): string[] {
    const set = new Set<string>(offer.courseIds);
    for (const memId of offer.membershipIds) {
      const mem = memberships.find((m) => m.id === memId);
      if (mem) {
        mem.courseIds.forEach((cid) => set.add(cid));
      }
    }
    return Array.from(set);
  },

  validateCoupon(
    code: string,
    offerId: string,
    baseAmountInr: number
  ): { valid: boolean; discountInr: number; message: string } {
    const normalized = code.trim().toUpperCase();
    if (!normalized) return { valid: false, discountInr: 0, message: '' };

    const coupons = this.getCoupons();
    const coupon = coupons.find((c) => c.code === normalized && c.isActive);
    if (!coupon) {
      return { valid: false, discountInr: 0, message: 'Invalid coupon. Try SDA20 or WELCOME1500.' };
    }
    if (coupon.offerId && coupon.offerId !== offerId) {
      return { valid: false, discountInr: 0, message: 'Coupon is not valid for this offer.' };
    }
    if (coupon.expiresAt && new Date(coupon.expiresAt) <= new Date()) {
      return { valid: false, discountInr: 0, message: 'This coupon has expired.' };
    }
    if (coupon.maxUses && coupon.usedCount >= coupon.maxUses) {
      return { valid: false, discountInr: 0, message: 'Coupon usage limit reached.' };
    }

    const discountInr =
      coupon.discountType === 'percent'
        ? Math.round((baseAmountInr * coupon.discountValue) / 100)
        : Math.min(baseAmountInr, coupon.discountValue);

    return {
      valid: true,
      discountInr,
      message:
        coupon.discountType === 'percent'
          ? `${coupon.discountValue}% off applied`
          : `₹${coupon.discountValue.toLocaleString('en-IN')} off applied`,
    };
  },
};
