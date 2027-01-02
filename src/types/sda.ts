export type UserRole = 'member' | 'admin';

export type PaymentPlanType = 'free' | 'one_time' | 'emi_subscription';

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  phone: string;
  role: UserRole;
  streakDays: number;
  points: number;
  unsubscribedFromMarketing?: boolean;
}

export interface Contact {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  sourceCheckoutSlug: string;
  referredByCode?: string;
  status: 'lead' | 'customer';
  createdAt: string;
}

export type LessonMediaType =
  | 'video'
  | 'youtube'
  | 'aws_video'
  | 'audio'
  | 'embed'
  | 'image'
  | 'pdf'
  | 'article'
  | 'assignment'
  | 'flipbook';

export interface LessonResourceItem {
  id: string;
  title: string;
  sourceType: 'upload' | 'aws' | 'embed';
  urlOrKey: string;
  fileType?: string;
}

export interface CommunityResource {
  id: string;
  title: string;
  description: string;
  category: string;
  url: string;
  thumbnailUrl?: string;
  sourceType: 'community' | 'external' | 'affiliate';
  badgeText?: string;
  isPublished: boolean;
  position: number;
}

export interface Lesson {
  id: string;
  moduleId: string;
  courseId: string;
  title: string;
  summary: string;
  mediaType?: LessonMediaType;
  vimeoVideoId: string;
  s3AudioKey?: string;
  mediaUrl?: string;
  articleContent?: string;
  resources?: LessonResourceItem[];
  durationSeconds: number;
  position: number;
  isPreview: boolean;
  dripDay?: number; // 0 or undefined = immediate; >0 = unlocks on Day X
  assignmentPrompt?: string;
  keyTakeaways: string[];
}

export interface Module {
  id: string;
  courseId: string;
  title: string;
  position: number;
  dripMode?: 'none' | 'previous_section' | 'enrollment_offset' | 'specific_date';
  dripOffsetDays?: number;
  dripReleaseAt?: string;
  lessons: Lesson[];
}

export interface Enrollment {
  id: string;
  userId: string;
  courseId: string;
  dripAnchorAt: string;
  state: 'active' | 'completed' | 'paused';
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
  s3PdfKey?: string;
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
  amountInr: number;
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
  offerId?: string;
  maxUses?: number;
  usedCount: number;
  expiresAt?: string;
  isActive: boolean;
  isSecretKey?: boolean;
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
  highlights?: string[];
  ctaText?: string;
  allowCoupons?: boolean;
  showTimer?: boolean;
  timerDeadline?: string;
  timerId?: string;
  postPaymentRedirectUrl?: string;
  isPublished: boolean;
}

export interface SiteSettings {
  id: string;
  siteName: string;
  tagline: string;
  logoUrl: string;
  primaryColor: string;
  navLinks: Array<{ label: string; to: string }>;
}

export interface Order {
  id: string;
  contactId: string;
  userId: string;
  offerId: string;
  paymentPlanId: string;
  checkoutPageId?: string;
  couponCode?: string;
  referredByCode?: string;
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
  sourceType?: 'order' | 'admin' | 'free_signup' | 'subscription';
  sourceId?: string;
  status: 'active' | 'revoked';
  grantedAt: string;
  startsAt?: string;
  expiresAt?: string;
  revokedAt?: string;
}

export interface LessonProgress {
  lessonId: string;
  completed: boolean;
  watchedSeconds: number;
}

// --- Phase 2: Family Mirror Affiliates ---
export interface AffiliateProfile {
  userId: string;
  referralCode: string;
  tier1RatePct: number;
  tier2RatePct: number;
  parentReferralCode?: string;
  upiOrBank: string;
}

export interface CommissionEntry {
  id: string;
  affiliateCode: string;
  orderId: string;
  receiptId: string;
  buyerName: string;
  tier: 1 | 2;
  amountInr: number;
  status: 'pending' | 'approved' | 'paid' | 'clawed_back';
  createdAt: string;
}

export interface PayoutRequest {
  id: string;
  affiliateCode: string;
  amountInr: number;
  upiOrBank: string;
  status: 'requested' | 'processed';
  createdAt: string;
}

// --- Phase 2: Community Spaces, Events, Assignments & Certificates ---
export interface CommunityComment {
  id: string;
  authorName: string;
  body: string;
  createdAt: string;
}

export interface CommunityGroup {
  id: string;
  slug: string;
  name: string;
  description: string;
  isPrivate: boolean;
  isAnnouncementOnly?: boolean;
  allowedOfferIds?: string[];
  excludedOfferIds?: string[];
}

export interface CommunityPost {
  id: string;
  groupId?: string;
  spaceSlug: string;
  authorName: string;
  authorInitials: string;
  title: string;
  body: string;
  likes: number;
  likedByMe?: boolean;
  comments: CommunityComment[];
  createdAt: string;
}

export interface LiveEvent {
  id: string;
  title: string;
  hostName: string;
  dateLabel: string;
  timeLabel: string;
  durationMinutes?: number;
  platform?: 'manual' | 'zoom' | 'demio';
  externalEventId?: string;
  meetingUrl: string;
  description: string;
  rsvpCount: number;
  attendedCount?: number;
  replayViews?: number;
  revision?: number;
  status?: 'scheduled' | 'rescheduled' | 'canceled' | 'completed';
  rsvpedByMe?: boolean;
}

export interface AssignmentSubmission {
  lessonId: string;
  responseText: string;
  submittedAt: string;
  status: 'submitted' | 'reviewed';
  feedback?: string;
}

export interface Certificate {
  id: string;
  userId?: string;
  courseId: string;
  courseTitle: string;
  recipientName: string;
  certificateCode: string;
  status?: 'active' | 'revoked';
  revokedAt?: string;
  revokedReason?: string;
  issuedAt: string;
}

// --- Phase 3: Gamification & Automation ---
export interface Badge {
  id: string;
  name: string;
  description: string;
  earned: boolean;
}

export interface LeaderboardEntry {
  id: string;
  name: string;
  initials: string;
  points: number;
  streakDays: number;
  isMe?: boolean;
}

export interface AutomationRule {
  id: string;
  name: string;
  channel: 'whatsapp' | 'email';
  triggerEvent: string;
  templatePreview: string;
  isActive: boolean;
}

export interface Broadcast {
  id: string;
  title: string;
  channel: 'whatsapp' | 'email';
  audience: 'All Members' | 'Leads Only' | 'Gold Tier';
  message: string;
  sentAt: string;
}
