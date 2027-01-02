import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { ANON_USER } from '../lib/checkoutAndIdentityRules';
import {
  issueCertificateSnapshot,
  rollbackThemeSnapshot,
  type ThemeVersionRecord,
} from '../lib/analyticsAndCertRules';
import {
  canMemberPostInGroup,
  claimDueScheduledPosts,
  type ScheduledPostRecord,
} from '../lib/communityRules';
import {
  renderTemplateSnapshot,
  resolveBroadcastAudience,
  type BroadcastRecord,
  type MessageTemplateRecord,
  type OutboxEventRecord,
} from '../lib/commsRules';
import { type StagedCsvPreview, type SuppressionRecord } from '../lib/crmImportRules';
import { type SectionDripMode } from '../lib/dripResolver';
import { resolveCourseAccess } from '../lib/entitlementResolver';
import { canLaunchExternalApp, type ExternalAppRecord } from '../lib/externalAppRules';
import {
  EMPTY_AFFILIATE,
  validateAndCreatePayoutRequest,
  type TraceableCommission,
} from '../lib/referralRules';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { sdaService } from '../services/sdaService';
import type {
  AffiliateProfile,
  AssignmentSubmission,
  AutomationRule,
  Badge,
  Broadcast,
  Certificate,
  CheckoutPage,
  CommunityGroup,
  CommunityPost,
  CommunityResource,
  Contact,
  CountdownTimer,
  Coupon,
  Course,
  Enrollment,
  Entitlement,
  FlipbookResource,
  LeaderboardEntry,
  LessonMediaType,
  LessonProgress,
  LessonResourceItem,
  LiveEvent,
  Membership,
  Offer,
  Order,
  PayoutRequest,
  SiteSettings,
  UserProfile,
} from '../types/sda';

export interface IntegrationSetting {
  id: 'razorpay' | 'resend' | 'wati' | 'crm' | 'aws_s3' | 'zoom' | 'demio';
  displayName: string;
  isEnabled: boolean;
  config: Record<string, unknown>;
}

export interface CommunicationLog {
  id: string;
  channel: 'email_resend' | 'whatsapp_wati' | 'crm_webhook';
  recipient: string;
  subjectOrTemplate: string;
  offerId?: string;
  status: 'sent' | 'failed' | 'queued';
  createdAt: string;
}

interface SdaContextValue {
  authReady: boolean;
  catalogReady: boolean;
  isAuthenticated: boolean;
  user: UserProfile;
  siteSettings: SiteSettings;
  allProfiles: UserProfile[];
  courses: Course[];
  flipbooks: FlipbookResource[];
  communityResources: CommunityResource[];
  memberships: Membership[];
  offers: Offer[];
  coupons: Coupon[];
  timers: CountdownTimer[];
  checkoutPages: CheckoutPage[];
  contacts: Contact[];
  orders: Order[];
  entitlements: Entitlement[];
  enrollments: Enrollment[];
  progress: Record<string, LessonProgress>;
  integrations: IntegrationSetting[];
  commLogs: CommunicationLog[];
  // Phase 2 & 3
  affiliate: AffiliateProfile;
  commissions: TraceableCommission[];
  payouts: PayoutRequest[];
  communityGroups: CommunityGroup[];
  posts: CommunityPost[];
  events: LiveEvent[];
  assignments: Record<string, AssignmentSubmission>;
  certificates: Certificate[];
  badges: Badge[];
  leaderboard: LeaderboardEntry[];
  automations: AutomationRule[];
  broadcasts: Broadcast[];
  // Auth & Profile
  signOut: () => Promise<void>;
  updateProfile: (fullName: string, phone: string) => Promise<void>;
  saveSiteSettings: (settings: SiteSettings) => Promise<void>;
  uploadPublicAsset: (file: File, folder: string) => Promise<string>;
  // LMS & Checkout
  hasCourseAccess: (courseId: string) => boolean;
  getCourseProgress: (courseId: string) => { completed: number; total: number; percent: number };
  toggleLessonComplete: (lessonId: string) => Promise<void>;
  captureLead: (input: {
    fullName: string;
    email: string;
    phone: string;
    sourceCheckoutSlug: string;
    referredByCode?: string;
  }) => Promise<Contact>;
  createPendingOrder: (input: {
    contactId: string;
    offerId: string;
    paymentPlanId: string;
    checkoutPageId?: string;
    couponCode?: string;
    referredByCode?: string;
  }) => Promise<Order>;
  confirmOrderAndGrantEntitlements: (orderId: string, razorpayPaymentId?: string) => Promise<Order | null>;
  refundOrderAndRevoke: (orderId: string) => Promise<void>;
  syncCourseAccess: () => Promise<{ restoredCount: number }>;
  // Admin Builders & Integrations
  addOffer: (offer: Offer, checkoutSlug?: string, bannerUrl?: string, redirectUrl?: string) => Promise<void>;
  saveOfferAndCheckout: (input: {
    existingOfferId?: string;
    offer: Offer;
    checkoutPage: Omit<CheckoutPage, 'id' | 'offerId'>;
  }) => Promise<void>;
  deleteOffer: (offerId: string) => Promise<void>;
  addCheckoutPage: (page: CheckoutPage) => Promise<void>;
  addCoupon: (coupon: Coupon) => Promise<void>;
  saveCoupon: (coupon: Omit<Coupon, 'id' | 'usedCount'> & { id?: string; usedCount?: number }) => Promise<void>;
  toggleCouponActive: (couponId: string, isActive: boolean) => Promise<void>;
  deleteCoupon: (couponId: string) => Promise<void>;
  addCourseWithLesson: (input: { title: string; subtitle: string; mediaType?: 'video' | 'audio'; vimeoVideoId: string; s3AudioKey?: string; lessonTitle: string }) => Promise<void>;
  saveCourse: (input: {
    id?: string;
    slug: string;
    title: string;
    subtitle: string;
    description: string;
    thumbnailUrl: string;
    instructorName: string;
    isPublished: boolean;
  }) => Promise<string>;
  deleteCourse: (courseId: string) => Promise<void>;
  saveModule: (input: {
    id?: string;
    courseId: string;
    title: string;
    position: number;
    dripMode?: SectionDripMode;
    dripOffsetDays?: number;
    dripReleaseAt?: string;
  }) => Promise<string>;
  deleteModule: (moduleId: string) => Promise<void>;
  saveLesson: (input: {
    id?: string;
    moduleId: string;
    courseId: string;
    title: string;
    summary: string;
    mediaType: LessonMediaType;
    vimeoVideoId: string;
    s3AudioKey?: string;
    mediaUrl?: string;
    articleContent?: string;
    resources?: LessonResourceItem[];
    durationSeconds: number;
    position: number;
    isPreview: boolean;
    dripDay?: number;
    assignmentPrompt?: string;
    keyTakeaways: string[];
  }) => Promise<string>;
  deleteLesson: (lessonId: string) => Promise<void>;
  saveFlipbook: (input: {
    id?: string;
    courseId: string;
    title: string;
    description: string;
    s3PdfKey?: string;
    pages: FlipbookResource['pages'];
  }) => Promise<string>;
  deleteFlipbook: (flipbookId: string) => Promise<void>;
  saveCommunityResource: (input: Omit<CommunityResource, 'id'> & { id?: string }) => Promise<string>;
  deleteCommunityResource: (id: string) => Promise<void>;
  suppressions: SuppressionRecord[];
  toggleSuppression: (
    channel: 'email' | 'whatsapp',
    identifier: string,
    suppress: boolean,
    reason?: string
  ) => Promise<void>;
  commitStagedCsvImport: (preview: StagedCsvPreview, offerId?: string) => Promise<void>;
  grantOrRevokeOfferAccess: (
    targetUserId: string,
    offerId: string,
    action: 'grant' | 'revoke',
    expiresAt?: string
  ) => Promise<void>;
  saveIntegration: (id: IntegrationSetting['id'], isEnabled: boolean, config: Record<string, unknown>) => Promise<void>;
  dispatchCommunication: (input: {
    channel: CommunicationLog['channel'];
    recipient: string;
    subjectOrTemplate: string;
    body?: string;
    offerId?: string;
  }) => Promise<void>;
  // Phase 2 & 3 actions
  payoutWorkflowEnabled: boolean;
  requestPayout: (amountInr: number) => Promise<{ ok: boolean; error?: string }>;
  createCommunityGroup: (input: {
    name: string;
    description: string;
    isPrivate: boolean;
    isAnnouncementOnly?: boolean;
  }) => Promise<void>;
  addCommunityPost: (input: { spaceSlug: string; groupId?: string; title: string; body: string }) => Promise<void>;
  toggleLikePost: (postId: string) => void;
  addCommentToPost: (postId: string, body: string) => void;
  scheduledPosts: ScheduledPostRecord[];
  scheduleCommunityPost: (input: {
    spaceSlug: string;
    groupId?: string;
    title: string;
    body: string;
    scheduledFor: string;
  }) => Promise<void>;
  publishDueScheduledPosts: () => Promise<number>;
  cancelScheduledPost: (id: string) => Promise<void>;
  toggleEventRsvp: (eventId: string) => void;
  addEvent: (input: Omit<LiveEvent, 'id' | 'rsvpCount' | 'rsvpedByMe'>) => void;
  saveEvent: (input: Omit<LiveEvent, 'id' | 'rsvpCount' | 'rsvpedByMe'> & { id?: string }) => Promise<void>;
  cancelEvent: (eventId: string) => Promise<void>;
  deleteEvent: (eventId: string) => void;
  submitAssignment: (lessonId: string, responseText: string) => void;
  toggleAutomation: (ruleId: string) => void;
  sendBroadcast: (input: Omit<Broadcast, 'id' | 'sentAt'>) => void;
  toggleMarketingUnsubscribe: () => void;
  messageTemplates: MessageTemplateRecord[];
  broadcastRecords: BroadcastRecord[];
  outboxEvents: OutboxEventRecord[];
  saveMessageTemplate: (input: Omit<MessageTemplateRecord, 'id'> & { id?: string }) => Promise<void>;
  deleteMessageTemplate: (id: string) => Promise<void>;
  sendAudienceBroadcast: (input: {
    title: string;
    channel: 'email_resend' | 'whatsapp_wati';
    templateId?: string;
    subjectOrTemplate: string;
    body: string;
    includeOfferIds: string[];
    excludeOfferIds: string[];
  }) => Promise<{ sent: number; suppressed: number; failed: number }>;
  processOutboxNow: () => Promise<{
    processed: number;
    retried: number;
    failed: number;
    publishedScheduledPosts: number;
  }>;
  themeVersions: ThemeVersionRecord[];
  revokeCertificate: (certificateId: string, reason?: string) => Promise<void>;
  restoreCertificate: (certificateId: string) => Promise<void>;
  saveThemeVersion: (label: string, snapshot?: SiteSettings) => Promise<void>;
  rollbackThemeVersion: (versionId: string) => Promise<void>;
  externalApps: ExternalAppRecord[];
  saveExternalApp: (input: Omit<ExternalAppRecord, 'id'> & { id?: string }) => Promise<void>;
  deleteExternalApp: (id: string) => Promise<void>;
  launchExternalApp: (slug: string) => Promise<string>;
}

const SdaContext = createContext<SdaContextValue | null>(null);

const DEFAULT_SITE_SETTINGS: SiteSettings = {
  id: 'default',
  siteName: 'SuperDads Alliance',
  tagline: 'Family Emotional Leadership & Fatherhood LMS',
  logoUrl: '',
  primaryColor: '#2563eb',
  navLinks: [
    { label: 'Dashboard', to: '/' },
    { label: 'Courses', to: '/courses' },
    { label: 'Community', to: '/community' },
    { label: 'Events', to: '/events' },
    { label: 'Resources', to: '/resources' },
  ],
};

const DEFAULT_INTEGRATIONS: IntegrationSetting[] = [
  { id: 'razorpay', displayName: 'Razorpay Payment Gateway', isEnabled: false, config: { key_id: '', mode: 'test' } },
  { id: 'resend', displayName: 'Resend Email Service', isEnabled: false, config: { from_email: 'onboarding@superdadsalliance.com', from_name: 'SuperDads Alliance' } },
  { id: 'wati', displayName: 'Wati WhatsApp Business', isEnabled: false, config: { endpoint: '', default_template: 'sda_welcome_access' } },
  { id: 'crm', displayName: 'Lovable CRM Webhook', isEnabled: false, config: { webhook_url: '', sync_leads: true, sync_orders: true } },
  { id: 'aws_s3', displayName: 'AWS S3 Media Storage (eBooks & Voice)', isEnabled: false, config: { bucket: 'sda-private-media', region: 'ap-south-1', cloudfront_domain: '' } },
];

