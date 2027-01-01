import {
  BookOpen,
  CreditCard,
  HardDrive,
  IndianRupee,
  Lock,
  Mail,
  MessageCircle,
  Plus,
  RotateCcw,
  Send,
  ShoppingBag,
  Users,
  Webhook,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { SdaHeader } from '../components/SdaHeader';
import { useSda } from '../context/SdaContext';

type AdminTab = 'sales' | 'offers' | 'courses' | 'crm' | 'email' | 'whatsapp' | 'payments' | 'storage';

export function AdminPage() {
  const {
    user,
    allProfiles,
    courses,
    offers,
    checkoutPages,
    contacts,
    orders,
    integrations,
    commLogs,
    refundOrderAndRevoke,
    addOffer,
    addCourseWithLesson,
    grantOrRevokeOfferAccess,
    saveIntegration,
    dispatchCommunication,
  } = useSda();

  const [tab, setTab] = useState<AdminTab>('sales');
  const [toast, setToast] = useState('');

  // Offer + Auto-Checkout Builder
  const [offerName, setOfferName] = useState('');
  const [offerSlug, setOfferSlug] = useState('');
  const [offerDesc, setOfferDesc] = useState('');
  const [offerBanner, setOfferBanner] = useState('/images/course-arch.jpg');
  const [offerFree, setOfferFree] = useState(false);
  const [oneTimePrice, setOneTimePrice] = useState(4999);
  const [emiPrice, setEmiPrice] = useState(1800);
  const [redirectUrl, setRedirectUrl] = useState('');
  const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>(() =>
    courses[0] ? [courses[0].id] : []
  );

  // Course Builder
  const [courseTitle, setCourseTitle] = useState('');
  const [courseSubtitle, setCourseSubtitle] = useState('');
  const [lessonTitle, setLessonTitle] = useState('');
  const [vimeoId, setVimeoId] = useState('76979871');

  // Grant Access state
  const [grantUserId, setGrantUserId] = useState('');
  const [grantOfferId, setGrantOfferId] = useState(offers[0]?.id ?? '');

  // Integration Config Forms
  const rzpInt = integrations.find((i) => i.id === 'razorpay');
  const resendInt = integrations.find((i) => i.id === 'resend');
  const watiInt = integrations.find((i) => i.id === 'wati');
  const crmInt = integrations.find((i) => i.id === 'crm');

  const [crmWebhookUrl, setCrmWebhookUrl] = useState(String(crmInt?.config?.webhook_url ?? ''));
  const [resendFromEmail, setResendFromEmail] = useState(
    String(resendInt?.config?.from_email ?? 'onboarding@superdadsalliance.com')
  );
  const [emailTo, setEmailTo] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');

  const [watiEndpoint, setWatiEndpoint] = useState(String(watiInt?.config?.endpoint ?? ''));
  const [watiTemplate, setWatiTemplate] = useState(
    String(watiInt?.config?.default_template ?? 'sda_welcome_access')
  );
  const [waPhone, setWaPhone] = useState('+91');
  const [waMessage, setWaMessage] = useState('');

  const [rzpKeyId, setRzpKeyId] = useState(String(rzpInt?.config?.key_id ?? ''));
  const [rzpMode, setRzpMode] = useState<'test' | 'live'>(
    (rzpInt?.config?.mode as 'test' | 'live') ?? 'test'
  );

  const s3Int = integrations.find((i) => i.id === 'aws_s3');
  const [s3Bucket, setS3Bucket] = useState(String(s3Int?.config?.bucket ?? 'sda-private-media'));
  const [s3Region, setS3Region] = useState(String(s3Int?.config?.region ?? 'ap-south-1'));
  const [s3Cloudfront, setS3Cloudfront] = useState(
    String(s3Int?.config?.cloudfront_domain ?? '')
  );

  if (user.role !== 'admin') {
    return (
      <div className="min-h-screen bg-[#f5f5f7]">
        <SdaHeader sectionLabel="Admin Access Required" />
        <main className="mx-auto max-w-lg px-4 py-20 text-center">
          <Lock className="mx-auto h-9 w-9 text-zinc-400" />
          <h1 className="mt-3 text-xl font-semibold text-[#1d1d1f]">Admin Access Required</h1>
          <p className="mt-2 text-xs text-[#6e6e73]">
            Signed in as {user.email} ({user.role}). Only accounts with role{' '}
            <code>admin</code> in Supabase <code>public.profiles</code> can open the Admin
            Dashboard.
          </p>
          <Link
            to="/"
            className="mt-5 inline-block rounded-full bg-[#1d1d1f] px-5 py-2.5 text-xs font-semibold text-white"
          >
            Back to Member Dashboard
          </Link>
        </main>
      </div>
    );
  }

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 3500);
  };

  const paidOrders = orders.filter((o) => o.status === 'paid');
  const totalRevenueInr = paidOrders.reduce((acc, o) => acc + o.finalAmountInr, 0);

  const toggleCourseSelection = (cid: string) => {
    setSelectedCourseIds((prev) =>
      prev.includes(cid) ? prev.filter((x) => x !== cid) : [...prev, cid]
    );
  };

  const handleCreateOffer = async (e: FormEvent) => {
    e.preventDefault();
    if (!offerName.trim()) return;
    const slug = (offerSlug || offerName).toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const id = `offer-${Date.now()}`;
    await addOffer(
      {
        id,
        slug,
        name: offerName.trim(),
        description: offerDesc.trim() || 'SuperDads Alliance Offer',
        isFree: offerFree,
        isActive: true,
        courseIds: selectedCourseIds,
        membershipIds: [],
        paymentPlans: offerFree
          ? [
              {
                id: `plan-${Date.now()}`,
                offerId: id,
                label: 'Free Instant Access',
                planType: 'free',
                amountInr: 0,
                installmentCount: 1,
                isDefault: true,
              },
            ]
          : [
              {
                id: `plan-${Date.now()}-1`,
                offerId: id,
                label: 'One-Time Full Access',
                planType: 'one_time',
                amountInr: Number(oneTimePrice),
                installmentCount: 1,
                isDefault: true,
              },
              {
                id: `plan-${Date.now()}-2`,
                offerId: id,
                label: '3 Monthly EMIs (Razorpay Subscription)',
                planType: 'emi_subscription',
                amountInr: Number(emiPrice),
                installmentCount: 3,
                razorpayPlanId: `plan_Rzp${Date.now().toString().slice(-5)}`,
              },
            ],
      },
      slug,
      offerBanner,
      redirectUrl
    );
    setOfferName('');
    setOfferSlug('');
    setOfferDesc('');
    setRedirectUrl('');
    notify(`Offer created & checkout page published at /c/${slug}`);
  };

  const handleCreateCourse = async (e: FormEvent) => {
    e.preventDefault();
    if (!courseTitle.trim() || !lessonTitle.trim()) return;
    await addCourseWithLesson({
      title: courseTitle,
      subtitle: courseSubtitle,
      lessonTitle,
      vimeoVideoId: vimeoId,
    });
    setCourseTitle('');
    setCourseSubtitle('');
    setLessonTitle('');
    notify('Course & initial lesson saved to database.');
  };

  const TABS: Array<{ id: AdminTab; label: string; icon: typeof IndianRupee }> = [
    { id: 'sales', label: 'Sales', icon: IndianRupee },
    { id: 'offers', label: 'Offers & Checkouts', icon: ShoppingBag },
    { id: 'courses', label: 'Courses', icon: BookOpen },
    { id: 'crm', label: 'Contacts & CRM', icon: Users },
    { id: 'email', label: 'Email (Resend)', icon: Mail },
    { id: 'whatsapp', label: 'WhatsApp (Wati)', icon: MessageCircle },
    { id: 'payments', label: 'Razorpay', icon: CreditCard },
    { id: 'storage', label: 'AWS S3 (eBooks & Voice)', icon: HardDrive },
  ];

  return (
    <div className="min-h-screen bg-[#f5f5f7]">
      <SdaHeader sectionLabel="Admin Control Center" />

      <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-[#1d1d1f]">SDA Admin Dashboard</h1>
            <p className="text-xs text-[#6e6e73]">
              Offer-centric Sales, Checkout Pages, Contacts &amp; CRM, Resend Email, Wati WhatsApp,
              and Razorpay.
            </p>
          </div>
        </div>

        {toast && (
          <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900">
            {toast}
          </div>
        )}

        {/* Navigation Pills */}
        <div className="mt-6 flex flex-wrap gap-2">
          {TABS.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition ${
                  tab === t.id
                    ? 'bg-[#1d1d1f] text-white'
                    : 'border border-[#e5e5ea] bg-white text-[#6e6e73] hover:text-[#1d1d1f]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{t.label}</span>
              </button>
            );
          })}
        </div>

        {/* 1. SALES DASHBOARD */}
        {tab === 'sales' && (
          <div className="mt-6 space-y-6">
            <div className="grid gap-4 sm:grid-cols-4">
              <div className="rounded-[22px] border border-[#e5e5ea] bg-white p-5">
                <p className="text-xs text-[#6e6e73]">Gross Revenue</p>
                <p className="mt-1 text-2xl font-bold text-[#1d1d1f]">
                  ₹{totalRevenueInr.toLocaleString('en-IN')}
                </p>
              </div>
              <div className="rounded-[22px] border border-[#e5e5ea] bg-white p-5">
                <p className="text-xs text-[#6e6e73]">Paid Orders</p>
                <p className="mt-1 text-2xl font-bold text-[#1d1d1f]">{paidOrders.length}</p>
              </div>
              <div className="rounded-[22px] border border-[#e5e5ea] bg-white p-5">
                <p className="text-xs text-[#6e6e73]">Total Contacts / Leads</p>
                <p className="mt-1 text-2xl font-bold text-[#1d1d1f]">{contacts.length}</p>
              </div>
              <div className="rounded-[22px] border border-[#e5e5ea] bg-white p-5">
                <p className="text-xs text-[#6e6e73]">Active Offers</p>
                <p className="mt-1 text-2xl font-bold text-[#1d1d1f]">{offers.length}</p>
              </div>
            </div>

            <section className="rounded-[24px] border border-[#e5e5ea] bg-white p-6">
              <h2 className="text-sm font-semibold text-[#1d1d1f]">
                Orders &amp; Entitlement Inspector ({orders.length})
              </h2>
              <div className="mt-4 space-y-3">
                {orders.map((ord) => {
                  const offer = offers.find((o) => o.id === ord.offerId);
                  return (
                    <div
                      key={ord.id}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#e5e5ea] p-4 text-xs"
                    >
                      <div>
                        <p className="font-semibold text-[#1d1d1f]">
                          #{ord.receiptId} · {offer?.name ?? ord.offerId}
                        </p>
                        <p className="mt-0.5 text-[#6e6e73]">
                          Razorpay: {ord.razorpayPaymentId ?? ord.razorpayOrderId ?? 'Free'} · ₹
                          {ord.finalAmountInr.toLocaleString('en-IN')}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span
                          className={`rounded-full px-3 py-1 font-semibold ${
                            ord.status === 'paid'
                              ? 'bg-emerald-50 text-emerald-700'
                              : ord.status === 'refunded'
                              ? 'bg-red-50 text-red-700'
                              : 'bg-amber-50 text-amber-700'
                          }`}
                        >
                          {ord.status}
                        </span>
                        {ord.status === 'paid' && (
                          <button
                            type="button"
                            onClick={() => refundOrderAndRevoke(ord.id)}
                            className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-3 py-1.5 font-semibold text-red-700 hover:bg-red-100"
                          >
                            <RotateCcw className="h-3 w-3" />
                            <span>Refund &amp; Revoke</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* 2. OFFERS & AUTO-GENERATED CHECKOUT PAGES */}
        {tab === 'offers' && (
          <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.3fr]">
            <form
              onSubmit={handleCreateOffer}
              className="space-y-4 rounded-[24px] border border-[#e5e5ea] bg-white p-6"
            >
              <h2 className="text-sm font-semibold text-[#1d1d1f]">
                Create Offer (Auto-Creates Checkout Page)
              </h2>
              <input
                type="text"
                required
                placeholder="Offer Name (e.g. Fatherhood Mastery Cohort)"
                value={offerName}
                onChange={(e) => setOfferName(e.target.value)}
                className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2.5 text-xs"
              />
              <input
                type="text"
                placeholder="Checkout URL Slug (optional, e.g. mastery-2027)"
                value={offerSlug}
                onChange={(e) => setOfferSlug(e.target.value)}
                className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2.5 text-xs"
              />
              <input
                type="text"
                placeholder="Banner Image URL"
                value={offerBanner}
                onChange={(e) => setOfferBanner(e.target.value)}
                className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2.5 text-xs"
              />
              <textarea
                rows={2}
                placeholder="Offer Description"
                value={offerDesc}
                onChange={(e) => setOfferDesc(e.target.value)}
                className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2.5 text-xs"
              />
              <div>
                <p className="text-xs font-semibold text-[#1d1d1f]">Courses Unlocked by This Offer:</p>
                <div className="mt-2 space-y-1.5">
                  {courses.map((c) => (
                    <label key={c.id} className="flex items-center gap-2 text-xs text-[#424245]">
                      <input
                        type="checkbox"
                        checked={selectedCourseIds.includes(c.id)}
                        onChange={() => toggleCourseSelection(c.id)}
                      />
                      <span>{c.title}</span>
                    </label>
                  ))}
                </div>
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-[#1d1d1f]">
                <input
                  type="checkbox"
                  checked={offerFree}
                  onChange={(e) => setOfferFree(e.target.checked)}
                />
                Free Offer (₹0)
              </label>
              {!offerFree && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] text-[#6e6e73]">One-Time (₹)</label>
                    <input
                      type="number"
                      value={oneTimePrice}
                      onChange={(e) => setOneTimePrice(Number(e.target.value))}
                      className="mt-1 w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-[#6e6e73]">3-EMI / mo (₹)</label>
                    <input
                      type="number"
                      value={emiPrice}
                      onChange={(e) => setEmiPrice(Number(e.target.value))}
                      className="mt-1 w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3 py-2 text-xs"
                    />
                  </div>
                </div>
              )}
              <input
                type="url"
                placeholder="Post-Payment Forwarding URL (optional)"
                value={redirectUrl}
                onChange={(e) => setRedirectUrl(e.target.value)}
                className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2.5 text-xs"
              />
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-blue-600 py-2.5 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <Plus className="h-3.5 w-3.5" /> Create Offer &amp; Publish Checkout Page
              </button>
            </form>

            <div className="space-y-3">
              {offers.map((o) => {
                const cp = checkoutPages.find((p) => p.offerId === o.id);
                return (
                  <div
                    key={o.id}
                    className="rounded-[22px] border border-[#e5e5ea] bg-white p-5 text-xs"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-[#1d1d1f]">{o.name}</p>
                        <p className="mt-1 text-[#6e6e73]">{o.description}</p>
                      </div>
                      {cp && (
                        <Link
                          to={`/c/${cp.slug}`}
                          className="shrink-0 rounded-full bg-[#1d1d1f] px-3.5 py-1.5 font-semibold text-white"
                        >
                          /c/{cp.slug} →
                        </Link>
                      )}
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {o.paymentPlans.map((p) => (
                        <span
                          key={p.id}
                          className="rounded-full bg-[#f5f5f7] px-3 py-1 font-medium text-[#1d1d1f]"
                        >
                          {p.label}: ₹{p.amountInr.toLocaleString('en-IN')}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 3. COURSES BUILDER */}
        {tab === 'courses' && (
          <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.3fr]">
            <form
              onSubmit={handleCreateCourse}
              className="space-y-4 rounded-[24px] border border-[#e5e5ea] bg-white p-6"
            >
              <h2 className="text-sm font-semibold text-[#1d1d1f]">Add New Course</h2>
              <input
                type="text"
                required
                placeholder="Course Title"
                value={courseTitle}
                onChange={(e) => setCourseTitle(e.target.value)}
                className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2.5 text-xs"
              />
              <input
                type="text"
                placeholder="Short Subtitle"
                value={courseSubtitle}
                onChange={(e) => setCourseSubtitle(e.target.value)}
                className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2.5 text-xs"
              />
              <input
                type="text"
                required
                placeholder="First Lesson Title"
                value={lessonTitle}
                onChange={(e) => setLessonTitle(e.target.value)}
                className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2.5 text-xs"
              />
              <input
                type="text"
                required
                placeholder="Vimeo Video ID (e.g. 76979871)"
                value={vimeoId}
                onChange={(e) => setVimeoId(e.target.value)}
                className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2.5 text-xs"
              />
              <button
                type="submit"
                className="w-full rounded-full bg-blue-600 py-2.5 text-xs font-semibold text-white hover:bg-blue-700"
              >
                Save Course to Database
              </button>
            </form>

            <div className="space-y-3">
              {courses.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between rounded-[22px] border border-[#e5e5ea] bg-white p-5 text-xs"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#1d1d1f]">{c.title}</p>
                    <p className="mt-0.5 text-[#6e6e73]">
                      {c.modules.reduce((acc, m) => acc + m.lessons.length, 0)} lessons · /learn/
                      {c.slug}
                    </p>
                  </div>
                  <Link
                    to={`/learn/${c.slug}`}
                    className="rounded-full border border-[#e5e5ea] px-4 py-1.5 font-semibold text-[#1d1d1f]"
                  >
                    Open →
                  </Link>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 4. CONTACTS & CRM + GRANT ACCESS */}
        {tab === 'crm' && (
          <div className="mt-6 grid gap-6 lg:grid-cols-[1.2fr_1fr]">
            <section className="space-y-4 rounded-[24px] border border-[#e5e5ea] bg-white p-6">
              <h2 className="text-sm font-semibold text-[#1d1d1f]">
                Contacts Database ({contacts.length}) &amp; Registered Users ({allProfiles.length})
              </h2>
              <div className="space-y-2.5">
                {contacts.map((c) => (
                  <div
                    key={c.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e5e5ea] p-3.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#1d1d1f]">{c.fullName}</p>
                      <p className="text-[#6e6e73]">
                        {c.email} · {c.phone} · Offer source: /c/{c.sourceCheckoutSlug}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-semibold ${
                          c.status === 'customer'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-blue-50 text-blue-700'
                        }`}
                      >
                        {c.status}
                      </span>
                      <button
                        type="button"
                        onClick={async () => {
                          await dispatchCommunication({
                            channel: 'crm_webhook',
                            recipient: c.email,
                            subjectOrTemplate: 'manual_crm_sync',
                            offerId: offers[0]?.id,
                          });
                          notify(`Synced ${c.email} to External CRM.`);
                        }}
                        className="rounded-full border border-[#e5e5ea] px-3 py-1 font-semibold hover:bg-[#f5f5f7]"
                      >
                        Sync CRM
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="space-y-4">
              {/* Admin Grant/Revoke Offer Access */}
              <div className="space-y-3 rounded-[24px] border border-[#e5e5ea] bg-white p-6">
                <h2 className="text-sm font-semibold text-[#1d1d1f]">
                  Grant or Revoke Offer Access
                </h2>
                <select
                  value={grantUserId}
                  onChange={(e) => setGrantUserId(e.target.value)}
                  className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3 py-2 text-xs"
                >
                  <option value="">Select Registered User...</option>
                  {(allProfiles.length > 0 ? allProfiles : [user]).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.fullName} ({p.email})
                    </option>
                  ))}
                </select>
                <select
                  value={grantOfferId}
                  onChange={(e) => setGrantOfferId(e.target.value)}
                  className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3 py-2 text-xs"
                >
                  {offers.map((o) => (
                    <option key={o.id} value={o.id}>
                      Offer: {o.name}
                    </option>
                  ))}
                </select>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={!grantUserId}
                    onClick={async () => {
                      await grantOrRevokeOfferAccess(grantUserId, grantOfferId, 'grant');
                      notify('Offer access granted to user.');
                    }}
                    className="flex-1 rounded-full bg-emerald-600 py-2 text-xs font-semibold text-white disabled:opacity-40"
                  >
                    Grant Access
                  </button>
                  <button
                    type="button"
                    disabled={!grantUserId}
                    onClick={async () => {
                      await grantOrRevokeOfferAccess(grantUserId, grantOfferId, 'revoke');
                      notify('Offer access revoked.');
                    }}
                    className="flex-1 rounded-full border border-red-200 bg-red-50 py-2 text-xs font-semibold text-red-700 disabled:opacity-40"
                  >
                    Revoke Access
                  </button>
                </div>
              </div>

              {/* External CRM Webhook */}
              <div className="space-y-3 rounded-[24px] border border-[#e5e5ea] bg-white p-6">
                <h2 className="flex items-center gap-1.5 text-sm font-semibold text-[#1d1d1f]">
                  <Webhook className="h-4 w-4 text-blue-600" /> External CRM Webhook
                </h2>
                <input
                  type="url"
                  placeholder="https://your-crm.com/api/webhook"
                  value={crmWebhookUrl}
                  onChange={(e) => setCrmWebhookUrl(e.target.value)}
                  className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={async () => {
                    await saveIntegration('crm', Boolean(crmWebhookUrl), {
                      webhook_url: crmWebhookUrl,
                      sync_leads: true,
                      sync_orders: true,
                    });
                    notify('CRM Webhook settings saved.');
                  }}
                  className="w-full rounded-full bg-[#1d1d1f] py-2 text-xs font-semibold text-white"
                >
                  Save CRM Connection
                </button>
              </div>
            </section>
          </div>
        )}

        {/* 5. EMAIL DASHBOARD (RESEND) */}
        {tab === 'email' && (
          <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.2fr]">
            <div className="space-y-4">
              <div className="space-y-3 rounded-[24px] border border-[#e5e5ea] bg-white p-6">
                <h2 className="text-sm font-semibold text-[#1d1d1f]">Resend Email Settings</h2>
                <input
                  type="email"
                  value={resendFromEmail}
                  onChange={(e) => setResendFromEmail(e.target.value)}
                  placeholder="onboarding@superdadsalliance.com"
                  className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={async () => {
                    await saveIntegration('resend', true, {
                      from_email: resendFromEmail,
                      from_name: 'SuperDads Alliance',
                    });
                    notify('Resend sender saved. Add RESEND_API_KEY in Supabase Secrets to send live.');
                  }}
                  className="w-full rounded-full bg-[#1d1d1f] py-2 text-xs font-semibold text-white"
                >
                  Save Resend Config
                </button>
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await dispatchCommunication({
                    channel: 'email_resend',
                    recipient: emailTo,
                    subjectOrTemplate: emailSubject,
                    body: emailBody,
                    offerId: offers[0]?.id,
                  });
                  setEmailTo('');
                  setEmailSubject('');
                  setEmailBody('');
                  notify('Email dispatched via Resend Edge Function.');
                }}
                className="space-y-3 rounded-[24px] border border-[#e5e5ea] bg-white p-6"
              >
                <h2 className="text-sm font-semibold text-[#1d1d1f]">Send Email via Resend</h2>
                <input
                  type="email"
                  required
                  placeholder="Recipient email"
                  value={emailTo}
                  onChange={(e) => setEmailTo(e.target.value)}
                  className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2 text-xs"
                />
                <input
                  type="text"
                  required
                  placeholder="Subject"
                  value={emailSubject}
                  onChange={(e) => setEmailSubject(e.target.value)}
                  className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2 text-xs"
                />
                <textarea
                  rows={3}
                  required
                  placeholder="Email message..."
                  value={emailBody}
                  onChange={(e) => setEmailBody(e.target.value)}
                  className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-blue-600 py-2.5 text-xs font-semibold text-white"
                >
                  <Send className="h-3.5 w-3.5" /> Send Email
                </button>
              </form>
            </div>

            <section className="rounded-[24px] border border-[#e5e5ea] bg-white p-6">
              <h2 className="text-sm font-semibold text-[#1d1d1f]">Email Delivery Logs</h2>
              <div className="mt-4 space-y-2">
                {commLogs
                  .filter((l) => l.channel === 'email_resend')
                  .map((l) => (
                    <div key={l.id} className="rounded-xl border border-[#e5e5ea] p-3 text-xs">
                      <p className="font-semibold text-[#1d1d1f]">
                        {l.recipient} · {l.subjectOrTemplate}
                      </p>
                      <span className="text-[11px] text-[#6e6e73]">Status: {l.status}</span>
                    </div>
                  ))}
              </div>
            </section>
          </div>
        )}

        {/* 6. WHATSAPP DASHBOARD (WATI) */}
        {tab === 'whatsapp' && (
          <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.2fr]">
            <div className="space-y-4">
              <div className="space-y-3 rounded-[24px] border border-[#e5e5ea] bg-white p-6">
                <h2 className="text-sm font-semibold text-[#1d1d1f]">Wati WhatsApp Connection</h2>
                <input
                  type="url"
                  placeholder="https://live-mt-server.wati.io/12345"
                  value={watiEndpoint}
                  onChange={(e) => setWatiEndpoint(e.target.value)}
                  className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2 text-xs"
                />
                <input
                  type="text"
                  placeholder="Default Template Name"
                  value={watiTemplate}
                  onChange={(e) => setWatiTemplate(e.target.value)}
                  className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={async () => {
                    await saveIntegration('wati', Boolean(watiEndpoint), {
                      endpoint: watiEndpoint,
                      default_template: watiTemplate,
                    });
                    notify('Wati settings saved. Add WATI_API_TOKEN in Supabase Secrets.');
                  }}
                  className="w-full rounded-full bg-[#1d1d1f] py-2 text-xs font-semibold text-white"
                >
                  Save Wati Config
                </button>
              </div>

              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  await dispatchCommunication({
                    channel: 'whatsapp_wati',
                    recipient: waPhone,
                    subjectOrTemplate: watiTemplate,
                    body: waMessage,
                    offerId: offers[0]?.id,
                  });
                  setWaMessage('');
                  notify('WhatsApp message dispatched via Wati Edge Function.');
                }}
                className="space-y-3 rounded-[24px] border border-[#e5e5ea] bg-white p-6"
              >
                <h2 className="text-sm font-semibold text-[#1d1d1f]">Send WhatsApp via Wati</h2>
                <input
                  type="tel"
                  required
                  placeholder="+919876543210"
                  value={waPhone}
                  onChange={(e) => setWaPhone(e.target.value)}
                  className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2 text-xs"
                />
                <textarea
                  rows={2}
                  required
                  placeholder="Template parameter message..."
                  value={waMessage}
                  onChange={(e) => setWaMessage(e.target.value)}
                  className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-emerald-600 py-2.5 text-xs font-semibold text-white"
                >
                  <Send className="h-3.5 w-3.5" /> Send WhatsApp
                </button>
              </form>
            </div>

            <section className="rounded-[24px] border border-[#e5e5ea] bg-white p-6">
              <h2 className="text-sm font-semibold text-[#1d1d1f]">WhatsApp Delivery Logs</h2>
              <div className="mt-4 space-y-2">
                {commLogs
                  .filter((l) => l.channel === 'whatsapp_wati')
                  .map((l) => (
                    <div key={l.id} className="rounded-xl border border-[#e5e5ea] p-3 text-xs">
                      <p className="font-semibold text-[#1d1d1f]">
                        {l.recipient} · {l.subjectOrTemplate}
                      </p>
                      <span className="text-[11px] text-[#6e6e73]">Status: {l.status}</span>
                    </div>
                  ))}
              </div>
            </section>
          </div>
        )}

        {/* 7. RAZORPAY GATEWAY */}
        {tab === 'payments' && (
          <section className="mt-6 max-w-xl space-y-4 rounded-[24px] border border-[#e5e5ea] bg-white p-6">
            <h2 className="text-sm font-semibold text-[#1d1d1f]">
              Razorpay Payment Gateway (Auto-Linked to All Offer Pages)
            </h2>
            <input
              type="text"
              placeholder="Razorpay Key ID (rzp_test_... or rzp_live_...)"
              value={rzpKeyId}
              onChange={(e) => setRzpKeyId(e.target.value)}
              className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2.5 text-xs"
            />
            <select
              value={rzpMode}
              onChange={(e) => setRzpMode(e.target.value as 'test' | 'live')}
              className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2.5 text-xs"
            >
              <option value="test">Test Mode</option>
              <option value="live">Live Mode</option>
            </select>
            <div className="rounded-xl bg-[#f5f5f7] p-3 text-xs text-[#6e6e73]">
              <p className="font-semibold text-[#1d1d1f]">Webhook URL for Razorpay Dashboard:</p>
              <code className="mt-1 block break-all text-[11px]">
                https://ttisyhjzvkllyqghoyzb.supabase.co/functions/v1/razorpay-webhook
              </code>
            </div>
            <button
              type="button"
              onClick={async () => {
                await saveIntegration('razorpay', Boolean(rzpKeyId), {
                  key_id: rzpKeyId,
                  mode: rzpMode,
                });
                notify('Razorpay configuration saved.');
              }}
              className="w-full rounded-full bg-blue-600 py-2.5 text-xs font-semibold text-white"
            >
              Save Razorpay Settings
            </button>
          </section>
        )}

        {/* 8. AWS S3 STORAGE (EBOOKS & VOICE) */}
        {tab === 'storage' && (
          <section className="mt-6 max-w-xl space-y-4 rounded-[24px] border border-[#e5e5ea] bg-white p-6">
            <h2 className="text-sm font-semibold text-[#1d1d1f]">
              AWS S3 Private Media Storage (Non-Downloadable Flipbooks &amp; Voice)
            </h2>
            <p className="text-xs text-[#6e6e73]">
              Videos stream via Vimeo; all PDFs/eBooks (Flipbook Reader) and Audio/Voice lessons
              stream securely from your private AWS S3 bucket via the{' '}
              <code>get-signed-media</code> Edge Function with downloads disabled.
            </p>
            <div>
              <label className="block text-xs font-semibold text-[#1d1d1f]">S3 Bucket Name</label>
              <input
                type="text"
                value={s3Bucket}
                onChange={(e) => setS3Bucket(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1d1d1f]">AWS Region</label>
              <input
                type="text"
                value={s3Region}
                onChange={(e) => setS3Region(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2.5 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1d1d1f]">
                CloudFront Domain (optional)
              </label>
              <input
                type="text"
                placeholder="d1234abcd.cloudfront.net"
                value={s3Cloudfront}
                onChange={(e) => setS3Cloudfront(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2.5 text-xs"
              />
            </div>
            <button
              type="button"
              onClick={async () => {
                await saveIntegration('aws_s3', Boolean(s3Bucket), {
                  bucket: s3Bucket,
                  region: s3Region,
                  cloudfront_domain: s3Cloudfront,
                });
                notify('AWS S3 storage settings saved. Add AWS_ACCESS_KEY_ID & AWS_SECRET_ACCESS_KEY in Supabase Secrets.');
              }}
              className="w-full rounded-full bg-blue-600 py-2.5 text-xs font-semibold text-white"
            >
              Save AWS S3 Settings
            </button>
          </section>
        )}
      </main>
    </div>
  );
}
