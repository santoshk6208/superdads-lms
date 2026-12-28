import { createContext, useContext, useState, type ReactNode } from 'react';
import { sdaService } from '../services/sdaService';
import type {
  AffiliateProfile,
  AssignmentSubmission,
  AutomationRule,
  Badge,
  Broadcast,
  Certificate,
  CheckoutPage,
  CommissionEntry,
  CommunityPost,
  Contact,
  CountdownTimer,
  Coupon,
  Course,
  Entitlement,
  FlipbookResource,
  LeaderboardEntry,
  LessonProgress,
  LiveEvent,
  Membership,
  Offer,
  Order,
  PayoutRequest,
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
  // Phase 2 & 3
  affiliate: AffiliateProfile;
  commissions: CommissionEntry[];
  payouts: PayoutRequest[];
  posts: CommunityPost[];
  events: LiveEvent[];
  assignments: Record<string, AssignmentSubmission>;
  certificates: Certificate[];
  badges: Badge[];
  leaderboard: LeaderboardEntry[];
  automations: AutomationRule[];
  broadcasts: Broadcast[];
  // Methods
  hasCourseAccess: (courseId: string) => boolean;
  getCourseProgress: (courseId: string) => { completed: number; total: number; percent: number };
  toggleLessonComplete: (lessonId: string) => void;
  captureLead: (input: {
    fullName: string;
    email: string;
    phone: string;
    sourceCheckoutSlug: string;
    referredByCode?: string;
  }) => Contact;
  createPendingOrder: (input: {
    contactId: string;
    offerId: string;
    paymentPlanId: string;
    checkoutPageId?: string;
    couponCode?: string;
    referredByCode?: string;
  }) => Order;
  confirmOrderAndGrantEntitlements: (orderId: string, razorpayPaymentId?: string) => Order | null;
  refundOrderAndRevoke: (orderId: string) => void;
  syncCourseAccess: () => { restoredCount: number };
  addOffer: (offer: Offer) => void;
  addCheckoutPage: (page: CheckoutPage) => void;
  addCoupon: (coupon: Coupon) => void;
  // Phase 2 & 3 actions
  requestPayout: (amountInr: number) => void;
  addCommunityPost: (input: { spaceSlug: CommunityPost['spaceSlug']; title: string; body: string }) => void;
  toggleLikePost: (postId: string) => void;
  addCommentToPost: (postId: string, body: string) => void;
  toggleEventRsvp: (eventId: string) => void;
  submitAssignment: (lessonId: string, responseText: string) => void;
  toggleAutomation: (ruleId: string) => void;
  sendBroadcast: (input: Omit<Broadcast, 'id' | 'sentAt'>) => void;
  toggleMarketingUnsubscribe: () => void;
}

const SdaContext = createContext<SdaContextValue | null>(null);

