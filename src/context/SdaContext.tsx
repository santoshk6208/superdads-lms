import { createContext, useContext, useState, type ReactNode } from 'react';
import { sdaService } from '../services/sdaService';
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

interface SdaContextValue {
  user: UserProfile;
  courses: Course[];
  flipbooks: FlipbookResource[];
  memberships: Membership[];
  offers: Offer[];
  coupons: Coupon[];
  timers: CountdownTimer[];
  checkoutPages: CheckoutPage[];
  contacts: Contact[];
  orders: Order[];
  entitlements: Entitlement[];
  progress: Record<string, LessonProgress>;
  hasCourseAccess: (courseId: string) => boolean;
  getCourseProgress: (courseId: string) => { completed: number; total: number; percent: number };
  toggleLessonComplete: (lessonId: string) => void;
  captureLead: (input: {
    fullName: string;
    email: string;
    phone: string;
    sourceCheckoutSlug: string;
  }) => Contact;
  createPendingOrder: (input: {
    contactId: string;
    offerId: string;
    paymentPlanId: string;
    checkoutPageId?: string;
    couponCode?: string;
  }) => Order;
  confirmOrderAndGrantEntitlements: (orderId: string, razorpayPaymentId?: string) => Order | null;
  refundOrderAndRevoke: (orderId: string) => void;
  syncCourseAccess: () => { restoredCount: number };
  addOffer: (offer: Offer) => void;
  addCheckoutPage: (page: CheckoutPage) => void;
  addCoupon: (coupon: Coupon) => void;
}

const SdaContext = createContext<SdaContextValue | null>(null);

