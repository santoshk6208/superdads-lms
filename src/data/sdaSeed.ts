import type {
  CheckoutPage,
  Contact,
  CountdownTimer,
  Coupon,
  Course,
  Entitlement,
  FlipbookResource,
  Membership,
  Offer,
  Order,
  UserProfile,
} from '../types/sda';

export const DEFAULT_USER: UserProfile = {
  id: 'usr_8f2b91c4',
  email: 'santosh@superdadsalliance.com',
  fullName: 'Santosh',
  phone: '+919876543210',
  role: 'admin',
  streakDays: 14,
};

export const SEED_COURSES: Course[] = [
  {
    id: 'course-initiation',
    slug: 'superdads-initiation',
    title: 'SuperDads Initiation',
    subtitle: 'Build unshakeable presence, emotional regulation, and daily fatherhood rituals.',
    description:
      'A structured 5-section pathway designed for modern fathers balancing high-stakes careers with deep family presence.',
    thumbnailUrl: '/images/course-arch.jpg',
    instructorName: 'Santosh',
    isPublished: true,
    modules: [
      {
        id: 'mod-1',
        courseId: 'course-initiation',
        title: 'Section 1 · Identity',
        position: 1,
        lessons: [
          {
            id: 'les-1-1',
            moduleId: 'mod-1',
            courseId: 'course-initiation',
            title: 'Mission 1: The Foundation',
            summary:
              'Define the kind of father you want to be and set the three non-negotiables that anchor every mission ahead.',
            vimeoVideoId: '76979871',
            durationSeconds: 760,
            position: 1,
            isPreview: true,
            keyTakeaways: [
              'Write your 3 non-negotiable family anchors before the week starts.',
              'Separate work-transition rituals from bedtime presence.',
              'Measure consistency over intensity.',
            ],
          },
          {
            id: 'les-1-2',
            moduleId: 'mod-1',
            courseId: 'course-initiation',
            title: 'Your Why & Family Standard',
            summary: 'Translate values into observable weekly actions your kids remember.',
            vimeoVideoId: '76979871',
            durationSeconds: 495,
            position: 2,
            isPreview: false,
            keyTakeaways: [
              'Kids mirror nervous system regulation, not lectures.',
              'Audit your evening energy budget for 7 days.',
            ],
          },
        ],
      },
      {
        id: 'mod-2',
        courseId: 'course-initiation',
        title: 'Section 2 · Presence',
        position: 2,
        lessons: [
          {
            id: 'les-2-1',
            moduleId: 'mod-2',
            courseId: 'course-initiation',
            title: 'Phone-Free Evenings',
            summary: 'Create a physical dock and 45-minute undivided attention window.',
            vimeoVideoId: '76979871',
            durationSeconds: 390,
            position: 1,
            isPreview: false,
            keyTakeaways: [
              'Park the phone outside the living room from 7:30 PM to 8:30 PM.',
              'Use a 5-minute transition reset after closing your laptop.',
            ],
          },
          {
            id: 'les-2-2',
            moduleId: 'mod-2',
            courseId: 'course-initiation',
            title: 'Mission 4: Diffusing Escalation with Grounded Voice',
            summary: 'Stay calm when tantrums or sibling conflicts spike.',
            vimeoVideoId: '76979871',
            durationSeconds: 680,
            position: 2,
            isPreview: false,
            keyTakeaways: [
              'Lower your vocal volume and tempo by 20% during escalation.',
              'Validate the feeling before correcting the boundary.',
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'course-present-father',
    slug: 'the-present-father',
    title: 'The Present Father',
    subtitle: 'Practical playbooks for early childhood bonding, listening, and repair.',
    description: 'Deep-dive audio and video modules for fathers of ages 0–10.',
    thumbnailUrl: '/images/course-design.jpg',
    instructorName: 'Santosh',
    isPublished: true,
    modules: [
      {
        id: 'mod-pf-1',
        courseId: 'course-present-father',
        title: 'Module 1 · Connection Labs',
        position: 1,
        lessons: [
          {
            id: 'les-pf-1',
            moduleId: 'mod-pf-1',
            courseId: 'course-present-father',
            title: 'The 5-Minute Connection Lab',
            summary: 'Practice active emotional listening before bedtime.',
            vimeoVideoId: '76979871',
            durationSeconds: 540,
            position: 1,
            isPreview: true,
            keyTakeaways: [
              'Ask one open curiosity question instead of fixing immediately.',
              'End every night with one specific appreciation.',
            ],
          },
        ],
      },
    ],
  },
  {
    id: 'course-money-habits',
    slug: 'money-habits-for-families',
    title: 'Money Habits for Families',
    subtitle: 'Build transparent family budgets, education funds, and values around wealth.',
    description: 'Teach financial stewardship and remove money stress from the household.',
    thumbnailUrl: '/images/course-ai.jpg',
    instructorName: 'Santosh',
    isPublished: true,
    modules: [
      {
        id: 'mod-mh-1',
        courseId: 'course-money-habits',
        title: 'Module 1 · Family Cashflow',
        position: 1,
        lessons: [
          {
            id: 'les-mh-1',
            moduleId: 'mod-mh-1',
            courseId: 'course-money-habits',
            title: 'The 3-Bucket Household System',
            summary: 'Structure fixed needs, experiences, and long-term compounding.',
            vimeoVideoId: '76979871',
            durationSeconds: 610,
            position: 1,
            isPreview: true,
            keyTakeaways: [
              'Automate monthly family investing on salary day + 1.',
              'Hold a 20-minute monthly money check-in with your partner.',
            ],
          },
        ],
      },
    ],
  },
];

export const SEED_FLIPBOOKS: FlipbookResource[] = [
  {
    id: 'fb-1',
    courseId: 'course-initiation',
    title: 'SuperDads 30-Day Field Manual (Flipbook)',
    description: 'Interactive non-downloadable workbook for daily rituals and evening check-ins.',
    pages: [
      {
        pageNumber: 1,
        heading: 'SuperDads 30-Day Field Manual',
        body: 'Welcome to the SuperDads Alliance Field Manual. This interactive flipbook is watermarked to your account and designed for focused in-browser reading.',
        callout: 'Rule #1: Consistency beats intensity every single week.',
      },
      {
        pageNumber: 2,
        heading: 'Chapter 1: The Evening Transition Ritual',
        body: 'Before stepping into family space, take 3 minutes in your car or study: 1) Close open loops on a notepad, 2) Silence work notifications, 3) Set one intention for the next 60 minutes.',
        callout: 'Try this tonight for 5 consecutive days.',
      },
      {
        pageNumber: 3,
        heading: 'Chapter 2: The 5-Minute Bedtime Debrief',
        body: 'Sit at eye level. Ask: "What was the best part of your day?" and "Was there anything tricky today?" Listen without lecturing.',
        callout: 'Connection before correction.',
      },
      {
        pageNumber: 4,
        heading: 'Chapter 3: Weekly Partner Alignment',
        body: 'Every Sunday at 8:30 PM, review the upcoming week calendar together: school pickups, high-stress workdays, and one protected family block.',
      },
    ],
  },
  {
    id: 'fb-2',
    courseId: 'course-present-father',
    title: 'Emotional Repair Scripts (Flipbook)',
    description: 'Word-for-word repair phrases after tough moments.',
    pages: [
      {
        pageNumber: 1,
        heading: 'The 3-Step Repair Framework',
        body: '1. Own your tone without excuses. 2. Name what happened. 3. State what you will do next time.',
        callout: 'Repair builds deeper trust than perfection.',
      },
      {
        pageNumber: 2,
        heading: 'Script: After Losing Your Temper',
        body: '"I raised my voice earlier, and that was not fair to you. Even when I am frustrated, it is my job to stay calm. Next time I will take a breath first."',
      },
    ],
  },
];

export const SEED_MEMBERSHIPS: Membership[] = [
  {
    id: 'mem-gold',
    slug: 'alliance-gold',
    name: 'Alliance Gold Membership',
    tierBadge: 'Gold Tier',
    description: 'Full bundle unlocking SuperDads Initiation, The Present Father, and Money Habits for Families.',
    courseIds: ['course-initiation', 'course-present-father', 'course-money-habits'],
  },
];

export const SEED_OFFERS: Offer[] = [
  {
    id: 'offer-gold',
    slug: 'alliance-gold-bundle',
    name: 'SuperDads Alliance — Gold Tier Bundle',
    description: 'Unlocks all 3 flagship pathways + interactive flipbook manuals + live weekly mastermind.',
    isFree: false,
    isActive: true,
    courseIds: ['course-initiation', 'course-present-father', 'course-money-habits'],
    membershipIds: ['mem-gold'],
    paymentPlans: [
      {
        id: 'plan-gold-onetime',
        offerId: 'offer-gold',
        label: 'One-Time Full Access',
        planType: 'one_time',
        amountInr: 17699,
        installmentCount: 1,
        isDefault: true,
      },
      {
        id: 'plan-gold-emi',
        offerId: 'offer-gold',
        label: '3 Monthly EMIs (Razorpay Subscription)',
        planType: 'emi_subscription',
        amountInr: 6200,
        installmentCount: 3,
        razorpayPlanId: 'plan_RzpGold3EMI',
      },
    ],
  },
  {
    id: 'offer-free-starter',
    slug: 'present-father-free-starter',
    name: 'The Present Father — Free Starter Pass',
    description: 'Free lead-magnet offer granting instant access to The Present Father pathway.',
    isFree: true,
    isActive: true,
    courseIds: ['course-present-father'],
    membershipIds: [],
    paymentPlans: [
      {
        id: 'plan-free-0',
        offerId: 'offer-free-starter',
        label: 'Free Instant Access',
        planType: 'free',
        amountInr: 0,
        installmentCount: 1,
        isDefault: true,
      },
    ],
  },
];

export const SEED_COUPONS: Coupon[] = [
  {
    id: 'coup-1',
    code: 'SDA20',
    discountType: 'percent',
    discountValue: 20,
    usedCount: 14,
    isActive: true,
  },
  {
    id: 'coup-2',
    code: 'WELCOME1500',
    discountType: 'flat_inr',
    discountValue: 1500,
    offerId: 'offer-gold',
    usedCount: 6,
    isActive: true,
  },
];

export const SEED_TIMERS: CountdownTimer[] = [
  {
    id: 'timer-1',
    name: 'Winter Cohort Closing Timer',
    timerType: 'evergreen',
    evergreenHours: 48,
    isActive: true,
  },
];

export const SEED_CHECKOUT_PAGES: CheckoutPage[] = [
  {
    id: 'chk-gold',
    slug: 'alliance-gold',
    offerId: 'offer-gold',
    headline: 'Join SuperDads Alliance — Gold Tier',
    subheadline: 'Unlock all 3 core pathways, flipbook field manuals, and weekly live circles.',
    bannerUrl: '/images/course-arch.jpg',
    description:
      'Choose One-Time full payment or 3 easy monthly EMIs. Instant automated access via Razorpay.',
    timerId: 'timer-1',
    postPaymentRedirectUrl: '',
    isPublished: true,
  },
  {
    id: 'chk-free',
    slug: 'free-starter',
    offerId: 'offer-free-starter',
    headline: 'Claim Your Free Present Father Starter Pass',
    subheadline: 'Enter your details below to unlock immediate access—no card required.',
    bannerUrl: '/images/course-design.jpg',
    description: 'Includes the 5-Minute Connection Lab and Emotional Repair Flipbook.',
    postPaymentRedirectUrl: '',
    isPublished: true,
  },
];

export const SEED_CONTACTS: Contact[] = [
  {
    id: 'cnt-1',
    fullName: 'Santosh',
    email: 'santosh@superdadsalliance.com',
    phone: '+919876543210',
    sourceCheckoutSlug: 'alliance-gold',
    status: 'customer',
    createdAt: '2026-12-10T09:30:00.000Z',
  },
  {
    id: 'cnt-2',
    fullName: 'Vikram Nair',
    email: 'vikram.nair@example.com',
    phone: '+919811223344',
    sourceCheckoutSlug: 'alliance-gold',
    status: 'lead',
    createdAt: '2026-12-27T14:20:00.000Z',
  },
];

export const SEED_ORDERS: Order[] = [
  {
    id: 'ord-seed-1',
    contactId: 'cnt-1',
    userId: DEFAULT_USER.id,
    offerId: 'offer-gold',
    paymentPlanId: 'plan-gold-onetime',
    checkoutPageId: 'chk-gold',
    baseAmountInr: 17699,
    discountInr: 0,
    finalAmountInr: 17699,
    status: 'paid',
    razorpayOrderId: 'order_SDA84920',
    razorpayPaymentId: 'pay_09xK382',
    receiptId: 'SDA-84920',
    createdAt: '2026-12-10T09:32:00.000Z',
  },
];

export const SEED_ENTITLEMENTS: Entitlement[] = [
  {
    id: 'ent-seed-1',
    userId: DEFAULT_USER.id,
    courseId: 'course-initiation',
    offerId: 'offer-gold',
    orderId: 'ord-seed-1',
    status: 'active',
    grantedAt: '2026-12-10T09:32:05.000Z',
  },
];