export function SdaProvider({ children }: { children: ReactNode }) {
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured);
  const [catalogReady, setCatalogReady] = useState(!isSupabaseConfigured);
  const [isAuthenticated, setIsAuthenticated] = useState(!isSupabaseConfigured);
  const [user, setUser] = useState<UserProfile>(() =>
    isSupabaseConfigured ? ANON_USER : sdaService.getUser()
  );
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [allProfiles, setAllProfiles] = useState<UserProfile[]>([]);
  const [courses, setCourses] = useState<Course[]>(() =>
    isSupabaseConfigured ? [] : sdaService.getCourses()
  );
  const [flipbooks, setFlipbooks] = useState<FlipbookResource[]>(() =>
    isSupabaseConfigured ? [] : sdaService.getFlipbooks()
  );
  const [communityResources, setCommunityResources] = useState<CommunityResource[]>([]);
  const [memberships] = useState<Membership[]>(() =>
    isSupabaseConfigured ? [] : sdaService.getMemberships()
  );
  const [offers, setOffers] = useState<Offer[]>(() =>
    isSupabaseConfigured ? [] : sdaService.getOffers()
  );
  const [coupons, setCoupons] = useState<Coupon[]>(() =>
    isSupabaseConfigured ? [] : sdaService.getCoupons()
  );
  const [timers] = useState<CountdownTimer[]>(() =>
    isSupabaseConfigured ? [] : sdaService.getTimers()
  );
  const [checkoutPages, setCheckoutPages] = useState<CheckoutPage[]>(() =>
    isSupabaseConfigured ? [] : sdaService.getCheckoutPages()
  );
  const [contacts, setContacts] = useState<Contact[]>(() =>
    isSupabaseConfigured ? [] : sdaService.getContacts()
  );
  const [suppressions, setSuppressions] = useState<SuppressionRecord[]>([]);
  const [orders, setOrders] = useState<Order[]>(() =>
    isSupabaseConfigured ? [] : sdaService.getOrders()
  );
  const [entitlements, setEntitlements] = useState<Entitlement[]>(() =>
    isSupabaseConfigured ? [] : sdaService.getEntitlements()
  );
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [progress, setProgress] = useState<Record<string, LessonProgress>>(() =>
    isSupabaseConfigured ? {} : sdaService.getProgress()
  );
  const [integrations, setIntegrations] = useState<IntegrationSetting[]>(DEFAULT_INTEGRATIONS);
  const [commLogs, setCommLogs] = useState<CommunicationLog[]>([]);

  // Phase 2 & 3 state (never leak sample referral earnings when Supabase is configured)
  const [affiliate, setAffiliate] = useState<AffiliateProfile>(() =>
    isSupabaseConfigured ? EMPTY_AFFILIATE : sdaService.getAffiliate()
  );
  const [commissions, setCommissions] = useState<TraceableCommission[]>(() =>
    isSupabaseConfigured ? [] : sdaService.getCommissions()
  );
  const [payouts, setPayouts] = useState<PayoutRequest[]>(() =>
    isSupabaseConfigured ? [] : sdaService.getPayouts()
  );
  const payoutWorkflowEnabled = false;
  const [communityGroups, setCommunityGroups] = useState<CommunityGroup[]>([
    { id: 'grp-1', slug: 'general-alliance', name: 'General Alliance', description: 'Main circle for announcements and introductions.', isPrivate: false },
    { id: 'grp-2', slug: 'fatherhood-wins', name: 'Fatherhood Wins', description: 'Celebrate daily breakthroughs with your kids.', isPrivate: false },
    { id: 'grp-3', slug: 'accountability', name: 'Accountability', description: 'Weekly 3-non-negotiable check-ins.', isPrivate: false },
    { id: 'grp-4', slug: 'gold-inner-circle', name: 'Gold Inner Circle', description: 'Private mastermind for Gold Tier members.', isPrivate: true },
  ]);
  const [posts, setPosts] = useState<CommunityPost[]>(() =>
    isSupabaseConfigured ? [] : sdaService.getPosts()
  );
  const [scheduledPosts, setScheduledPosts] = useState<ScheduledPostRecord[]>([]);
  const [events, setEvents] = useState<LiveEvent[]>(() =>
    isSupabaseConfigured ? [] : sdaService.getEvents()
  );
  const [assignments, setAssignments] = useState<Record<string, AssignmentSubmission>>(() =>
    isSupabaseConfigured ? {} : sdaService.getAssignments()
  );
  const [certificates, setCertificates] = useState<Certificate[]>(() =>
    isSupabaseConfigured ? [] : sdaService.getCertificates()
  );
  const [themeVersions, setThemeVersions] = useState<ThemeVersionRecord[]>([]);
  const [externalApps, setExternalApps] = useState<ExternalAppRecord[]>([]);
  const [badges, setBadges] = useState<Badge[]>(() => sdaService.getBadges());
  const [leaderboard] = useState<LeaderboardEntry[]>(() =>
    sdaService.getLeaderboard()
  );
  const [automations, setAutomations] = useState<AutomationRule[]>(() =>
    sdaService.getAutomations()
  );
  const [broadcasts, setBroadcasts] = useState<Broadcast[]>(() => sdaService.getBroadcasts());
  const [messageTemplates, setMessageTemplates] = useState<MessageTemplateRecord[]>([]);
  const [broadcastRecords, setBroadcastRecords] = useState<BroadcastRecord[]>([]);
  const [outboxEvents, setOutboxEvents] = useState<OutboxEventRecord[]>([]);

  const loadSupabaseData = useCallback(async (uid: string | null) => {
    if (!supabase) return;

    // 1. Public Catalog: Courses -> Modules -> Lessons, Offers -> Plans -> Items, Checkout Pages, Coupons, Site Settings, Flipbooks, Community Resources, Live Events
    const [cRes, mRes, lRes, oRes, pRes, oiRes, cpRes, coupRes, ssRes, fbRes, crRes, evRes] = await Promise.all([
      supabase.from('courses').select('*').order('created_at'),
      supabase.from('modules').select('*').order('position'),
      supabase.from('lessons').select('*').order('position'),
      supabase.from('offers').select('*').order('created_at', { ascending: false }),
      supabase.from('offer_payment_plans').select('*').order('position'),
      supabase.from('offer_items').select('*'),
      supabase.from('checkout_pages').select('*').order('created_at', { ascending: false }),
      supabase.from('coupons').select('*').order('created_at', { ascending: false }),
      supabase.from('site_settings').select('*').eq('id', 'default').maybeSingle(),
      supabase.from('flipbook_resources').select('*').order('created_at'),
      supabase.from('community_resources').select('*').order('position'),
      supabase.from('live_events').select('*').order('created_at', { ascending: false }),
    ]);

    const extRes = await supabase.from('external_apps').select('*').order('created_at');
    if (extRes.data) {
      setExternalApps(
        extRes.data.map((a) => ({
          id: a.id,
          slug: a.slug,
          name: a.name,
          category: a.category,
          launchUrl: a.launch_url,
          ssoMode: a.sso_mode,
          requiredOfferIds: a.required_offer_ids ?? [],
          isActive: Boolean(a.is_active),
        }))
      );
    }

    if (ssRes.data) {
      setSiteSettings({
        id: ssRes.data.id,
        siteName: ssRes.data.site_name,
        tagline: ssRes.data.tagline,
        logoUrl: ssRes.data.logo_url ?? '',
        primaryColor: ssRes.data.primary_color ?? '#2563eb',
        navLinks: Array.isArray(ssRes.data.nav_links) ? ssRes.data.nav_links : DEFAULT_SITE_SETTINGS.navLinks,
      });
    }

    if (fbRes.data) {
      const mappedFlipbooks: FlipbookResource[] = fbRes.data.map((f) => ({
        id: f.id,
        courseId: f.course_id ?? '',
        title: f.title,
        description: f.description ?? '',
        s3PdfKey: f.s3_pdf_key ?? undefined,
        pages: Array.isArray(f.pages) ? f.pages : [],
      }));
      setFlipbooks(mappedFlipbooks);
    }

    if (crRes.data) {
      setCommunityResources(
        crRes.data.map((r) => ({
          id: r.id,
          title: r.title,
          description: r.description ?? '',
          category: r.category ?? 'Community',
          url: r.url,
          thumbnailUrl: r.thumbnail_url ?? undefined,
          sourceType: (r.source_type as 'community' | 'external' | 'affiliate') ?? 'community',
          badgeText: r.badge_text ?? undefined,
          isPublished: Boolean(r.is_published),
          position: r.position ?? 1,
        }))
      );
    }

    if (cRes.data) {
      const mappedCourses: Course[] = cRes.data.map((c) => {
        const mods = (mRes.data ?? [])
          .filter((m) => m.course_id === c.id)
          .map((m) => ({
            id: m.id,
            courseId: m.course_id,
            title: m.title,
            position: m.position,
            dripMode: (m.drip_mode as SectionDripMode) ?? 'none',
            dripOffsetDays: typeof m.drip_offset_days === 'number' ? m.drip_offset_days : 0,
            dripReleaseAt: m.drip_release_at ?? undefined,
            lessons: (lRes.data ?? [])
              .filter((l) => l.module_id === m.id)
              .map((l) => ({
                id: l.id,
                moduleId: l.module_id,
                courseId: l.course_id,
                title: l.title,
                summary: l.summary ?? '',
                mediaType: (l.media_type as LessonMediaType) ?? 'video',
                vimeoVideoId: l.vimeo_video_id ?? '',
                s3AudioKey: l.s3_audio_key ?? undefined,
                mediaUrl: l.media_url ?? undefined,
                articleContent: l.article_content ?? undefined,
                resources: Array.isArray(l.resources) ? (l.resources as LessonResourceItem[]) : [],
                durationSeconds: l.duration_seconds ?? 600,
                position: l.position,
                isPreview: Boolean(l.is_preview),
                dripDay: typeof l.drip_day === 'number' ? l.drip_day : 0,
                assignmentPrompt: l.assignment_prompt ?? undefined,
                keyTakeaways: Array.isArray(l.key_takeaways) ? l.key_takeaways : [],
              })),
          }));
        return {
          id: c.id,
          slug: c.slug,
          title: c.title,
          subtitle: c.subtitle ?? '',
          description: c.description ?? '',
          thumbnailUrl: c.thumbnail_url ?? '/images/course-arch.jpg',
          instructorName: c.instructor_name ?? 'Santosh',
          isPublished: c.is_published,
          modules: mods,
        };
      });
      setCourses(mappedCourses);
    }

    if (oRes.data) {
      const mappedOffers: Offer[] = oRes.data.map((o) => ({
        id: o.id,
        slug: o.slug,
        name: o.name,
        description: o.description ?? '',
        isFree: o.is_free,
        isActive: o.is_active,
        courseIds: (oiRes.data ?? [])
          .filter((oi) => oi.offer_id === o.id && oi.course_id)
          .map((oi) => oi.course_id),
        membershipIds: (oiRes.data ?? [])
          .filter((oi) => oi.offer_id === o.id && oi.membership_id)
          .map((oi) => oi.membership_id),
        paymentPlans: (pRes.data ?? [])
          .filter((pl) => pl.offer_id === o.id)
          .map((pl) => ({
            id: pl.id,
            offerId: pl.offer_id,
            label: pl.label,
            planType: pl.plan_type,
            amountInr: Math.round((pl.amount_paise ?? 0) / 100),
            installmentCount: pl.installment_count,
            razorpayPlanId: pl.razorpay_plan_id ?? undefined,
            isDefault: pl.is_default,
          })),
      }));
      setOffers(mappedOffers);
    }

    if (cpRes.data) {
      setCheckoutPages(
        cpRes.data.map((cp) => ({
          id: cp.id,
          slug: cp.slug,
          offerId: cp.offer_id,
          headline: cp.headline,
          subheadline: cp.subheadline ?? '',
          bannerUrl: cp.banner_url ?? '/images/course-arch.jpg',
          description: cp.description ?? '',
          highlights: Array.isArray(cp.highlights) ? cp.highlights : [],
          ctaText: cp.cta_text ?? 'Continue to Enrollment',
          allowCoupons: cp.allow_coupons ?? true,
          showTimer: cp.show_timer ?? false,
          timerDeadline: cp.timer_deadline ?? undefined,
          timerId: cp.timer_id ?? undefined,
          postPaymentRedirectUrl: cp.post_payment_redirect_url ?? undefined,
          isPublished: cp.is_published,
        }))
      );
    }

    if (coupRes.data) {
      setCoupons(
        coupRes.data.map((cp) => ({
          id: cp.id,
          code: cp.code,
          discountType: cp.discount_type === 'percent' ? 'percent' : 'flat_inr',
          discountValue:
            cp.discount_type === 'percent'
              ? cp.discount_value
              : Math.round(cp.discount_value / 100),
          offerId: cp.offer_id ?? undefined,
          maxUses: cp.max_uses ?? undefined,
          usedCount: cp.used_count,
          expiresAt: cp.expires_at ?? undefined,
          isActive: cp.is_active,
          isSecretKey: Boolean(cp.is_secret_key),
        }))
      );
    }

    if (evRes.data && evRes.data.length > 0) {
      setEvents(
        evRes.data.map((ev) => ({
          id: ev.id,
          title: ev.title,
          hostName: ev.host_name ?? 'Santosh Acharya',
          dateLabel: ev.date_label,
          timeLabel: ev.time_label,
          durationMinutes: ev.duration_minutes ?? 60,
          platform: (ev.platform as 'manual' | 'zoom' | 'demio') ?? 'manual',
          externalEventId: ev.external_event_id ?? undefined,
          meetingUrl: ev.meeting_url,
          description: ev.description ?? '',
          rsvpCount: ev.rsvp_count ?? 0,
          attendedCount: ev.attended_count ?? 0,
          replayViews: ev.replay_views ?? 0,
          revision: ev.revision ?? 1,
          status: (ev.status as LiveEvent['status']) ?? 'scheduled',
        }))
      );
    }

    setCatalogReady(true);

    if (!uid) {
      setUser(ANON_USER);
      setEntitlements([]);
      setOrders([]);
      setProgress({});
      setCertificates([]);
      setAffiliate(EMPTY_AFFILIATE);
      setCommissions([]);
      setPayouts([]);
      return;
    }

    const [affRes, comRes, payRes] = await Promise.all([
      supabase.from('affiliate_profiles').select('*').eq('user_id', uid).maybeSingle(),
      supabase.from('commission_ledger').select('*').eq('affiliate_user_id', uid).order('created_at', { ascending: false }),
      supabase.from('payout_requests').select('*').eq('affiliate_user_id', uid).order('created_at', { ascending: false }),
    ]);

    const ownCode = affRes.data?.referral_code ?? '';
    setAffiliate(
      affRes.data
        ? {
            userId: affRes.data.user_id,
            referralCode: affRes.data.referral_code,
            tier1RatePct: Number(affRes.data.tier1_rate_pct ?? 20),
            tier2RatePct: Number(affRes.data.tier2_rate_pct ?? 5),
            upiOrBank: affRes.data.upi_or_bank ?? '',
          }
        : EMPTY_AFFILIATE
    );
    setCommissions(
      (comRes.data ?? []).map((c) => ({
        id: c.id,
        affiliateUserId: c.affiliate_user_id,
        affiliateCode: ownCode,
        orderId: c.order_id,
        receiptId: c.receipt_id_snapshot ?? String(c.order_id).slice(0, 8),
        buyerName: c.buyer_name_snapshot ?? 'Verified Member',
        tier: (c.tier as 1 | 2) ?? 1,
        amountInr: Math.round(Number(c.amount_paise ?? 0) / 100),
        status: c.status,
        sourcePaymentId: c.source_payment_id ?? undefined,
        commissionRatePct: c.commission_rate_pct ? Number(c.commission_rate_pct) : undefined,
        reversedAt: c.reversed_at ?? undefined,
        createdAt: c.created_at,
      }))
    );
    setPayouts(
      (payRes.data ?? []).map((p) => ({
        id: p.id,
        affiliateCode: ownCode,
        amountInr: Math.round(Number(p.amount_paise ?? 0) / 100),
        upiOrBank: affRes.data?.upi_or_bank ?? '',
        status: p.status,
        createdAt: p.created_at,
      }))
    );

    // 2. Authenticated User Profile, Own Entitlements, Own Orders, Own Progress, Own Enrollments, Assignments, Event RSVPs & Community
    const [
      profRes,
      entRes,
      ordRes,
      progRes,
      enrRes,
      assignRes,
      regRes,
      grpRes,
      postRes,
      cmtRes,
      likeRes,
      schedRes,
    ] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', uid).maybeSingle(),
      supabase.from('entitlements').select('*').eq('user_id', uid),
      supabase.from('orders').select('*').eq('user_id', uid).order('created_at', { ascending: false }),
      supabase.from('lesson_progress').select('*').eq('user_id', uid),
      supabase.from('enrollments').select('*').eq('user_id', uid),
      supabase.from('assignment_attempts').select('*').eq('user_id', uid),
      supabase.from('event_registrations').select('event_id, state').eq('user_id', uid),
      supabase.from('community_groups').select('*').order('created_at'),
      supabase.from('community_posts').select('*').order('created_at', { ascending: false }),
      supabase.from('community_comments').select('*').order('created_at'),
      supabase.from('community_post_likes').select('*'),
      supabase.from('scheduled_posts').select('*').order('scheduled_for'),
    ]);

    if (grpRes.data && grpRes.data.length > 0) {
      setCommunityGroups(
        grpRes.data.map((g) => ({
          id: g.id,
          slug: g.slug,
          name: g.name,
          description: g.description ?? '',
          isPrivate: Boolean(g.is_private),
          isAnnouncementOnly: Boolean(g.is_announcement_only),
          allowedOfferIds: Array.isArray(g.allowed_offer_ids) ? g.allowed_offer_ids : [],
          excludedOfferIds: Array.isArray(g.excluded_offer_ids) ? g.excluded_offer_ids : [],
        }))
      );
    }

    if (postRes.data && postRes.data.length > 0) {
      const allCmts = cmtRes.data ?? [];
      const allLikes = likeRes.data ?? [];
      setPosts(
        postRes.data.map((p) => {
          const pLikes = allLikes.filter((l) => l.post_id === p.id);
          return {
            id: p.id,
            groupId: p.group_id ?? undefined,
            spaceSlug: p.space_slug,
            authorName: p.author_name,
            authorInitials: p.author_initials,
            title: p.title,
            body: p.body,
            likes: pLikes.length || (p.likes_count ?? 0),
            likedByMe: pLikes.some((l) => l.user_id === uid),
            comments: allCmts
              .filter((c) => c.post_id === p.id)
              .map((c) => ({
                id: c.id,
                authorName: c.author_name,
                body: c.body,
                createdAt: c.created_at,
              })),
            createdAt: p.created_at,
          };
        })
      );
    }

    if (schedRes.data) {
      setScheduledPosts(
        schedRes.data.map((s) => ({
          id: s.id,
          spaceSlug: s.space_slug,
          groupId: s.group_id ?? undefined,
          title: s.title,
          body: s.body,
          scheduledFor: s.scheduled_for,
          status: s.status,
          publishedPostId: s.published_post_id ?? undefined,
        }))
      );
    }

    if (regRes.data) {
      const regSet = new Set(
        regRes.data.filter((r) => r.state === 'registered').map((r) => r.event_id)
      );
      setEvents((prev) => prev.map((ev) => ({ ...ev, rsvpedByMe: regSet.has(ev.id) })));
    }

    if (enrRes.data) {
      setEnrollments(
        enrRes.data.map((en) => ({
          id: en.id,
          userId: en.user_id,
          courseId: en.course_id,
          dripAnchorAt: en.drip_anchor_at,
          state: en.state,
        }))
      );
    }

    if (assignRes.data) {
      const aMap: Record<string, AssignmentSubmission> = {};
      for (const a of assignRes.data) {
        aMap[a.lesson_id] = {
          lessonId: a.lesson_id,
          responseText: a.response_text,
          submittedAt: a.updated_at ?? a.created_at,
          status: a.status,
          feedback: a.feedback ?? undefined,
        };
      }
      setAssignments(aMap);
    }

    const role = (profRes.data?.role as 'member' | 'admin') ?? 'member';
    setUser({
      id: uid,
      email: profRes.data?.email ?? '',
      fullName: profRes.data?.full_name ?? 'Member',
      phone: profRes.data?.phone ?? '',
      role,
      streakDays: 14,
      points: 650,
    });

    if (entRes.data) {
      setEntitlements(
        entRes.data.map((e) => ({
          id: e.id,
          userId: e.user_id,
          courseId: e.course_id,
          offerId: e.offer_id,
          orderId: e.order_id ?? '',
          sourceType: e.source_type ?? undefined,
          sourceId: e.source_id ?? undefined,
          status: e.status,
          grantedAt: e.granted_at,
          startsAt: e.starts_at ?? undefined,
          expiresAt: e.expires_at ?? undefined,
          revokedAt: e.revoked_at ?? undefined,
        }))
      );
    }

    if (ordRes.data) {
      setOrders(
        ordRes.data.map((o) => ({
          id: o.id,
          contactId: o.contact_id,
          userId: o.user_id,
          offerId: o.offer_id,
          paymentPlanId: o.payment_plan_id,
          checkoutPageId: o.checkout_page_id ?? undefined,
          couponCode: o.coupon_code ?? undefined,
          baseAmountInr: Math.round((o.base_amount_paise ?? 0) / 100),
          discountInr: Math.round((o.discount_paise ?? 0) / 100),
          finalAmountInr: Math.round((o.final_amount_paise ?? 0) / 100),
          status: o.status,
          razorpayOrderId: o.razorpay_order_id ?? undefined,
          razorpaySubscriptionId: o.razorpay_subscription_id ?? undefined,
          razorpayPaymentId: o.razorpay_payment_id ?? undefined,
          receiptId: o.receipt_id,
          createdAt: o.created_at,
        }))
      );
    }

    if (progRes.data) {
      const map: Record<string, LessonProgress> = {};
      for (const p of progRes.data) {
        map[p.lesson_id] = {
          lessonId: p.lesson_id,
          completed: p.completed,
          watchedSeconds: p.watched_seconds,
        };
      }
      setProgress(map);
    }

    if (role !== 'admin') {
      const { data: userCerts } = await supabase
        .from('certificates')
        .select('*')
        .eq('user_id', uid)
        .order('issued_at', { ascending: false });
      if (userCerts) {
        setCertificates(
          userCerts.map((c) => ({
            id: c.id,
            userId: c.user_id,
            courseId: c.course_id,
            courseTitle: c.course_title_snapshot,
            recipientName: c.recipient_name_snapshot,
            certificateCode: c.certificate_code,
            status: c.status,
            revokedAt: c.revoked_at ?? undefined,
            revokedReason: c.revoked_reason ?? undefined,
            issuedAt: c.issued_at,
          }))
        );
      }
    }

    // 3. If Admin: load all contacts, orders, profiles, integrations, and communication logs
    if (role === 'admin') {
      const [allProf, allCont, allOrd, intRes, logRes, supRes, tplRes, bcRes, outRes, certRes, tvRes] = await Promise.all([
        supabase.from('profiles').select('*').order('created_at', { ascending: false }),
        supabase.from('contacts').select('*').order('created_at', { ascending: false }),
        supabase.from('orders').select('*').order('created_at', { ascending: false }),
        supabase.from('integration_settings').select('*'),
        supabase.from('communication_logs').select('*').order('created_at', { ascending: false }).limit(50),
        supabase.from('communication_suppressions').select('*').order('created_at', { ascending: false }),
        supabase.from('message_templates').select('*').order('created_at', { ascending: false }),
        supabase.from('broadcasts').select('*').order('created_at', { ascending: false }).limit(30),
        supabase.from('outbox_events').select('*').order('created_at', { ascending: false }).limit(50),
        supabase.from('certificates').select('*').order('issued_at', { ascending: false }),
        supabase.from('theme_versions').select('*').order('version_number', { ascending: false }),
      ]);

      if (certRes.data) {
        setCertificates(
          certRes.data.map((c) => ({
            id: c.id,
            userId: c.user_id,
            courseId: c.course_id,
            courseTitle: c.course_title_snapshot,
            recipientName: c.recipient_name_snapshot,
            certificateCode: c.certificate_code,
            status: c.status,
            revokedAt: c.revoked_at ?? undefined,
            revokedReason: c.revoked_reason ?? undefined,
            issuedAt: c.issued_at,
          }))
        );
      }

      if (tvRes.data) {
        setThemeVersions(
          tvRes.data.map((tv) => ({
            id: tv.id,
            versionNumber: Number(tv.version_number),
            label: tv.label,
            snapshot: tv.snapshot as SiteSettings,
            isPublished: Boolean(tv.is_published),
            createdAt: tv.created_at,
          }))
        );
      }

      if (tplRes.data) {
        setMessageTemplates(
          tplRes.data.map((t) => ({
            id: t.id,
            name: t.name,
            channel: t.channel as 'email_resend' | 'whatsapp_wati',
            triggerEvent: t.trigger_event,
            subjectOrTemplate: t.subject_or_template,
            body: t.body,
            isActive: Boolean(t.is_active),
          }))
        );
      }

      if (bcRes.data) {
        setBroadcastRecords(
          bcRes.data.map((b) => ({
            id: b.id,
            title: b.title,
            channel: b.channel as 'email_resend' | 'whatsapp_wati',
            templateId: b.template_id ?? undefined,
            subjectOrTemplate: b.subject_or_template,
            body: b.body,
            includeOfferIds: b.include_offer_ids ?? [],
            excludeOfferIds: b.exclude_offer_ids ?? [],
            status: b.status,
            totalTargeted: Number(b.total_targeted ?? 0),
            sentCount: Number(b.sent_count ?? 0),
            suppressedCount: Number(b.suppressed_count ?? 0),
            failedCount: Number(b.failed_count ?? 0),
            sentAt: b.sent_at ?? undefined,
            createdAt: b.created_at,
          }))
        );
      }

      if (outRes.data) {
        setOutboxEvents(
          outRes.data.map((o) => ({
            id: o.id,
            eventType: o.event_type,
            aggregateType: o.aggregate_type,
            aggregateId: o.aggregate_id,
            payload: (o.payload ?? {}) as Record<string, unknown>,
            status: o.status,
            attempts: Number(o.attempts ?? 0),
            maxAttempts: Number(o.max_attempts ?? 5),
            lastError: o.last_error ?? undefined,
            nextRetryAt: o.next_retry_at ?? undefined,
            createdAt: o.created_at,
            processedAt: o.processed_at ?? undefined,
          }))
        );
      }

      if (supRes.data) {
        setSuppressions(
          supRes.data.map((s) => ({
            id: s.id,
            channel: s.channel as 'email' | 'whatsapp',
            identifier: s.identifier,
            reason: s.reason,
            source: s.source,
            createdAt: s.created_at,
          }))
        );
      }

      if (allProf.data) {
        setAllProfiles(
          allProf.data.map((p) => ({
            id: p.id,
            email: p.email,
            fullName: p.full_name ?? '',
            phone: p.phone ?? '',
            role: p.role,
            streakDays: 0,
            points: 0,
          }))
        );
      }
      if (allCont.data) {
        setContacts(
          allCont.data.map((c) => ({
            id: c.id,
            fullName: c.full_name,
            email: c.email,
            phone: c.phone,
            sourceCheckoutSlug: c.source_checkout_slug ?? '',
            referredByCode: c.referred_by_code ?? undefined,
            status: c.status,
            createdAt: c.created_at,
          }))
        );
      }
      if (allOrd.data) {
        setOrders(
          allOrd.data.map((o) => ({
            id: o.id,
            contactId: o.contact_id,
            userId: o.user_id,
            offerId: o.offer_id,
            paymentPlanId: o.payment_plan_id,
            checkoutPageId: o.checkout_page_id ?? undefined,
            couponCode: o.coupon_code ?? undefined,
            baseAmountInr: Math.round((o.base_amount_paise ?? 0) / 100),
            discountInr: Math.round((o.discount_paise ?? 0) / 100),
            finalAmountInr: Math.round((o.final_amount_paise ?? 0) / 100),
            status: o.status,
            razorpayOrderId: o.razorpay_order_id ?? undefined,
            razorpaySubscriptionId: o.razorpay_subscription_id ?? undefined,
            razorpayPaymentId: o.razorpay_payment_id ?? undefined,
            receiptId: o.receipt_id,
            createdAt: o.created_at,
          }))
        );
      }
      if (intRes.data) {
        setIntegrations(
          intRes.data.map((i) => ({
            id: i.id,
            displayName: i.display_name,
            isEnabled: i.is_enabled,
            config: i.config ?? {},
          }))
        );
      }
      if (logRes.data) {
        setCommLogs(
          logRes.data.map((l) => ({
            id: l.id,
            channel: l.channel,
            recipient: l.recipient,
            subjectOrTemplate: l.subject_or_template,
            offerId: l.offer_id ?? undefined,
            status: l.status,
            createdAt: l.created_at,
          }))
        );
      }
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    supabase.auth.getSession().then(({ data }) => {
      const uid = data.session?.user?.id ?? null;
      setIsAuthenticated(Boolean(uid));
      loadSupabaseData(uid).finally(() => {
        setCatalogReady(true);
        setAuthReady(true);
      });
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      const uid = session?.user?.id ?? null;
      setIsAuthenticated(Boolean(uid));
      loadSupabaseData(uid);
    });

    return () => sub.subscription.unsubscribe();
  }, [loadSupabaseData]);

  const signOut = async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    setIsAuthenticated(false);
    setUser(ANON_USER);
    setEntitlements([]);
    setOrders([]);
    setProgress({});
    setCertificates([]);
    setAffiliate(EMPTY_AFFILIATE);
    setCommissions([]);
    setPayouts([]);
  };

  const updateProfile = async (fullName: string, phone: string) => {
    const updated = { ...user, fullName: fullName.trim(), phone: phone.trim() };
    setUser(updated);
    if (isSupabaseConfigured && supabase) {
      await supabase
        .from('profiles')
        .update({ full_name: updated.fullName, phone: updated.phone, updated_at: new Date().toISOString() })
        .eq('id', user.id);
    } else {
      sdaService.saveUser(updated);
    }
  };

  const saveSiteSettings = async (settings: SiteSettings) => {
    setSiteSettings(settings);
    if (isSupabaseConfigured && supabase) {
      await supabase.from('site_settings').upsert({
        id: 'default',
        site_name: settings.siteName,
        tagline: settings.tagline,
        logo_url: settings.logoUrl,
        primary_color: settings.primaryColor,
        nav_links: settings.navLinks,
        updated_at: new Date().toISOString(),
      });
    }
  };

  const uploadPublicAsset = async (file: File, folder: string): Promise<string> => {
    if (isSupabaseConfigured && supabase) {
      const ext = file.name.split('.').pop() || 'png';
      const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
      const { error } = await supabase.storage
        .from('sda-public-assets')
        .upload(path, file, { upsert: true });
      if (error) throw error;
      const { data } = supabase.storage.from('sda-public-assets').getPublicUrl(path);
      return data.publicUrl;
    }
    return URL.createObjectURL(file);
  };

  const awardPoints = (delta: number, unlockBadgeId?: string) => {
    setUser((prev) => ({ ...prev, points: Math.max(0, prev.points + delta) }));
    if (unlockBadgeId) {
      setBadges((prev) => prev.map((b) => (b.id === unlockBadgeId ? { ...b, earned: true } : b)));
    }
  };

  const hasCourseAccess = (courseId: string) =>
    resolveCourseAccess({
      userId: user.id,
      userRole: user.role,
      courseId,
      entitlements,
    }).allowed;

  const getCourseProgress = (courseId: string) => {
    const course = courses.find((c) => c.id === courseId);
    if (!course) return { completed: 0, total: 0, percent: 0 };
    const lessons = course.modules.flatMap((m) => m.lessons);
    const total = lessons.length;
    const completed = lessons.filter((l) => progress[l.id]?.completed).length;
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { completed, total, percent };
  };

  const toggleLessonComplete = async (lessonId: string) => {
    const current = progress[lessonId];
    const nowCompleted = !current?.completed;
    const next: Record<string, LessonProgress> = {
      ...progress,
      [lessonId]: {
        lessonId,
        completed: nowCompleted,
        watchedSeconds: current?.watchedSeconds ?? 0,
      },
    };
    setProgress(next);

    if (isSupabaseConfigured && supabase) {
      await supabase.from('lesson_progress').upsert(
        { user_id: user.id, lesson_id: lessonId, completed: nowCompleted, updated_at: new Date().toISOString() },
        { onConflict: 'user_id,lesson_id' }
      );
    } else {
      sdaService.saveProgress(next);
    }

    if (nowCompleted) {
      awardPoints(50, 'b-2');
      const targetCourse = courses.find((c) =>
        c.modules.some((m) => m.lessons.some((l) => l.id === lessonId))
      );
      if (targetCourse) {
        const allLessons = targetCourse.modules.flatMap((m) => m.lessons);
        const allDone =
          allLessons.length > 0 && allLessons.every((l) => next[l.id]?.completed);
        if (allDone) {
          const { issued, created } = issueCertificateSnapshot(certificates, {
            userId: user.id,
            courseId: targetCourse.id,
            recipientName: user.fullName || user.email,
            courseTitle: targetCourse.title,
          });
          if (created) {
            setCertificates((prev) => [issued, ...prev]);
            if (isSupabaseConfigured && supabase) {
              const { data: certRow } = await supabase
                .from('certificates')
                .upsert(
                  {
                    user_id: user.id,
                    course_id: targetCourse.id,
                    certificate_code: issued.certificateCode,
                    recipient_name_snapshot: issued.recipientName,
                    course_title_snapshot: issued.courseTitle,
                    status: 'active',
                  },
                  { onConflict: 'user_id,course_id' }
                )
                .select()
                .single();
              if (certRow?.id) {
                setCertificates((prev) =>
                  prev.map((c) => (c.id === issued.id ? { ...c, id: certRow.id } : c))
                );
              }
            }
          }
        }
      }
    }
  };

  const captureLead = async (input: {
    fullName: string;
    email: string;
    phone: string;
    sourceCheckoutSlug: string;
    referredByCode?: string;
  }): Promise<Contact> => {
    const normalizedEmail = input.email.trim().toLowerCase();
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

    if (isSupabaseConfigured && supabase) {
      // Edge function create-order handles server-side contact upsert + CRM sync;
      // also fire CRM webhook log if configured
      await supabase.functions.invoke('send-communication', {
        body: {
          channel: 'crm_webhook',
          recipient: normalizedEmail,
          subjectOrTemplate: 'lead_captured',
          payload: created,
        },
      }).catch(() => {});
      return created;
    }

    const latestContacts = sdaService.getContacts();
    const existing = latestContacts.find((c) => c.email === normalizedEmail);
    const next = existing
      ? latestContacts.map((c) => (c.id === existing.id ? { ...c, fullName: created.fullName, phone: created.phone } : c))
      : [created, ...latestContacts];
    setContacts(next);
    sdaService.saveContacts(next);
    return existing ?? created;
  };

  const createPendingOrder = async (input: {
    contactId: string;
    offerId: string;
    paymentPlanId: string;
    checkoutPageId?: string;
    couponCode?: string;
    referredByCode?: string;
  }): Promise<Order> => {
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
    if (!isSupabaseConfigured) sdaService.saveOrders(nextOrders);
    return newOrder;
  };

  const confirmOrderAndGrantEntitlements = async (
    orderId: string,
    razorpayPaymentId?: string
  ): Promise<Order | null> => {
    const latestOrders = isSupabaseConfigured ? orders : sdaService.getOrders();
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
    if (!isSupabaseConfigured) sdaService.saveOrders(nextOrders);

    const offer = offers.find((o) => o.id === order.offerId);
    if (offer) {
      const courseIds = sdaService.resolveOfferCourseIds(offer, memberships);
      const nextEnt = [...(isSupabaseConfigured ? entitlements : sdaService.getEntitlements())];
      for (const cid of courseIds) {
        if (!nextEnt.some((e) => e.userId === order.userId && e.courseId === cid && e.status === 'active')) {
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
      if (!isSupabaseConfigured) sdaService.saveEntitlements(nextEnt);
    }

    return paidOrder;
  };

  const refundOrderAndRevoke = async (orderId: string) => {
    const nextOrders = orders.map((o) =>
      o.id === orderId ? { ...o, status: 'refunded' as const } : o
    );
    setOrders(nextOrders);
    if (isSupabaseConfigured && supabase) {
      await supabase.from('orders').update({ status: 'refunded' }).eq('id', orderId);
      await supabase.from('entitlements').update({ status: 'revoked' }).eq('order_id', orderId);
    } else {
      sdaService.saveOrders(nextOrders);
    }
    setEntitlements((prev) =>
      prev.map((e) => (e.orderId === orderId ? { ...e, status: 'revoked' } : e))
    );
  };

  const syncCourseAccess = async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.functions.invoke('sync-access').catch(() => {});
      await loadSupabaseData(user.id);
      return { restoredCount: 0 };
    }
    return { restoredCount: 0 };
  };

  const addOffer = async (
    offer: Offer,
    checkoutSlug?: string,
    bannerUrl?: string,
    redirectUrl?: string
  ) => {
    if (isSupabaseConfigured && supabase) {
      const { data: createdOffer, error } = await supabase
        .from('offers')
        .insert({
          slug: offer.slug,
          name: offer.name,
          description: offer.description,
          is_free: offer.isFree,
          is_active: true,
        })
        .select()
        .single();
      if (error || !createdOffer) throw error ?? new Error('Failed to create offer');

      for (const p of offer.paymentPlans) {
        await supabase.from('offer_payment_plans').insert({
          offer_id: createdOffer.id,
          label: p.label,
          plan_type: p.planType,
          amount_paise: p.amountInr * 100,
          installment_count: p.installmentCount,
          razorpay_plan_id: p.razorpayPlanId ?? null,
          is_default: Boolean(p.isDefault),
        });
      }

      for (const cid of offer.courseIds) {
        await supabase.from('offer_items').insert({
          offer_id: createdOffer.id,
          item_type: 'course',
          course_id: cid,
        });
      }

      // Automatically create linked Checkout Page when Offer is created
      const slugToUse = checkoutSlug || offer.slug;
      await supabase.from('checkout_pages').insert({
        slug: slugToUse,
        offer_id: createdOffer.id,
        headline: offer.name,
        subheadline: offer.description,
        banner_url: bannerUrl || '/images/course-arch.jpg',
        description: offer.description,
        post_payment_redirect_url: redirectUrl || null,
        is_published: true,
      });

      await loadSupabaseData(user.id);
      return;
    }

    const next = [offer, ...offers];
    setOffers(next);
    sdaService.saveOffers(next);

    const autoPage: CheckoutPage = {
      id: `chk-${Date.now()}`,
      slug: checkoutSlug || offer.slug,
      offerId: offer.id,
      headline: offer.name,
      subheadline: offer.description,
      bannerUrl: bannerUrl || '/images/course-arch.jpg',
      description: offer.description,
      postPaymentRedirectUrl: redirectUrl || undefined,
      isPublished: true,
    };
    const nextPages = [autoPage, ...checkoutPages];
    setCheckoutPages(nextPages);
    sdaService.saveCheckoutPages(nextPages);
  };

  const saveOfferAndCheckout = async (input: {
    existingOfferId?: string;
    offer: Offer;
    checkoutPage: Omit<CheckoutPage, 'id' | 'offerId'>;
  }) => {
    const { existingOfferId, offer, checkoutPage } = input;
    if (isSupabaseConfigured && supabase) {
      let offerId = existingOfferId;
      if (existingOfferId) {
        const { error } = await supabase
          .from('offers')
          .update({
            slug: offer.slug,
            name: offer.name,
            description: offer.description,
            is_free: offer.isFree,
            is_active: offer.isActive,
          })
          .eq('id', existingOfferId);
        if (error) throw error;

        await supabase.from('offer_payment_plans').delete().eq('offer_id', existingOfferId);
        await supabase.from('offer_items').delete().eq('offer_id', existingOfferId);
      } else {
        const { data: created, error } = await supabase
          .from('offers')
          .insert({
            slug: offer.slug,
            name: offer.name,
            description: offer.description,
            is_free: offer.isFree,
            is_active: offer.isActive,
          })
          .select()
          .single();
        if (error || !created) throw error ?? new Error('Failed to create offer');
        offerId = created.id;
      }

      for (let i = 0; i < offer.paymentPlans.length; i++) {
        const p = offer.paymentPlans[i];
        await supabase.from('offer_payment_plans').insert({
          offer_id: offerId,
          label: p.label,
          plan_type: p.planType,
          amount_paise: p.amountInr * 100,
          installment_count: p.installmentCount,
          razorpay_plan_id: p.razorpayPlanId ?? null,
          is_default: i === 0 || Boolean(p.isDefault),
          position: i + 1,
        });
      }

      for (const cid of offer.courseIds) {
        await supabase.from('offer_items').insert({
          offer_id: offerId,
          item_type: 'course',
          course_id: cid,
        });
      }

      const { data: existingPage } = await supabase
        .from('checkout_pages')
        .select('id')
        .eq('offer_id', offerId!)
        .maybeSingle();

      const pagePayload = {
        slug: checkoutPage.slug,
        offer_id: offerId!,
        headline: checkoutPage.headline,
        subheadline: checkoutPage.subheadline,
        banner_url: checkoutPage.bannerUrl,
        description: checkoutPage.description,
        highlights: checkoutPage.highlights ?? [],
        cta_text: checkoutPage.ctaText ?? 'Continue to Enrollment',
        allow_coupons: checkoutPage.allowCoupons ?? true,
        show_timer: checkoutPage.showTimer ?? false,
        timer_deadline: checkoutPage.timerDeadline ?? null,
        post_payment_redirect_url: checkoutPage.postPaymentRedirectUrl || null,
        is_published: checkoutPage.isPublished,
      };

      if (existingPage) {
        await supabase.from('checkout_pages').update(pagePayload).eq('id', existingPage.id);
      } else {
        await supabase.from('checkout_pages').insert(pagePayload);
      }

      await loadSupabaseData(user.id);
      return;
    }

    // Local fallback
    const savedOffer = { ...offer, id: existingOfferId ?? offer.id };
    const nextOffers = existingOfferId
      ? offers.map((o) => (o.id === existingOfferId ? savedOffer : o))
      : [savedOffer, ...offers];
    setOffers(nextOffers);
    sdaService.saveOffers(nextOffers);

    const existingPage = checkoutPages.find((cp) => cp.offerId === savedOffer.id);
    const savedPage: CheckoutPage = {
      ...checkoutPage,
      id: existingPage?.id ?? `chk-${Date.now()}`,
      offerId: savedOffer.id,
    };
    const nextPages = existingPage
      ? checkoutPages.map((cp) => (cp.id === existingPage.id ? savedPage : cp))
      : [savedPage, ...checkoutPages];
    setCheckoutPages(nextPages);
    sdaService.saveCheckoutPages(nextPages);
  };

  const deleteOffer = async (offerId: string) => {
    if (isSupabaseConfigured && supabase) {
      await supabase.from('checkout_pages').delete().eq('offer_id', offerId);
      await supabase.from('offers').delete().eq('id', offerId);
      await loadSupabaseData(user.id);
      return;
    }
    setOffers((prev) => prev.filter((o) => o.id !== offerId));
    setCheckoutPages((prev) => prev.filter((cp) => cp.offerId !== offerId));
  };

  const addCheckoutPage = async (page: CheckoutPage) => {
    if (isSupabaseConfigured && supabase) {
      await supabase.from('checkout_pages').insert({
        slug: page.slug,
        offer_id: page.offerId,
        headline: page.headline,
        subheadline: page.subheadline,
        banner_url: page.bannerUrl,
        description: page.description,
        post_payment_redirect_url: page.postPaymentRedirectUrl ?? null,
        is_published: page.isPublished,
      });
      await loadSupabaseData(user.id);
      return;
    }
    const next = [page, ...checkoutPages];
    setCheckoutPages(next);
    sdaService.saveCheckoutPages(next);
  };

  const addCoupon = async (coupon: Coupon) => {
    if (isSupabaseConfigured && supabase) {
      await supabase.from('coupons').insert({
        code: coupon.code,
        discount_type: coupon.discountType === 'percent' ? 'percent' : 'flat_paise',
        discount_value:
          coupon.discountType === 'percent' ? coupon.discountValue : coupon.discountValue * 100,
        offer_id: coupon.offerId ?? null,
        is_active: true,
      });
      await loadSupabaseData(user.id);
      return;
    }
    const next = [coupon, ...coupons];
    setCoupons(next);
    sdaService.saveCoupons(next);
  };

  const saveCoupon: SdaContextValue['saveCoupon'] = async (coupon) => {
    const cleanCode = coupon.code.trim().toUpperCase();
    if (isSupabaseConfigured && supabase) {
      const payload = {
        code: cleanCode,
        discount_type: coupon.discountType === 'percent' ? 'percent' : 'flat_paise',
        discount_value:
          coupon.discountType === 'percent' ? coupon.discountValue : coupon.discountValue * 100,
        offer_id: coupon.offerId || null,
        max_uses: coupon.maxUses || null,
        expires_at: coupon.expiresAt || null,
        is_active: coupon.isActive,
        is_secret_key: Boolean(coupon.isSecretKey),
      };
      if (coupon.id) {
        const { error } = await supabase.from('coupons').update(payload).eq('id', coupon.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('coupons').insert(payload);
        if (error) throw error;
      }
      await loadSupabaseData(user.id);
      return;
    }
    const id = coupon.id ?? `coup-${Date.now()}`;
    const nextItem: Coupon = { ...coupon, id, code: cleanCode, usedCount: coupon.usedCount ?? 0 };
    const next = coupon.id
      ? coupons.map((c) => (c.id === id ? nextItem : c))
      : [nextItem, ...coupons];
    setCoupons(next);
    sdaService.saveCoupons(next);
  };

  const toggleCouponActive: SdaContextValue['toggleCouponActive'] = async (couponId, isActive) => {
    if (isSupabaseConfigured && supabase) {
      await supabase.from('coupons').update({ is_active: isActive }).eq('id', couponId);
      await loadSupabaseData(user.id);
      return;
    }
    const next = coupons.map((c) => (c.id === couponId ? { ...c, isActive } : c));
    setCoupons(next);
    sdaService.saveCoupons(next);
  };

  const deleteCoupon: SdaContextValue['deleteCoupon'] = async (couponId) => {
    if (isSupabaseConfigured && supabase) {
      await supabase.from('coupons').delete().eq('id', couponId);
      await loadSupabaseData(user.id);
      return;
    }
    const next = coupons.filter((c) => c.id !== couponId);
    setCoupons(next);
    sdaService.saveCoupons(next);
  };

  const addCourseWithLesson = async (input: {
    title: string;
    subtitle: string;
    mediaType?: 'video' | 'audio';
    vimeoVideoId: string;
    s3AudioKey?: string;
    lessonTitle: string;
  }) => {
    const slug = input.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    if (isSupabaseConfigured && supabase) {
      const { data: courseRow } = await supabase
        .from('courses')
        .insert({
          slug,
          title: input.title.trim(),
          subtitle: input.subtitle.trim(),
          thumbnail_url: '/images/course-arch.jpg',
          instructor_name: user.fullName,
          is_published: true,
        })
        .select()
        .single();
      if (courseRow) {
        const { data: modRow } = await supabase
          .from('modules')
          .insert({ course_id: courseRow.id, title: 'Module 1', position: 1 })
          .select()
          .single();
        if (modRow) {
          await supabase.from('lessons').insert({
            module_id: modRow.id,
            course_id: courseRow.id,
            title: input.lessonTitle.trim(),
            media_type: input.mediaType ?? 'video',
            vimeo_video_id: input.vimeoVideoId.trim() || '76979871',
            s3_audio_key: input.s3AudioKey?.trim() || null,
            duration_seconds: 600,
            position: 1,
            is_preview: true,
          });
        }
      }
      await loadSupabaseData(user.id);
      return;
    }
    const newCourse: Course = {
      id: `course-${Date.now()}`,
      slug,
      title: input.title.trim(),
      subtitle: input.subtitle.trim(),
      description: input.subtitle.trim(),
      thumbnailUrl: '/images/course-arch.jpg',
      instructorName: user.fullName,
      isPublished: true,
      modules: [
        {
          id: `mod-${Date.now()}`,
          courseId: `course-${Date.now()}`,
          title: 'Module 1',
          position: 1,
          lessons: [
            {
              id: `les-${Date.now()}`,
              moduleId: `mod-${Date.now()}`,
              courseId: `course-${Date.now()}`,
              title: input.lessonTitle.trim(),
              summary: input.subtitle.trim(),
              vimeoVideoId: input.vimeoVideoId.trim() || '76979871',
              durationSeconds: 600,
              position: 1,
              isPreview: true,
              keyTakeaways: [],
            },
          ],
        },
      ],
    };
    setCourses((prev) => [newCourse, ...prev]);
  };

  const saveCourse: SdaContextValue['saveCourse'] = async (input) => {
    const cleanSlug =
      input.slug
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9-]+/g, '-')
        .replace(/^-|-$/g, '') || `course-${Date.now()}`;

    if (isSupabaseConfigured && supabase) {
      const payload = {
        slug: cleanSlug,
        title: input.title.trim(),
        subtitle: input.subtitle.trim(),
        description: input.description.trim(),
        thumbnail_url: input.thumbnailUrl.trim() || '/images/course-arch.jpg',
        instructor_name: input.instructorName.trim() || user.fullName,
        is_published: input.isPublished,
      };
      if (input.id) {
        const { error } = await supabase.from('courses').update(payload).eq('id', input.id);
        if (error) throw error;
        await loadSupabaseData(user.id);
        return input.id;
      }
      const { data, error } = await supabase.from('courses').insert(payload).select('id').single();
      if (error || !data) throw error ?? new Error('Failed to create course');
      await loadSupabaseData(user.id);
      return data.id;
    }

    const id = input.id ?? `course-${Date.now()}`;
    setCourses((prev) => {
      const exists = prev.some((c) => c.id === id);
      if (exists) {
        return prev.map((c) =>
          c.id === id
            ? {
                ...c,
                slug: cleanSlug,
                title: input.title.trim(),
                subtitle: input.subtitle.trim(),
                description: input.description.trim(),
                thumbnailUrl: input.thumbnailUrl.trim() || '/images/course-arch.jpg',
                instructorName: input.instructorName.trim() || user.fullName,
                isPublished: input.isPublished,
              }
            : c
        );
      }
      return [
        {
          id,
          slug: cleanSlug,
          title: input.title.trim(),
          subtitle: input.subtitle.trim(),
          description: input.description.trim(),
          thumbnailUrl: input.thumbnailUrl.trim() || '/images/course-arch.jpg',
          instructorName: input.instructorName.trim() || user.fullName,
          isPublished: input.isPublished,
          modules: [],
        },
        ...prev,
      ];
    });
    return id;
  };

  const deleteCourse: SdaContextValue['deleteCourse'] = async (courseId) => {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('courses').delete().eq('id', courseId);
      if (error) throw error;
      await loadSupabaseData(user.id);
      return;
    }
    setCourses((prev) => prev.filter((c) => c.id !== courseId));
  };

  const saveModule: SdaContextValue['saveModule'] = async (input) => {
    if (isSupabaseConfigured && supabase) {
      const payload = {
        course_id: input.courseId,
        title: input.title.trim(),
        position: input.position,
        drip_mode: input.dripMode ?? 'none',
        drip_offset_days: input.dripOffsetDays ?? 0,
        drip_release_at: input.dripReleaseAt || null,
      };
      if (input.id) {
        const { error } = await supabase.from('modules').update(payload).eq('id', input.id);
        if (error) throw error;
        await loadSupabaseData(user.id);
        return input.id;
      }
      const { data, error } = await supabase.from('modules').insert(payload).select('id').single();
      if (error || !data) throw error ?? new Error('Failed to create section');
      await loadSupabaseData(user.id);
      return data.id;
    }

    const id = input.id ?? `mod-${Date.now()}`;
    setCourses((prev) =>
      prev.map((c) => {
        if (c.id !== input.courseId) return c;
        const exists = c.modules.some((m) => m.id === id);
        const modules = exists
          ? c.modules.map((m) =>
              m.id === id
                ? {
                    ...m,
                    title: input.title.trim(),
                    position: input.position,
                    dripMode: input.dripMode ?? m.dripMode ?? 'none',
                    dripOffsetDays: input.dripOffsetDays ?? m.dripOffsetDays ?? 0,
                    dripReleaseAt: input.dripReleaseAt ?? m.dripReleaseAt,
                  }
                : m
            )
          : [
              ...c.modules,
              {
                id,
                courseId: input.courseId,
                title: input.title.trim(),
                position: input.position,
                dripMode: input.dripMode ?? 'none',
                dripOffsetDays: input.dripOffsetDays ?? 0,
                dripReleaseAt: input.dripReleaseAt,
                lessons: [],
              },
            ];
        return { ...c, modules: modules.sort((a, b) => a.position - b.position) };
      })
    );
    return id;
  };

  const deleteModule: SdaContextValue['deleteModule'] = async (moduleId) => {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('modules').delete().eq('id', moduleId);
      if (error) throw error;
      await loadSupabaseData(user.id);
      return;
    }
    setCourses((prev) =>
      prev.map((c) => ({ ...c, modules: c.modules.filter((m) => m.id !== moduleId) }))
    );
  };

  const saveLesson: SdaContextValue['saveLesson'] = async (input) => {
    if (isSupabaseConfigured && supabase) {
      const payload = {
        module_id: input.moduleId,
        course_id: input.courseId,
        title: input.title.trim(),
        summary: input.summary.trim(),
        media_type: input.mediaType,
        vimeo_video_id: input.vimeoVideoId.trim(),
        s3_audio_key: input.s3AudioKey?.trim() || null,
        media_url: input.mediaUrl?.trim() || null,
        article_content: input.articleContent?.trim() || null,
        resources: input.resources ?? [],
        duration_seconds: input.durationSeconds,
        position: input.position,
        is_preview: input.isPreview,
        drip_day: input.dripDay ?? 0,
        assignment_prompt: input.assignmentPrompt?.trim() || null,
        key_takeaways: input.keyTakeaways,
      };
      if (input.id) {
        const { error } = await supabase.from('lessons').update(payload).eq('id', input.id);
        if (error) throw error;
        await loadSupabaseData(user.id);
        return input.id;
      }
      const { data, error } = await supabase.from('lessons').insert(payload).select('id').single();
      if (error || !data) throw error ?? new Error('Failed to create lesson');
      await loadSupabaseData(user.id);
      return data.id;
    }

    const id = input.id ?? `les-${Date.now()}`;
    setCourses((prev) =>
      prev.map((c) => {
        if (c.id !== input.courseId) return c;
        return {
          ...c,
          modules: c.modules.map((m) => {
            if (m.id !== input.moduleId) return m;
            const exists = m.lessons.some((l) => l.id === id);
            const lessons = exists
              ? m.lessons.map((l) => (l.id === id ? { ...input, id } : l))
              : [...m.lessons, { ...input, id }];
            return { ...m, lessons: lessons.sort((a, b) => a.position - b.position) };
          }),
        };
      })
    );
    return id;
  };

  const deleteLesson: SdaContextValue['deleteLesson'] = async (lessonId) => {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('lessons').delete().eq('id', lessonId);
      if (error) throw error;
      await loadSupabaseData(user.id);
      return;
    }
    setCourses((prev) =>
      prev.map((c) => ({
        ...c,
        modules: c.modules.map((m) => ({
          ...m,
          lessons: m.lessons.filter((l) => l.id !== lessonId),
        })),
      }))
    );
  };

  const saveFlipbook: SdaContextValue['saveFlipbook'] = async (input) => {
    if (isSupabaseConfigured && supabase) {
      const payload = {
        course_id: input.courseId || null,
        title: input.title.trim(),
        description: input.description.trim(),
        s3_pdf_key: input.s3PdfKey?.trim() || null,
        pages: input.pages,
      };
      if (input.id) {
        const { error } = await supabase.from('flipbook_resources').update(payload).eq('id', input.id);
        if (error) throw error;
        await loadSupabaseData(user.id);
        return input.id;
      }
      const { data, error } = await supabase
        .from('flipbook_resources')
        .insert(payload)
        .select('id')
        .single();
      if (error || !data) throw error ?? new Error('Failed to create flipbook');
      await loadSupabaseData(user.id);
      return data.id;
    }

    const id = input.id ?? `fb-${Date.now()}`;
    setFlipbooks((prev) => {
      const exists = prev.some((f) => f.id === id);
      if (exists) return prev.map((f) => (f.id === id ? { ...input, id } : f));
      return [{ ...input, id }, ...prev];
    });
    return id;
  };

  const deleteFlipbook: SdaContextValue['deleteFlipbook'] = async (flipbookId) => {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('flipbook_resources').delete().eq('id', flipbookId);
      if (error) throw error;
      await loadSupabaseData(user.id);
      return;
    }
    setFlipbooks((prev) => prev.filter((f) => f.id !== flipbookId));
  };

  const saveCommunityResource: SdaContextValue['saveCommunityResource'] = async (input) => {
    if (isSupabaseConfigured && supabase) {
      const payload = {
        title: input.title.trim(),
        description: input.description.trim(),
        category: input.category.trim() || 'Community',
        url: input.url.trim(),
        thumbnail_url: input.thumbnailUrl?.trim() || null,
        source_type: input.sourceType,
        badge_text: input.badgeText?.trim() || null,
        is_published: input.isPublished,
        position: input.position,
      };
      if (input.id) {
        const { error } = await supabase
          .from('community_resources')
          .update(payload)
          .eq('id', input.id);
        if (error) throw error;
        await loadSupabaseData(user.id);
        return input.id;
      }
      const { data, error } = await supabase
        .from('community_resources')
        .insert(payload)
        .select('id')
        .single();
      if (error || !data) throw error ?? new Error('Failed to create resource');
      await loadSupabaseData(user.id);
      return data.id;
    }

    const id = input.id ?? `res-${Date.now()}`;
    setCommunityResources((prev) => {
      const exists = prev.some((r) => r.id === id);
      if (exists) return prev.map((r) => (r.id === id ? { ...input, id } : r));
      return [...prev, { ...input, id }];
    });
    return id;
  };

  const deleteCommunityResource: SdaContextValue['deleteCommunityResource'] = async (id) => {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('community_resources').delete().eq('id', id);
      if (error) throw error;
      await loadSupabaseData(user.id);
      return;
    }
    setCommunityResources((prev) => prev.filter((r) => r.id !== id));
  };

  const toggleSuppression: SdaContextValue['toggleSuppression'] = async (
    channel,
    identifier,
    suppress,
    reason = 'admin_updated'
  ) => {
    const cleanId =
      channel === 'email' ? identifier.trim().toLowerCase() : identifier.replace(/[^0-9]/g, '');
    if (!cleanId) return;

    if (isSupabaseConfigured && supabase) {
      if (suppress) {
        await supabase.from('communication_suppressions').upsert(
          {
            channel,
            identifier: cleanId,
            reason,
            source: 'admin',
          },
          { onConflict: 'organization_id,channel,identifier' }
        );
      } else {
        await supabase
          .from('communication_suppressions')
          .delete()
          .eq('channel', channel)
          .eq('identifier', cleanId);
      }
      await loadSupabaseData(user.id);
      return;
    }

    if (suppress) {
      setSuppressions((prev) => [
        {
          id: `sup-${Date.now()}`,
          channel,
          identifier: cleanId,
          reason,
          source: 'admin',
          createdAt: new Date().toISOString(),
        },
        ...prev.filter((s) => !(s.channel === channel && s.identifier === cleanId)),
      ]);
    } else {
      setSuppressions((prev) =>
        prev.filter((s) => !(s.channel === channel && s.identifier === cleanId))
      );
    }
  };

  const commitStagedCsvImport: SdaContextValue['commitStagedCsvImport'] = async (
    preview,
    offerId
  ) => {
    const validRows = preview.rows.filter((r) => r.action !== 'error');
    if (validRows.length === 0) return;

    if (isSupabaseConfigured && supabase) {
      for (const r of validRows) {
        await supabase.from('contacts').upsert(
          {
            full_name: r.fullName,
            email: r.email,
            phone: r.phone,
            source_checkout_slug: 'csv-import',
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'email' }
        );
      }

      await supabase.from('import_batches').insert({
        actor_user_id: user.id || null,
        total_rows: preview.rows.length,
        valid_rows: preview.validCount,
        skipped_rows: preview.errorCount,
        suppressed_preserved: preview.suppressedPreservedCount,
        offer_id: offerId || null,
      });

      if (offerId) {
        for (const r of validRows) {
          const prof = allProfiles.find((p) => p.email.toLowerCase() === r.email.toLowerCase());
          if (prof) {
            await supabase.functions.invoke('admin-grant-access', {
              body: { targetUserId: prof.id, offerId, action: 'grant', reason: 'csv_import' },
            });
          }
        }
      }

      await loadSupabaseData(user.id);
      return;
    }

    const nextContacts = [...contacts];
    for (const r of validRows) {
      const idx = nextContacts.findIndex((c) => c.email.toLowerCase() === r.email.toLowerCase());
      if (idx >= 0) {
        nextContacts[idx] = { ...nextContacts[idx], fullName: r.fullName, phone: r.phone };
      } else {
        nextContacts.unshift({
          id: `cnt-${Date.now()}-${r.rowNumber}`,
          fullName: r.fullName,
          email: r.email,
          phone: r.phone,
          sourceCheckoutSlug: 'csv-import',
          status: 'lead',
          createdAt: new Date().toISOString(),
        });
      }
    }
    setContacts(nextContacts);
  };

  const grantOrRevokeOfferAccess: SdaContextValue['grantOrRevokeOfferAccess'] = async (
    targetUserId,
    offerId,
    action,
    expiresAt
  ) => {
    if (isSupabaseConfigured && supabase) {
      await supabase.functions.invoke('admin-grant-access', {
        body: { targetUserId, offerId, action, expiresAt: expiresAt || null },
      });
      await loadSupabaseData(user.id);
      return;
    }
    const offer = offers.find((o) => o.id === offerId);
    if (!offer) return;
    if (action === 'grant') {
      const next = [...entitlements];
      for (const cid of offer.courseIds) {
        if (!next.some((e) => e.userId === targetUserId && e.courseId === cid && e.status === 'active')) {
          next.push({
            id: `ent-${Date.now()}-${cid}`,
            userId: targetUserId,
            courseId: cid,
            offerId,
            orderId: 'admin-grant',
            status: 'active',
            grantedAt: new Date().toISOString(),
          });
        }
      }
      setEntitlements(next);
    } else {
      setEntitlements((prev) =>
        prev.map((e) =>
          e.userId === targetUserId && offer.courseIds.includes(e.courseId)
            ? { ...e, status: 'revoked' }
            : e
        )
      );
    }
  };

  const saveIntegration = async (
    id: IntegrationSetting['id'],
    isEnabled: boolean,
    config: Record<string, unknown>
  ) => {
    setIntegrations((prev) =>
      prev.map((item) => (item.id === id ? { ...item, isEnabled, config } : item))
    );
    if (isSupabaseConfigured && supabase) {
      await supabase
        .from('integration_settings')
        .update({ is_enabled: isEnabled, config, updated_at: new Date().toISOString() })
        .eq('id', id);
    }
  };

  const dispatchCommunication = async (input: {
    channel: CommunicationLog['channel'];
    recipient: string;
    subjectOrTemplate: string;
    body?: string;
    offerId?: string;
  }) => {
    if (isSupabaseConfigured && supabase) {
      await supabase.functions.invoke('send-communication', { body: input });
      await loadSupabaseData(user.id);
      return;
    }
    setCommLogs((prev) => [
      {
        id: `log-${Date.now()}`,
        channel: input.channel,
        recipient: input.recipient,
        subjectOrTemplate: input.subjectOrTemplate,
        offerId: input.offerId,
        status: 'sent',
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
  };

  const requestPayout = async (
    amountInr: number
  ): Promise<{ ok: boolean; error?: string }> => {
    const check = validateAndCreatePayoutRequest({
      affiliate,
      requestedAmountInr: amountInr,
      commissions,
      payouts,
      payoutWorkflowEnabled,
    });
    if (!check.ok || !check.request) {
      return { ok: false, error: check.error };
    }
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.rpc('request_affiliate_payout', {
        p_amount_paise: Math.round(amountInr * 100),
      });
      if (error) return { ok: false, error: error.message };
      if (data) {
        setPayouts((prev) => [
          {
            id: data.id,
            affiliateCode: affiliate.referralCode,
            amountInr: Math.round(Number(data.amount_paise ?? 0) / 100),
            upiOrBank: affiliate.upiOrBank,
            status: data.status,
            createdAt: data.created_at,
          },
          ...prev,
        ]);
      }
      return { ok: true };
    }
    setPayouts((prev) => [check.request!, ...prev]);
    return { ok: true };
  };

  const createCommunityGroup = async (input: {
    name: string;
    description: string;
    isPrivate: boolean;
    isAnnouncementOnly?: boolean;
  }) => {
    const slug = input.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const isAnnouncementOnly = Boolean(input.isAnnouncementOnly);
    if (isSupabaseConfigured && supabase) {
      const { data } = await supabase
        .from('community_groups')
        .insert({
          slug,
          name: input.name.trim(),
          description: input.description.trim(),
          is_private: input.isPrivate,
          is_announcement_only: isAnnouncementOnly,
        })
        .select()
        .single();
      if (data) {
        setCommunityGroups((prev) => [
          ...prev,
          {
            id: data.id,
            slug: data.slug,
            name: data.name,
            description: data.description ?? '',
            isPrivate: data.is_private,
            isAnnouncementOnly: Boolean(data.is_announcement_only),
            allowedOfferIds: data.allowed_offer_ids ?? [],
            excludedOfferIds: data.excluded_offer_ids ?? [],
          },
        ]);
        return;
      }
    }
    setCommunityGroups((prev) => [
      ...prev,
      {
        id: `grp-${Date.now()}`,
        slug,
        name: input.name.trim(),
        description: input.description.trim(),
        isPrivate: input.isPrivate,
        isAnnouncementOnly,
      },
    ]);
  };

  const addCommunityPost = async (input: {
    spaceSlug: string;
    groupId?: string;
    title: string;
    body: string;
  }) => {
    const targetGroup = communityGroups.find(
      (g) => (input.groupId && g.id === input.groupId) || g.slug === input.spaceSlug
    );
    const gate = canMemberPostInGroup(user.role, targetGroup);
    if (!gate.allowed) {
      throw new Error(gate.reason || 'Only admins can post in this space.');
    }

    const created: CommunityPost = {
      id: `post-${Date.now()}`,
      groupId: input.groupId,
      spaceSlug: input.spaceSlug,
      authorName: user.fullName,
      authorInitials: user.fullName.slice(0, 2).toUpperCase(),
      title: input.title.trim(),
      body: input.body.trim(),
      likes: 0,
      likedByMe: false,
      comments: [],
      createdAt: new Date().toISOString(),
    };
    setPosts((prev) => [created, ...prev]);
    awardPoints(25, 'b-3');
    if (isSupabaseConfigured && supabase) {
      const { data } = await supabase
        .from('community_posts')
        .insert({
          author_id: user.id,
          space_slug: input.spaceSlug,
          group_id: input.groupId ?? null,
          author_name: user.fullName,
          author_initials: user.fullName.slice(0, 2).toUpperCase(),
          title: created.title,
          body: created.body,
        })
        .select('id, created_at')
        .single();
      if (data?.id) {
        setPosts((prev) =>
          prev.map((p) =>
            p.id === created.id ? { ...p, id: data.id, createdAt: data.created_at ?? p.createdAt } : p
          )
        );
      }
    }
  };

  const toggleLikePost = (postId: string) => {
    const target = posts.find((p) => p.id === postId);
    const nextLiked = !target?.likedByMe;
    setPosts((prev) =>
      prev.map((p) =>
        p.id !== postId
          ? p
          : { ...p, likedByMe: nextLiked, likes: nextLiked ? p.likes + 1 : Math.max(0, p.likes - 1) }
      )
    );
    if (isSupabaseConfigured && supabase && !postId.startsWith('post-')) {
      if (nextLiked) {
        void supabase.from('community_post_likes').upsert(
          { post_id: postId, user_id: user.id },
          { onConflict: 'post_id,user_id' }
        );
      } else {
        void supabase
          .from('community_post_likes')
          .delete()
          .eq('post_id', postId)
          .eq('user_id', user.id);
      }
    }
  };

  const addCommentToPost = (postId: string, body: string) => {
    const trimmed = body.trim();
    if (!trimmed) return;
    const tempId = `cmt-${Date.now()}`;
    setPosts((prev) =>
      prev.map((p) =>
        p.id !== postId
          ? p
          : {
              ...p,
              comments: [
                ...p.comments,
                { id: tempId, authorName: user.fullName, body: trimmed, createdAt: new Date().toISOString() },
              ],
            }
      )
    );
    if (isSupabaseConfigured && supabase && !postId.startsWith('post-')) {
      void supabase
        .from('community_comments')
        .insert({
          post_id: postId,
          author_id: user.id,
          author_name: user.fullName,
          body: trimmed,
        })
        .select('id, created_at')
        .single()
        .then(({ data }) => {
          if (data?.id) {
            setPosts((prev) =>
              prev.map((p) =>
                p.id !== postId
                  ? p
                  : {
                      ...p,
                      comments: p.comments.map((c) =>
                        c.id === tempId ? { ...c, id: data.id, createdAt: data.created_at ?? c.createdAt } : c
                      ),
                    }
              )
            );
          }
        });
    }
  };

  const scheduleCommunityPost = async (input: {
    spaceSlug: string;
    groupId?: string;
    title: string;
    body: string;
    scheduledFor: string;
  }) => {
    const localRecord: ScheduledPostRecord = {
      id: `sched-${Date.now()}`,
      spaceSlug: input.spaceSlug,
      groupId: input.groupId,
      title: input.title.trim(),
      body: input.body.trim(),
      scheduledFor: new Date(input.scheduledFor).toISOString(),
      status: 'scheduled',
    };
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('scheduled_posts')
        .insert({
          author_id: user.id,
          space_slug: localRecord.spaceSlug,
          group_id: localRecord.groupId ?? null,
          author_name: user.fullName,
          author_initials: user.fullName.slice(0, 2).toUpperCase(),
          title: localRecord.title,
          body: localRecord.body,
          scheduled_for: localRecord.scheduledFor,
          status: 'scheduled',
        })
        .select()
        .single();
      if (error) throw new Error(error.message);
      if (data) {
        setScheduledPosts((prev) => [
          {
            id: data.id,
            spaceSlug: data.space_slug,
            groupId: data.group_id ?? undefined,
            title: data.title,
            body: data.body,
            scheduledFor: data.scheduled_for,
            status: data.status,
            publishedPostId: data.published_post_id ?? undefined,
          },
          ...prev,
        ]);
        return;
      }
    }
    setScheduledPosts((prev) => [localRecord, ...prev]);
  };

  const publishDueScheduledPosts = async (): Promise<number> => {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.rpc('publish_due_scheduled_posts');
      if (error) throw new Error(error.message);
      await loadSupabaseData(user.id);
      return Number(data ?? 0);
    }
    const { toPublish, nextPosts } = claimDueScheduledPosts(scheduledPosts);
    if (toPublish.length > 0) {
      setScheduledPosts(nextPosts);
      setPosts((prev) => [
        ...toPublish.map((sp) => ({
          id: `pub-${sp.id}`,
          groupId: sp.groupId,
          spaceSlug: sp.spaceSlug,
          authorName: user.fullName,
          authorInitials: user.fullName.slice(0, 2).toUpperCase(),
          title: sp.title,
          body: sp.body,
          likes: 0,
          likedByMe: false,
          comments: [],
          createdAt: new Date().toISOString(),
        })),
        ...prev,
      ]);
    }
    return toPublish.length;
  };

  const cancelScheduledPost = async (id: string) => {
    setScheduledPosts((prev) =>
      prev.map((sp) => (sp.id === id && sp.status === 'scheduled' ? { ...sp, status: 'canceled' } : sp))
    );
    if (isSupabaseConfigured && supabase && !id.startsWith('sched-')) {
      await supabase
        .from('scheduled_posts')
        .update({ status: 'canceled' })
        .eq('id', id)
        .eq('status', 'scheduled');
    }
  };

  const toggleEventRsvp = async (eventId: string) => {
    const target = events.find((e) => e.id === eventId);
    if (target?.status === 'canceled') return;

    setEvents((prev) =>
      prev.map((ev) =>
        ev.id !== eventId
          ? ev
          : { ...ev, rsvpedByMe: !ev.rsvpedByMe, rsvpCount: !ev.rsvpedByMe ? ev.rsvpCount + 1 : Math.max(0, ev.rsvpCount - 1) }
      )
    );

    if (isSupabaseConfigured && supabase && user.id) {
      const { data } = await supabase.rpc('toggle_event_rsvp', { p_event_id: eventId });
      const row = Array.isArray(data) ? data[0] : data;
      if (row) {
        setEvents((prev) =>
          prev.map((ev) =>
            ev.id === eventId
              ? { ...ev, rsvpedByMe: Boolean(row.rsvped), rsvpCount: row.rsvp_count ?? ev.rsvpCount }
              : ev
          )
        );
      }
    }
  };

  const addEvent: SdaContextValue['addEvent'] = (input) => {
    setEvents((prev) => [
      {
        ...input,
        id: `ev-${Date.now()}`,
        rsvpCount: 0,
        revision: 1,
        status: 'scheduled',
        rsvpedByMe: false,
      },
      ...prev,
    ]);
  };

  const saveEvent: SdaContextValue['saveEvent'] = async (input) => {
    const existing = input.id ? events.find((e) => e.id === input.id) : undefined;
    const scheduleChanged =
      existing &&
      (existing.dateLabel !== input.dateLabel.trim() || existing.timeLabel !== input.timeLabel.trim());
    const nextRevision = scheduleChanged ? (existing?.revision ?? 1) + 1 : existing?.revision ?? 1;
    const nextStatus = scheduleChanged
      ? 'rescheduled'
      : input.status ?? existing?.status ?? 'scheduled';

    if (isSupabaseConfigured && supabase) {
      const payload = {
        title: input.title.trim(),
        host_name: input.hostName.trim() || user.fullName,
        date_label: input.dateLabel.trim(),
        time_label: input.timeLabel.trim(),
        duration_minutes: input.durationMinutes ?? 60,
        platform: input.platform ?? 'manual',
        external_event_id: input.externalEventId?.trim() || null,
        meeting_url: input.meetingUrl.trim(),
        description: input.description.trim(),
        attended_count: input.attendedCount ?? 0,
        replay_views: input.replayViews ?? 0,
        revision: nextRevision,
        status: nextStatus,
      };
      if (input.id) {
        const { error } = await supabase.from('live_events').update(payload).eq('id', input.id);
        if (error) throw error;
        if (scheduleChanged) {
          await supabase.rpc('cancel_stale_event_reminders', {
            p_event_id: input.id,
            p_new_revision: nextRevision,
          });
        }
      } else {
        const { error } = await supabase.from('live_events').insert(payload);
        if (error) throw error;
      }
      await loadSupabaseData(user.id);
      return;
    }

    if (input.id) {
      setEvents((prev) =>
        prev.map((ev) =>
          ev.id === input.id
            ? { ...ev, ...input, id: input.id!, revision: nextRevision, status: nextStatus }
            : ev
        )
      );
      return;
    }
    setEvents((prev) => [
      {
        ...input,
        id: `ev-${Date.now()}`,
        rsvpCount: 0,
        revision: 1,
        status: 'scheduled',
        rsvpedByMe: false,
      },
      ...prev,
    ]);
  };

  const cancelEvent: SdaContextValue['cancelEvent'] = async (eventId) => {
    const existing = events.find((e) => e.id === eventId);
    const nextRevision = (existing?.revision ?? 1) + 1;
    if (isSupabaseConfigured && supabase) {
      await supabase
        .from('live_events')
        .update({ status: 'canceled', revision: nextRevision })
        .eq('id', eventId);
      await supabase.rpc('cancel_stale_event_reminders', {
        p_event_id: eventId,
        p_new_revision: nextRevision,
      });
      await loadSupabaseData(user.id);
      return;
    }
    setEvents((prev) =>
      prev.map((ev) =>
        ev.id === eventId ? { ...ev, status: 'canceled', revision: nextRevision } : ev
      )
    );
  };

  const deleteEvent: SdaContextValue['deleteEvent'] = async (eventId) => {
    if (isSupabaseConfigured && supabase) {
      await supabase.from('live_events').delete().eq('id', eventId);
      await loadSupabaseData(user.id);
      return;
    }
    setEvents((prev) => prev.filter((ev) => ev.id !== eventId));
  };

  const submitAssignment = async (lessonId: string, responseText: string) => {
    const clean = responseText.trim();
    if (!clean) return;
    setAssignments((prev) => ({
      ...prev,
      [lessonId]: {
        lessonId,
        responseText: clean,
        submittedAt: new Date().toISOString(),
        status: 'submitted',
      },
    }));
    awardPoints(75);

    if (isSupabaseConfigured && supabase && user.id) {
      const courseMatch = courses.find((c) =>
        c.modules.some((m) => m.lessons.some((l) => l.id === lessonId))
      );
      if (courseMatch) {
        await supabase.from('assignment_attempts').upsert(
          {
            user_id: user.id,
            course_id: courseMatch.id,
            lesson_id: lessonId,
            response_text: clean,
            status: 'submitted',
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id,lesson_id' }
        );
      }
    }
  };

  const toggleAutomation = (ruleId: string) => {
    setAutomations((prev) =>
      prev.map((r) => (r.id === ruleId ? { ...r, isActive: !r.isActive } : r))
    );
  };

  const sendBroadcast = (input: Omit<Broadcast, 'id' | 'sentAt'>) => {
    setBroadcasts((prev) => [{ ...input, id: `bc-${Date.now()}`, sentAt: new Date().toISOString() }, ...prev]);
  };

  const toggleMarketingUnsubscribe = () => {
    const nextVal = !user.unsubscribedFromMarketing;
    setUser((prev) => ({ ...prev, unsubscribedFromMarketing: nextVal }));
    if (isSupabaseConfigured && supabase && user.email) {
      if (nextVal) {
        supabase
          .from('communication_suppressions')
          .upsert(
            {
              channel: 'email',
              identifier: user.email.toLowerCase(),
              reason: 'user_unsubscribed',
              source: 'user_unsubscribe',
            },
            { onConflict: 'organization_id,channel,identifier' }
          )
          .then(() => {});
      } else {
        supabase
          .from('communication_suppressions')
          .delete()
          .eq('channel', 'email')
          .eq('identifier', user.email.toLowerCase())
          .then(() => {});
      }
    }
  };

  const saveMessageTemplate = async (
    input: Omit<MessageTemplateRecord, 'id'> & { id?: string }
  ) => {
    if (isSupabaseConfigured && supabase) {
      if (input.id && !input.id.startsWith('tpl-')) {
        const { data, error } = await supabase
          .from('message_templates')
          .update({
            name: input.name.trim(),
            channel: input.channel,
            trigger_event: input.triggerEvent,
            subject_or_template: input.subjectOrTemplate.trim(),
            body: input.body.trim(),
            is_active: input.isActive,
          })
          .eq('id', input.id)
          .select()
          .single();
        if (error) throw new Error(error.message);
        if (data) {
          setMessageTemplates((prev) =>
            prev.map((t) =>
              t.id === data.id
                ? {
                    id: data.id,
                    name: data.name,
                    channel: data.channel,
                    triggerEvent: data.trigger_event,
                    subjectOrTemplate: data.subject_or_template,
                    body: data.body,
                    isActive: Boolean(data.is_active),
                  }
                : t
            )
          );
          return;
        }
      } else {
        const { data, error } = await supabase
          .from('message_templates')
          .insert({
            name: input.name.trim(),
            channel: input.channel,
            trigger_event: input.triggerEvent,
            subject_or_template: input.subjectOrTemplate.trim(),
            body: input.body.trim(),
            is_active: input.isActive,
          })
          .select()
          .single();
        if (error) throw new Error(error.message);
        if (data) {
          setMessageTemplates((prev) => [
            {
              id: data.id,
              name: data.name,
              channel: data.channel,
              triggerEvent: data.trigger_event,
              subjectOrTemplate: data.subject_or_template,
              body: data.body,
              isActive: Boolean(data.is_active),
            },
            ...prev,
          ]);
          return;
        }
      }
    }
    const localId = input.id ?? `tpl-${Date.now()}`;
    setMessageTemplates((prev) => {
      const exists = prev.some((t) => t.id === localId);
      const next: MessageTemplateRecord = { ...input, id: localId };
      return exists ? prev.map((t) => (t.id === localId ? next : t)) : [next, ...prev];
    });
  };

  const deleteMessageTemplate = async (id: string) => {
    setMessageTemplates((prev) => prev.filter((t) => t.id !== id));
    if (isSupabaseConfigured && supabase && !id.startsWith('tpl-')) {
      await supabase.from('message_templates').delete().eq('id', id);
    }
  };

  const sendAudienceBroadcast = async (input: {
    title: string;
    channel: 'email_resend' | 'whatsapp_wati';
    templateId?: string;
    subjectOrTemplate: string;
    body: string;
    includeOfferIds: string[];
    excludeOfferIds: string[];
  }): Promise<{ sent: number; suppressed: number; failed: number }> => {
    const activeGrantOfferIdsByContact: Record<string, string[]> = {};
    for (const c of contacts) {
      const matchedOrderOffers = orders
        .filter((o) => o.contactId === c.id && o.status === 'paid')
        .map((o) => o.offerId);
      if (matchedOrderOffers.length > 0) {
        activeGrantOfferIdsByContact[c.id] = matchedOrderOffers;
      }
    }

    const { eligible, suppressed } = resolveBroadcastAudience({
      contacts,
      channel: input.channel,
      includeOfferIds: input.includeOfferIds,
      excludeOfferIds: input.excludeOfferIds,
      suppressions,
      activeGrantOfferIdsByContact,
    });

    let sentCount = 0;
    let failedCount = 0;
    const suppressedCount = suppressed.length;

    let broadcastId = `bc-${Date.now()}`;
    if (isSupabaseConfigured && supabase) {
      const { data: bcRow } = await supabase
        .from('broadcasts')
        .insert({
          title: input.title.trim(),
          channel: input.channel,
          template_id: input.templateId ?? null,
          subject_or_template: input.subjectOrTemplate.trim(),
          body: input.body.trim(),
          include_offer_ids: input.includeOfferIds,
          exclude_offer_ids: input.excludeOfferIds,
          status: 'queued',
          total_targeted: eligible.length + suppressed.length,
          suppressed_count: suppressedCount,
          created_by: user.id,
        })
        .select('id')
        .single();
      if (bcRow?.id) broadcastId = bcRow.id;
    }

    for (const rec of suppressed) {
      if (isSupabaseConfigured && supabase && !broadcastId.startsWith('bc-')) {
        await supabase.from('broadcast_deliveries').upsert(
          {
            broadcast_id: broadcastId,
            contact_id: rec.contactId,
            recipient: rec.identifier,
            status: 'suppressed',
            provider_response: { reason: 'suppressed_on_channel' },
          },
          { onConflict: 'broadcast_id,recipient' }
        );
      }
    }

    for (const rec of eligible) {
      const snap = renderTemplateSnapshot(
        { subjectOrTemplate: input.subjectOrTemplate, body: input.body },
        { name: rec.fullName }
      );
      try {
        await dispatchCommunication({
          channel: input.channel,
          recipient: rec.identifier,
          subjectOrTemplate: snap.subjectOrTemplate,
          body: snap.body,
          offerId: input.includeOfferIds[0],
        });
        sentCount += 1;
        if (isSupabaseConfigured && supabase && !broadcastId.startsWith('bc-')) {
          await supabase.from('broadcast_deliveries').upsert(
            {
              broadcast_id: broadcastId,
              contact_id: rec.contactId,
              recipient: rec.identifier,
              status: 'sent',
              provider_response: { ok: true },
            },
            { onConflict: 'broadcast_id,recipient' }
          );
        }
      } catch {
        failedCount += 1;
      }
    }

    const finalStatus: BroadcastRecord['status'] =
      failedCount > 0 && sentCount === 0 ? 'failed' : 'sent';
    const sentAt = new Date().toISOString();

    if (isSupabaseConfigured && supabase && !broadcastId.startsWith('bc-')) {
      await supabase
        .from('broadcasts')
        .update({
          status: finalStatus,
          sent_count: sentCount,
          suppressed_count: suppressedCount,
          failed_count: failedCount,
          sent_at: sentAt,
        })
        .eq('id', broadcastId);
    }

    setBroadcastRecords((prev) => [
      {
        id: broadcastId,
        title: input.title.trim(),
        channel: input.channel,
        templateId: input.templateId,
        subjectOrTemplate: input.subjectOrTemplate.trim(),
        body: input.body.trim(),
        includeOfferIds: input.includeOfferIds,
        excludeOfferIds: input.excludeOfferIds,
        status: finalStatus,
        totalTargeted: eligible.length + suppressedCount,
        sentCount,
        suppressedCount,
        failedCount,
        sentAt,
        createdAt: sentAt,
      },
      ...prev,
    ]);

    return { sent: sentCount, suppressed: suppressedCount, failed: failedCount };
  };

  const processOutboxNow = async (): Promise<{
    processed: number;
    retried: number;
    failed: number;
    publishedScheduledPosts: number;
  }> => {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.functions.invoke('process-outbox', { body: {} });
      if (error) throw new Error(error.message);
      await loadSupabaseData(user.id);
      return {
        processed: Number(data?.processed ?? 0),
        retried: Number(data?.retried ?? 0),
        failed: Number(data?.failed ?? 0),
        publishedScheduledPosts: Number(data?.publishedScheduledPosts ?? 0),
      };
    }
    return { processed: 0, retried: 0, failed: 0, publishedScheduledPosts: 0 };
  };

  const revokeCertificate = async (certificateId: string, reason = 'Revoked by admin') => {
    const nowIso = new Date().toISOString();
    setCertificates((prev) =>
      prev.map((c) =>
        c.id === certificateId ? { ...c, status: 'revoked', revokedAt: nowIso, revokedReason: reason } : c
      )
    );
    if (isSupabaseConfigured && supabase && !certificateId.startsWith('cert-')) {
      await supabase
        .from('certificates')
        .update({ status: 'revoked', revoked_at: nowIso, revoked_reason: reason })
        .eq('id', certificateId);
    }
  };

  const restoreCertificate = async (certificateId: string) => {
    setCertificates((prev) =>
      prev.map((c) =>
        c.id === certificateId ? { ...c, status: 'active', revokedAt: undefined, revokedReason: undefined } : c
      )
    );
    if (isSupabaseConfigured && supabase && !certificateId.startsWith('cert-')) {
      await supabase
        .from('certificates')
        .update({ status: 'active', revoked_at: null, revoked_reason: null })
        .eq('id', certificateId);
    }
  };

  const saveThemeVersion = async (label: string, snapshot?: SiteSettings) => {
    const snap = snapshot ?? siteSettings;
    const nextVersion =
      themeVersions.length > 0 ? Math.max(...themeVersions.map((v) => v.versionNumber)) + 1 : 1;
    if (isSupabaseConfigured && supabase) {
      await supabase.from('theme_versions').update({ is_published: false }).neq('version_number', -1);
      const { data, error } = await supabase
        .from('theme_versions')
        .insert({
          version_number: nextVersion,
          label: label.trim() || `Version ${nextVersion}`,
          snapshot: snap,
          is_published: true,
          created_by: user.id,
        })
        .select()
        .single();
      if (error) throw new Error(error.message);
      if (data) {
        setThemeVersions((prev) => [
          {
            id: data.id,
            versionNumber: Number(data.version_number),
            label: data.label,
            snapshot: data.snapshot as SiteSettings,
            isPublished: Boolean(data.is_published),
            createdAt: data.created_at,
          },
          ...prev.map((v) => ({ ...v, isPublished: false })),
        ]);
        return;
      }
    }
    setThemeVersions((prev) => [
      {
        id: `tv-${Date.now()}`,
        versionNumber: nextVersion,
        label: label.trim() || `Version ${nextVersion}`,
        snapshot: snap,
        isPublished: true,
        createdAt: new Date().toISOString(),
      },
      ...prev.map((v) => ({ ...v, isPublished: false })),
    ]);
  };

  const rollbackThemeVersion = async (versionId: string) => {
    const res = rollbackThemeSnapshot(themeVersions, versionId);
    if (!res) return;
    setThemeVersions(res.nextVersions);
    await saveSiteSettings(res.targetSnapshot);
    if (isSupabaseConfigured && supabase && !versionId.startsWith('tv-')) {
      await supabase.from('theme_versions').update({ is_published: false }).neq('id', versionId);
      await supabase.from('theme_versions').update({ is_published: true }).eq('id', versionId);
    }
  };

  const saveExternalApp = async (
    input: Omit<ExternalAppRecord, 'id'> & { id?: string }
  ) => {
    const cleanSlug = input.slug.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-');
    if (isSupabaseConfigured && supabase) {
      if (input.id && !input.id.startsWith('app-')) {
        const { data, error } = await supabase
          .from('external_apps')
          .update({
            slug: cleanSlug,
            name: input.name.trim(),
            category: input.category,
            launch_url: input.launchUrl.trim(),
            sso_mode: input.ssoMode,
            required_offer_ids: input.requiredOfferIds,
            is_active: input.isActive,
          })
          .eq('id', input.id)
          .select()
          .single();
        if (error) throw new Error(error.message);
        if (data) {
          setExternalApps((prev) =>
            prev.map((a) =>
              a.id === data.id
                ? {
                    id: data.id,
                    slug: data.slug,
                    name: data.name,
                    category: data.category,
                    launchUrl: data.launch_url,
                    ssoMode: data.sso_mode,
                    requiredOfferIds: data.required_offer_ids ?? [],
                    isActive: Boolean(data.is_active),
                  }
                : a
            )
          );
          return;
        }
      } else {
        const { data, error } = await supabase
          .from('external_apps')
          .insert({
            slug: cleanSlug,
            name: input.name.trim(),
            category: input.category,
            launch_url: input.launchUrl.trim(),
            sso_mode: input.ssoMode,
            required_offer_ids: input.requiredOfferIds,
            is_active: input.isActive,
          })
          .select()
          .single();
        if (error) throw new Error(error.message);
        if (data) {
          setExternalApps((prev) => [
            ...prev,
            {
              id: data.id,
              slug: data.slug,
              name: data.name,
              category: data.category,
              launchUrl: data.launch_url,
              ssoMode: data.sso_mode,
              requiredOfferIds: data.required_offer_ids ?? [],
              isActive: Boolean(data.is_active),
            },
          ]);
          return;
        }
      }
    }
    const localId = input.id ?? `app-${Date.now()}`;
    setExternalApps((prev) => {
      const next: ExternalAppRecord = { ...input, id: localId, slug: cleanSlug };
      return prev.some((a) => a.id === localId)
        ? prev.map((a) => (a.id === localId ? next : a))
        : [...prev, next];
    });
  };

  const deleteExternalApp = async (id: string) => {
    setExternalApps((prev) => prev.filter((a) => a.id !== id));
    if (isSupabaseConfigured && supabase && !id.startsWith('app-')) {
      await supabase.from('external_apps').delete().eq('id', id);
    }
  };

  const launchExternalApp = async (slug: string): Promise<string> => {
    const app = externalApps.find((a) => a.slug === slug);
    if (!app) throw new Error('External app not found.');
    const userOfferIds = entitlements
      .filter((e) => e.userId === user.id && e.status === 'active' && e.offerId)
      .map((e) => e.offerId as string);

    const gate = canLaunchExternalApp({ userRole: user.role, userOfferIds, app });
    if (!gate.allowed) {
      throw new Error(gate.reason || 'Access denied.');
    }

    if (app.ssoMode === 'signed_handoff' && isSupabaseConfigured && supabase) {
      const token = crypto.randomUUID();
      const expiresAt = new Date(Date.now() + 5 * 60_000).toISOString();
      await supabase.from('sso_exchanges').insert({
        token,
        user_id: user.id,
        app_slug: app.slug,
        expires_at: expiresAt,
      });
      const sep = app.launchUrl.includes('?') ? '&' : '?';
      return `${app.launchUrl}${sep}sda_handoff=${encodeURIComponent(token)}`;
    }

    return app.launchUrl;
  };

  return (
    <SdaContext.Provider
      value={{
        authReady,
        catalogReady,
        isAuthenticated,
        user,
        siteSettings,
        allProfiles,
        courses,
        flipbooks,
        communityResources,
        memberships,
        offers,
        coupons,
        timers,
        checkoutPages,
        contacts,
        suppressions,
        toggleSuppression,
        commitStagedCsvImport,
        orders,
        entitlements,
        enrollments,
        progress,
        integrations,
        commLogs,
        affiliate,
        commissions,
        payouts,
        communityGroups,
        posts,
        events,
        assignments,
        certificates,
        badges,
        leaderboard,
        automations,
        broadcasts,
        signOut,
        updateProfile,
        saveSiteSettings,
        uploadPublicAsset,
        hasCourseAccess,
        getCourseProgress,
        toggleLessonComplete,
        captureLead,
        createPendingOrder,
        confirmOrderAndGrantEntitlements,
        refundOrderAndRevoke,
        syncCourseAccess,
        addOffer,
        saveOfferAndCheckout,
        deleteOffer,
        addCheckoutPage,
        addCoupon,
        saveCoupon,
        toggleCouponActive,
        deleteCoupon,
        addCourseWithLesson,
        saveCourse,
        deleteCourse,
        saveModule,
        deleteModule,
        saveLesson,
        deleteLesson,
        saveFlipbook,
        deleteFlipbook,
        saveCommunityResource,
        deleteCommunityResource,
        grantOrRevokeOfferAccess,
        saveIntegration,
        dispatchCommunication,
        payoutWorkflowEnabled,
        requestPayout,
        createCommunityGroup,
        addCommunityPost,
        toggleLikePost,
        addCommentToPost,
        scheduledPosts,
        scheduleCommunityPost,
        publishDueScheduledPosts,
        cancelScheduledPost,
        toggleEventRsvp,
        addEvent,
        saveEvent,
        cancelEvent,
        deleteEvent,
        submitAssignment,
        toggleAutomation,
        sendBroadcast,
        toggleMarketingUnsubscribe,
        messageTemplates,
        broadcastRecords,
        outboxEvents,
        saveMessageTemplate,
        deleteMessageTemplate,
        sendAudienceBroadcast,
        processOutboxNow,
        themeVersions,
        revokeCertificate,
        restoreCertificate,
        saveThemeVersion,
        rollbackThemeVersion,
        externalApps,
        saveExternalApp,
        deleteExternalApp,
        launchExternalApp,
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