export function SdaProvider({ children }: { children: ReactNode }) {
  const [user] = useState<UserProfile>(() => sdaService.getUser());
  const [courses] = useState<Course[]>(() => sdaService.getCourses());
  const [flipbooks] = useState<FlipbookResource[]>(() => sdaService.getFlipbooks());
  const [memberships] = useState<Membership[]>(() => sdaService.getMemberships());
  const [offers, setOffers] = useState<Offer[]>(() => sdaService.getOffers());
  const [coupons, setCoupons] = useState<Coupon[]>(() => sdaService.getCoupons());
  const [timers] = useState<CountdownTimer[]>(() => sdaService.getTimers());
  const [checkoutPages, setCheckoutPages] = useState<CheckoutPage[]>(() =>
    sdaService.getCheckoutPages()
  );
  const [contacts, setContacts] = useState<Contact[]>(() => sdaService.getContacts());
  const [orders, setOrders] = useState<Order[]>(() => sdaService.getOrders());
  const [entitlements, setEntitlements] = useState<Entitlement[]>(() =>
    sdaService.getEntitlements()
  );
  const [progress, setProgress] = useState<Record<string, LessonProgress>>(() =>
    sdaService.getProgress()
  );

  const hasCourseAccess = (courseId: string) =>
    entitlements.some(
      (e) => e.userId === user.id && e.courseId === courseId && e.status === 'active'
    );

  const getCourseProgress = (courseId: string) => {
    const course = courses.find((c) => c.id === courseId);
    if (!course) return { completed: 0, total: 0, percent: 0 };
    const lessons = course.modules.flatMap((m) => m.lessons);
    const total = lessons.length;
    const completed = lessons.filter((l) => progress[l.id]?.completed).length;
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { completed, total, percent };
  };

  const toggleLessonComplete = (lessonId: string) => {
    setProgress((prev) => {
      const current = prev[lessonId];
      const next: Record<string, LessonProgress> = {
        ...prev,
        [lessonId]: {
          lessonId,
          completed: !current?.completed,
          watchedSeconds: current?.watchedSeconds ?? 0,
        },
      };
      sdaService.saveProgress(next);
      return next;
    });
  };

  const captureLead = (input: {
    fullName: string;
    email: string;
    phone: string;
    sourceCheckoutSlug: string;
  }): Contact => {
    const normalizedEmail = input.email.trim().toLowerCase();
    const existing = contacts.find((c) => c.email === normalizedEmail);
    if (existing) {
      const updated = contacts.map((c) =>
        c.id === existing.id
          ? {
              ...c,
              fullName: input.fullName.trim(),
              phone: input.phone.trim(),
              sourceCheckoutSlug: input.sourceCheckoutSlug,
            }
          : c
      );
      setContacts(updated);
      sdaService.saveContacts(updated);
      return updated.find((c) => c.id === existing.id)!;
    }

    const created: Contact = {
      id: `cnt-${Date.now()}`,
      fullName: input.fullName.trim(),
      email: normalizedEmail,
      phone: input.phone.trim(),
      sourceCheckoutSlug: input.sourceCheckoutSlug,
      status: 'lead',
      createdAt: new Date().toISOString(),
    };
    const next = [created, ...contacts];
    setContacts(next);
    sdaService.saveContacts(next);
    return created;
  };

  const createPendingOrder = (input: {
    contactId: string;
    offerId: string;
    paymentPlanId: string;
    checkoutPageId?: string;
    couponCode?: string;
  }): Order => {
    const offer = offers.find((o) => o.id === input.offerId)!;
    const plan = offer.paymentPlans.find((p) => p.id === input.paymentPlanId)!;
    const couponCheck = input.couponCode
      ? sdaService.validateCoupon(input.couponCode, offer.id, plan.amountInr)
      : { valid: false, discountInr: 0, message: '' };

    const discountInr = couponCheck.valid ? couponCheck.discountInr : 0;
    const finalAmountInr = Math.max(0, plan.amountInr - discountInr);

    const newOrder: Order = {
      id: `ord-${Date.now()}`,
      contactId: input.contactId,
      userId: user.id,
      offerId: offer.id,
      paymentPlanId: plan.id,
      checkoutPageId: input.checkoutPageId,
      couponCode: couponCheck.valid ? input.couponCode?.trim().toUpperCase() : undefined,
      baseAmountInr: plan.amountInr,
      discountInr,
      finalAmountInr,
      status: 'pending',
      razorpayOrderId:
        finalAmountInr > 0 && plan.planType === 'one_time'
          ? `order_Rzp${Date.now().toString().slice(-6)}`
          : undefined,
      razorpaySubscriptionId:
        finalAmountInr > 0 && plan.planType === 'emi_subscription'
          ? `sub_Rzp${Date.now().toString().slice(-6)}`
          : undefined,
      receiptId: `SDA-${Date.now().toString().slice(-5)}`,
      createdAt: new Date().toISOString(),
    };

    const nextOrders = [newOrder, ...orders];
    setOrders(nextOrders);
    sdaService.saveOrders(nextOrders);
    return newOrder;
  };

  const confirmOrderAndGrantEntitlements = (
    orderId: string,
    razorpayPaymentId?: string
  ): Order | null => {
    const latestOrders = sdaService.getOrders();
    const order = latestOrders.find((o) => o.id === orderId);
    if (!order) return null;

    const paidOrder: Order = {
      ...order,
      status: 'paid',
      razorpayPaymentId:
        razorpayPaymentId ??
        (order.finalAmountInr > 0 ? `pay_${Date.now().toString().slice(-8)}` : undefined),
    };

    const nextOrders = latestOrders.map((o) => (o.id === orderId ? paidOrder : o));
    setOrders(nextOrders);
    sdaService.saveOrders(nextOrders);

    // Promote contact to customer
    const latestContacts = sdaService.getContacts();
    const nextContacts = latestContacts.map((c) =>
      c.id === order.contactId ? { ...c, status: 'customer' as const } : c
    );
    setContacts(nextContacts);
    sdaService.saveContacts(nextContacts);

    // Grant entitlements idempotently for all courses in the Offer/Memberships
    const offer = offers.find((o) => o.id === order.offerId);
    if (offer) {
      const courseIds = sdaService.resolveOfferCourseIds(offer, memberships);
      let nextEnt = [...sdaService.getEntitlements()];
      for (const cid of courseIds) {
        const existingIdx = nextEnt.findIndex(
          (e) => e.userId === order.userId && e.courseId === cid
        );
        if (existingIdx >= 0) {
          nextEnt[existingIdx] = {
            ...nextEnt[existingIdx],
            status: 'active',
            orderId: paidOrder.id,
            offerId: offer.id,
            revokedAt: undefined,
          };
        } else {
          nextEnt.push({
            id: `ent-${Date.now()}-${cid}`,
            userId: order.userId,
            courseId: cid,
            offerId: offer.id,
            orderId: paidOrder.id,
            status: 'active',
            grantedAt: new Date().toISOString(),
          });
        }
      }
      setEntitlements(nextEnt);
      sdaService.saveEntitlements(nextEnt);
    }

    return paidOrder;
  };

  const refundOrderAndRevoke = (orderId: string) => {
    const nextOrders = orders.map((o) =>
      o.id === orderId ? { ...o, status: 'refunded' as const } : o
    );
    setOrders(nextOrders);
    sdaService.saveOrders(nextOrders);

    const nextEnt = entitlements.map((e) =>
      e.orderId === orderId
        ? { ...e, status: 'revoked' as const, revokedAt: new Date().toISOString() }
        : e
    );
    setEntitlements(nextEnt);
    sdaService.saveEntitlements(nextEnt);
  };

  const syncCourseAccess = () => {
    let restoredCount = 0;
    const paidOrders = orders.filter((o) => o.userId === user.id && o.status === 'paid');
    let nextEnt = [...entitlements];

    for (const order of paidOrders) {
      const offer = offers.find((o) => o.id === order.offerId);
      if (!offer) continue;
      const courseIds = sdaService.resolveOfferCourseIds(offer, memberships);
      for (const cid of courseIds) {
        const existing = nextEnt.find((e) => e.userId === user.id && e.courseId === cid);
        if (!existing || existing.status !== 'active') {
          restoredCount++;
          if (existing) {
            nextEnt = nextEnt.map((e) =>
              e.id === existing.id ? { ...e, status: 'active' as const, revokedAt: undefined } : e
            );
          } else {
            nextEnt.push({
              id: `ent-sync-${Date.now()}-${cid}`,
              userId: user.id,
              courseId: cid,
              offerId: offer.id,
              orderId: order.id,
              status: 'active',
              grantedAt: new Date().toISOString(),
            });
          }
        }
      }
    }

    setEntitlements(nextEnt);
    sdaService.saveEntitlements(nextEnt);
    return { restoredCount };
  };

  const addOffer = (offer: Offer) => {
    const next = [offer, ...offers];
    setOffers(next);
    sdaService.saveOffers(next);
  };

  const addCheckoutPage = (page: CheckoutPage) => {
    const next = [page, ...checkoutPages];
    setCheckoutPages(next);
    sdaService.saveCheckoutPages(next);
  };

  const addCoupon = (coupon: Coupon) => {
    const next = [coupon, ...coupons];
    setCoupons(next);
    sdaService.saveCoupons(next);
  };

  return (
    <SdaContext.Provider
      value={{
        user,
        courses,
        flipbooks,
        memberships,
        offers,
        coupons,
        timers,
        checkoutPages,
        contacts,
        orders,
        entitlements,
        progress,
        hasCourseAccess,
        getCourseProgress,
        toggleLessonComplete,
        captureLead,
        createPendingOrder,
        confirmOrderAndGrantEntitlements,
        refundOrderAndRevoke,
        syncCourseAccess,
        addOffer,
        addCheckoutPage,
        addCoupon,
      }}
    >
      {children}
    </SdaContext.Provider>
  );
}

export function useSda() {
  const ctx = useContext(SdaContext);
  if (!ctx) throw new Error('useSda must be used within SdaProvider');
  return ctx;
}
