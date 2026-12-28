export type UserRole = 'member' | 'admin';

export type PaymentPlanType = 'free' | 'one_time' | 'emi_subscription';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  role: UserRole;
  streakDays: number;
}

export interface Contact {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  sourceCheckoutSlug: string;
  status: 'lead' | 'customer';
  createdAt: string;
}

export interface Lesson {
  id: string;
  moduleId: string;
  courseId: string;
  title: string;
  summary: string;
  vimeoVideoId: string;
  durationSeconds: number;
  position: number;
  isPreview: boolean;
  keyTakeaways: string[];
}

export interface Module {
  id: string;
  courseId: string;
  title: string;
  position: number;
  lessons: Lesson[];
}

export interface FlipbookPage {
  pageNumber: number;
  heading: string;
  body: string;
  callout?: string;
}

export interface FlipbookResource {
  id: string;
  courseId: string;
  title: string;
  description: string;
  pages: FlipbookPage[];
}

export interface Course {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  thumbnailUrl: string;
  instructorName: string;
  isPublished: boolean;
  modules: Module[];
}

export interface Membership {
  id: string;
  slug: string;
  name: string;
  tierBadge: string;
  description: string;
  courseIds: string[];
}

export interface OfferPaymentPlan {
  id: string;
  offerId: string;
  label: string;
  planType: PaymentPlanType;
  amountInr: number; // Whole INR for display; paise in DB
  installmentCount: number;
  razorpayPlanId?: string;
  isDefault?: boolean;
}

export interface Offer {
  id: string;
  slug: string;
  name: string;
  description: string;
  isFree: boolean;
  isActive: boolean;
  courseIds: string[];
  membershipIds: string[];
  paymentPlans: OfferPaymentPlan[];
}

export interface Coupon {
  id: string;
  code: string;
  discountType: 'percent' | 'flat_inr';
  discountValue: number;
  offerId?: string; // undefined = valid on all offers
  maxUses?: number;
  usedCount: number;
  expiresAt?: string;
  isActive: boolean;
}

export interface CountdownTimer {
  id: string;
  name: string;
  timerType: 'fixed' | 'evergreen';
  fixedDeadline?: string;
  evergreenHours?: number;
  isActive: boolean;
}

export interface CheckoutPage {
  id: string;
  slug: string;
  offerId: string;
  headline: string;
  subheadline: string;
  bannerUrl: string;
  description: string;
  timerId?: string;
  postPaymentRedirectUrl?: string;
  isPublished: boolean;
}

export interface Order {
  id: string;
  contactId: string;
  userId: string;
  offerId: string;
  paymentPlanId: string;
  checkoutPageId?: string;
  couponCode?: string;
  baseAmountInr: number;
  discountInr: number;
  finalAmountInr: number;
  status: 'pending' | 'paid' | 'failed' | 'refunded';
  razorpayOrderId?: string;
  razorpaySubscriptionId?: string;
  razorpayPaymentId?: string;
  receiptId: string;
  createdAt: string;
}

export interface Entitlement {
  id: string;
  userId: string;
  courseId: string;
  offerId: string;
  orderId: string;
  status: 'active' | 'revoked';
  grantedAt: string;
  revokedAt?: string;
}

export interface LessonProgress {
  lessonId: string;
  completed: boolean;
  watchedSeconds: number;
}