export function SdaProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile>(() => sdaService.getUser());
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

  // Phase 2 & 3 state
  const [affiliate] = useState<AffiliateProfile>(() => sdaService.getAffiliate());
  const [commissions, setCommissions] = useState<CommissionEntry[]>(() =>
    sdaService.getCommissions()
  );
  const [payouts, setPayouts] = useState<PayoutRequest[]>(() => sdaService.getPayouts());
  const [posts, setPosts] = useState<CommunityPost[]>(() => sdaService.getPosts());
  const [events, setEvents] = useState<LiveEvent[]>(() => sdaService.getEvents());
  const [assignments, setAssignments] = useState<Record<string, AssignmentSubmission>>(() =>
    sdaService.getAssignments()
  );
  const [certificates, setCertificates] = useState<Certificate[]>(() =>
    sdaService.getCertificates()
  );
  const [badges, setBadges] = useState<Badge[]>(() => sdaService.getBadges());
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(() =>
    sdaService.getLeaderboard()
  );
  const [automations, setAutomations] = useState<AutomationRule[]>(() =>
    sdaService.getAutomations()
  );
  const [broadcasts, setBroadcasts] = useState<Broadcast[]>(() => sdaService.getBroadcasts());

  const awardPoints = (delta: number, unlockBadgeId?: string) => {
    const latestUser = sdaService.getUser();
    const updatedUser = { ...latestUser, points: Math.max(0, latestUser.points + delta) };
    setUser(updatedUser);
    sdaService.saveUser(updatedUser);

    const nextLb = sdaService
      .getLeaderboard()
      .map((entry) => (entry.isMe ? { ...entry, points: updatedUser.points } : entry))
      .sort((a, b) => b.points - a.points);
    setLeaderboard(nextLb);
    sdaService.saveLeaderboard(nextLb);

    if (unlockBadgeId) {
      const nextBadges = sdaService
        .getBadges()
        .map((b) => (b.id === unlockBadgeId ? { ...b, earned: true } : b));
      setBadges(nextBadges);
      sdaService.saveBadges(nextBadges);
    }
  };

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
    const latest = sdaService.getProgress();
    const current = latest[lessonId];
    const nowCompleted = !current?.completed;
    const next: Record<string, LessonProgress> = {
      ...latest,
      [lessonId]: {
        lessonId,
        completed: nowCompleted,
        watchedSeconds: current?.watchedSeconds ?? 0,
      },
    };
    setProgress(next);
    sdaService.saveProgress(next);

    if (nowCompleted) {
      awardPoints(50, 'b-2');
      // Auto-issue certificate if any course hits 100%
      for (const course of courses) {
        const lessons = course.modules.flatMap((m) => m.lessons);
        const allDone = lessons.length > 0 && lessons.every((l) => next[l.id]?.completed);
        const currentCerts = sdaService.getCertificates();
        if (allDone && !currentCerts.some((c) => c.courseId === course.id)) {
          const newCert: Certificate = {
            id: `cert-${Date.now()}`,
            courseId: course.id,
            courseTitle: course.title,
            recipientName: user.fullName,
            certificateCode: `SDA-${course.slug.slice(0, 4).toUpperCase()}-${Date.now()
              .toString()
              .slice(-4)}`,
            issuedAt: new Date().toISOString(),
          };
          const nextCerts = [newCert, ...currentCerts];
          setCertificates(nextCerts);
          sdaService.saveCertificates(nextCerts);
        }
      }
    }
  };

  const captureLead = (input: {
    fullName: string;
    email: string;
    phone: string;
    sourceCheckoutSlug: string;
    referredByCode?: string;
  }): Contact => {
    const normalizedEmail = input.email.trim().toLowerCase();
    const latestContacts = sdaService.getContacts();
    const existing = latestContacts.find((c) => c.email === normalizedEmail);
    if (existing) {
      const updated = latestContacts.map((c) =>
        c.id === existing.id
          ? {
              ...c,
              fullName: input.fullName.trim(),
              phone: input.phone.trim(),
              sourceCheckoutSlug: input.sourceCheckoutSlug,
              referredByCode: c.referredByCode ?? input.referredByCode,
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
      referredByCode: input.referredByCode,
      status: 'lead',
      createdAt: new Date().toISOString(),
    };
    const next = [created, ...latestContacts];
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
    referredByCode?: string;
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
      referredByCode: input.referredByCode?.trim().toUpperCase() || undefined,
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

    const nextOrders = [newOrder, ...sdaService.getOrders()];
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

    const latestContacts = sdaService.getContacts();
    const buyer = latestContacts.find((c) => c.id === order.contactId);
    const nextContacts = latestContacts.map((c) =>
      c.id === order.contactId ? { ...c, status: 'customer' as const } : c
    );
    setContacts(nextContacts);
    sdaService.saveContacts(nextContacts);

    const offer = offers.find((o) => o.id === order.offerId);
    if (offer) {
      const courseIds = sdaService.resolveOfferCourseIds(offer, memberships);
      const nextEnt = [...sdaService.getEntitlements()];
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

    // Phase 2: Family Mirror Affiliate Attribution (if paid & referred)
    if (paidOrder.finalAmountInr > 0 && paidOrder.referredByCode) {
      const latestCom = sdaService.getCommissions();
      if (!latestCom.some((c) => c.orderId === paidOrder.id)) {
        const tier1Amt = Math.round((paidOrder.finalAmountInr * affiliate.tier1RatePct) / 100);
        const entry: CommissionEntry = {
          id: `com-${Date.now()}`,
          affiliateCode: paidOrder.referredByCode,
          orderId: paidOrder.id,
          receiptId: paidOrder.receiptId,
          buyerName: buyer?.fullName ?? 'Member',
          tier: 1,
          amountInr: tier1Amt,
          status: 'approved',
          createdAt: new Date().toISOString(),
        };
        const nextCom = [entry, ...latestCom];
        setCommissions(nextCom);
        sdaService.saveCommissions(nextCom);
        if (paidOrder.referredByCode === affiliate.referralCode) {
          awardPoints(200, 'b-4');
        }
      }
    }

    return paidOrder;
  };

  const refundOrderAndRevoke = (orderId: string) => {
    const nextOrders = sdaService
      .getOrders()
      .map((o) => (o.id === orderId ? { ...o, status: 'refunded' as const } : o));
    setOrders(nextOrders);
    sdaService.saveOrders(nextOrders);

    const nextEnt = sdaService
      .getEntitlements()
      .map((e) =>
        e.orderId === orderId
          ? { ...e, status: 'revoked' as const, revokedAt: new Date().toISOString() }
          : e
      );
    setEntitlements(nextEnt);
    sdaService.saveEntitlements(nextEnt);

    // Clawback affiliate commissions on refund
    const nextCom = sdaService
      .getCommissions()
      .map((c) => (c.orderId === orderId ? { ...c, status: 'clawed_back' as const } : c));
    setCommissions(nextCom);
    sdaService.saveCommissions(nextCom);
  };

  const syncCourseAccess = () => {
    let restoredCount = 0;
    const paidOrders = sdaService
      .getOrders()
      .filter((o) => o.userId === user.id && o.status === 'paid');
    let nextEnt = [...sdaService.getEntitlements()];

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

  const requestPayout = (amountInr: number) => {
    if (amountInr <= 0) return;
    const req: PayoutRequest = {
      id: `payreq-${Date.now()}`,
      affiliateCode: affiliate.referralCode,
      amountInr,
      upiOrBank: affiliate.upiOrBank,
      status: 'requested',
      createdAt: new Date().toISOString(),
    };
    const next = [req, ...sdaService.getPayouts()];
    setPayouts(next);
    sdaService.savePayouts(next);
  };

  const addCommunityPost = (input: {
    spaceSlug: CommunityPost['spaceSlug'];
    title: string;
    body: string;
  }) => {
    const created: CommunityPost = {
      id: `post-${Date.now()}`,
      spaceSlug: input.spaceSlug,
      authorName: user.fullName,
      authorInitials: user.fullName.slice(0, 2).toUpperCase(),
      title: input.title.trim(),
      body: input.body.trim(),
      likes: 1,
      likedByMe: true,
      comments: [],
      createdAt: new Date().toISOString(),
    };
    const next = [created, ...sdaService.getPosts()];
    setPosts(next);
    sdaService.savePosts(next);
    awardPoints(25, 'b-3');
  };

  const toggleLikePost = (postId: string) => {
    const next = sdaService.getPosts().map((p) => {
      if (p.id !== postId) return p;
      const liked = !p.likedByMe;
      return { ...p, likedByMe: liked, likes: liked ? p.likes + 1 : Math.max(0, p.likes - 1) };
    });
    setPosts(next);
    sdaService.savePosts(next);
  };

  const addCommentToPost = (postId: string, body: string) => {
    if (!body.trim()) return;
    const next = sdaService.getPosts().map((p) => {
      if (p.id !== postId) return p;
      return {
        ...p,
        comments: [
          ...p.comments,
          {
            id: `cmt-${Date.now()}`,
            authorName: user.fullName,
            body: body.trim(),
            createdAt: new Date().toISOString(),
          },
        ],
      };
    });
    setPosts(next);
    sdaService.savePosts(next);
  };

  const toggleEventRsvp = (eventId: string) => {
    const next = sdaService.getEvents().map((ev) => {
      if (ev.id !== eventId) return ev;
      const going = !ev.rsvpedByMe;
      return {
        ...ev,
        rsvpedByMe: going,
        rsvpCount: going ? ev.rsvpCount + 1 : Math.max(0, ev.rsvpCount - 1),
      };
    });
    setEvents(next);
    sdaService.saveEvents(next);
  };

  const submitAssignment = (lessonId: string, responseText: string) => {
    const latest = sdaService.getAssignments();
    const next: Record<string, AssignmentSubmission> = {
      ...latest,
      [lessonId]: {
        lessonId,
        responseText: responseText.trim(),
        submittedAt: new Date().toISOString(),
        status: 'submitted',
      },
    };
    setAssignments(next);
    sdaService.saveAssignments(next);
    awardPoints(75);
  };

  const toggleAutomation = (ruleId: string) => {
    const next = sdaService
      .getAutomations()
      .map((r) => (r.id === ruleId ? { ...r, isActive: !r.isActive } : r));
    setAutomations(next);
    sdaService.saveAutomations(next);
  };

  const sendBroadcast = (input: Omit<Broadcast, 'id' | 'sentAt'>) => {
    const created: Broadcast = {
      ...input,
      id: `bc-${Date.now()}`,
      sentAt: new Date().toISOString(),
    };
    const next = [created, ...sdaService.getBroadcasts()];
    setBroadcasts(next);
    sdaService.saveBroadcasts(next);
  };

  const toggleMarketingUnsubscribe = () => {
    const latest = sdaService.getUser();
    const updated = { ...latest, unsubscribedFromMarketing: !latest.unsubscribedFromMarketing };
    setUser(updated);
    sdaService.saveUser(updated);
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
        affiliate,
        commissions,
        payouts,
        posts,
        events,
        assignments,
        certificates,
        badges,
        leaderboard,
        automations,
        broadcasts,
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
        requestPayout,
        addCommunityPost,
        toggleLikePost,
        addCommentToPost,
        toggleEventRsvp,
        submitAssignment,
        toggleAutomation,
        sendBroadcast,
        toggleMarketingUnsubscribe,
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
