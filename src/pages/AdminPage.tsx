import {
  BookOpen,
  CreditCard,
  HardDrive,
  IndianRupee,
  Lock,
  Mail,
  MessageCircle,
  Palette,
  RotateCcw,
  Send,
  ShoppingBag,
  Users,
  Webhook,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { SdaHeader } from '../components/SdaHeader';
import { BrandingPanel } from '../components/admin/BrandingPanel';
import { OfferBuilderPanel } from '../components/admin/OfferBuilderPanel';
import { useSda } from '../context/SdaContext';

type AdminTab =
  | 'sales'
  | 'offers'
  | 'courses'
  | 'crm'
  | 'email'
  | 'whatsapp'
  | 'payments'
  | 'storage'
  | 'branding';

export function AdminPage() {
  const {
    user,
    allProfiles,
    courses,
    offers,
    contacts,
    orders,
    integrations,
    commLogs,
    refundOrderAndRevoke,
    addCourseWithLesson,
    grantOrRevokeOfferAccess,
    saveIntegration,
    dispatchCommunication,
  } = useSda();

  const [tab, setTab] = useState<AdminTab>('offers');
  const [toast, setToast] = useState('');

  // Course Builder
  const [courseTitle, setCourseTitle] = useState('');
  const [courseSubtitle, setCourseSubtitle] = useState('');
  const [lessonTitle, setLessonTitle] = useState('');
  const [mediaType, setMediaType] = useState<'video' | 'audio'>('video');
  const [vimeoId, setVimeoId] = useState('76979871');
  const [s3AudioKey, setS3AudioKey] = useState('');

  // Grant Access
  const [grantUserId, setGrantUserId] = useState('');
  const [grantOfferId, setGrantOfferId] = useState(offers[0]?.id ?? '');

  // Integrations
  const rzpInt = integrations.find((i) => i.id === 'razorpay');
  const resendInt = integrations.find((i) => i.id === 'resend');
  const watiInt = integrations.find((i) => i.id === 'wati');
  const crmInt = integrations.find((i) => i.id === 'crm');
  const s3Int = integrations.find((i) => i.id === 'aws_s3');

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
            Signed in as {user.email} ({user.role}). Only accounts with role <code>admin</code>{' '}
            in Supabase <code>public.profiles</code> can open the Admin Dashboard.
          </p>
          <Link
            to="/"
            className="mt-5 inline-block rounded-full bg-[#1d1d1f] px-5 py-2.5 text-xs font-semibold text-white"
          >
            Back to Dashboard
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

  const handleCreateCourse = async (e: FormEvent) => {
    e.preventDefault();
    if (!courseTitle.trim() || !lessonTitle.trim()) return;
    await addCourseWithLesson({
      title: courseTitle,
      subtitle: courseSubtitle,
      mediaType,
      lessonTitle,
      vimeoVideoId: vimeoId,
      s3AudioKey,
    });
    setCourseTitle('');
    setCourseSubtitle('');
    setLessonTitle('');
    setS3AudioKey('');
    notify('Course & initial lesson saved.');
  };

  const SIDEBAR_GROUPS: Array<{
    heading: string;
    items: Array<{ id: AdminTab; label: string; icon: typeof IndianRupee }>;
  }> = [
    {
      heading: 'Products & Revenue',
      items: [
        { id: 'offers', label: 'Offers & Checkouts', icon: ShoppingBag },
        { id: 'sales', label: 'Sales & Orders', icon: IndianRupee },
        { id: 'courses', label: 'Courses & Content', icon: BookOpen },
      ],
    },
    {
      heading: 'CRM & Messaging',
      items: [
        { id: 'crm', label: 'Contacts & CRM', icon: Users },
        { id: 'email', label: 'Email (Resend)', icon: Mail },
        { id: 'whatsapp', label: 'WhatsApp (Wati)', icon: MessageCircle },
      ],
    },
    {
      heading: 'Settings & Infra',
      items: [
        { id: 'branding', label: 'Site & Branding', icon: Palette },
        { id: 'payments', label: 'Razorpay', icon: CreditCard },
        { id: 'storage', label: 'AWS S3 Storage', icon: HardDrive },
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-[#f5f5f7]">
      <SdaHeader sectionLabel="Admin Studio" />

      <div className="mx-auto flex max-w-[1400px] flex-col gap-6 px-4 py-7 lg:flex-row lg:px-6">
        {/* Left Admin Sidebar */}
        <aside className="w-full shrink-0 rounded-2xl border border-[#e5e5ea] bg-white p-4 lg:w-64 lg:self-start">
          <p className="px-2 text-sm font-bold text-[#1d1d1f]">Admin Studio</p>
          <p className="px-2 text-[11px] text-[#6e6e73]">{user.email}</p>

          <div className="mt-5 space-y-5">
            {SIDEBAR_GROUPS.map((grp) => (
              <div key={grp.heading}>
                <p className="px-2 text-[10px] font-semibold uppercase tracking-wider text-[#6e6e73]">
                  {grp.heading}
                </p>
                <nav className="mt-1.5 space-y-1">
                  {grp.items.map((item) => {
                    const Icon = item.icon;
                    const active = tab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setTab(item.id)}
                        className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium transition ${
                          active
                            ? 'bg-[#eff6ff] font-semibold text-[#2563eb]'
                            : 'text-[#424245] hover:bg-[#f5f5f7]'
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </nav>
              </div>
            ))}
          </div>
        </aside>

        {/* Main Workspace */}
        <main className="min-w-0 flex-1 space-y-5">
          {toast && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900">
              {toast}
            </div>
          )}

          {tab === 'offers' && <OfferBuilderPanel onNotify={notify} />}
          {tab === 'branding' && <BrandingPanel onNotify={notify} />}

          {tab === 'sales' && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-4">
                <div className="rounded-2xl border border-[#e5e5ea] bg-white p-5">
                  <p className="text-xs text-[#6e6e73]">Gross Revenue</p>
                  <p className="mt-1 text-2xl font-bold text-[#1d1d1f]">
                    ₹{totalRevenueInr.toLocaleString('en-IN')}
                  </p>
                </div>
                <div className="rounded-2xl border border-[#e5e5ea] bg-white p-5">
                  <p className="text-xs text-[#6e6e73]">Paid Orders</p>
                  <p className="mt-1 text-2xl font-bold text-[#1d1d1f]">{paidOrders.length}</p>
                </div>
                <div className="rounded-2xl border border-[#e5e5ea] bg-white p-5">
                  <p className="text-xs text-[#6e6e73]">Contacts &amp; Leads</p>
                  <p className="mt-1 text-2xl font-bold text-[#1d1d1f]">{contacts.length}</p>
                </div>
                <div className="rounded-2xl border border-[#e5e5ea] bg-white p-5">
                  <p className="text-xs text-[#6e6e73]">Active Offers</p>
                  <p className="mt-1 text-2xl font-bold text-[#1d1d1f]">{offers.length}</p>
                </div>
              </div>

              <section className="rounded-2xl border border-[#e5e5ea] bg-white p-6">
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

          {tab === 'courses' && (
            <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
              <form
                onSubmit={handleCreateCourse}
                className="space-y-4 rounded-2xl border border-[#e5e5ea] bg-white p-6"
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
                <select
                  value={mediaType}
                  onChange={(e) => setMediaType(e.target.value as 'video' | 'audio')}
                  className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2.5 text-xs"
                >
                  <option value="video">Video Lesson (Vimeo)</option>
                  <option value="audio">Audio / Voice Lesson (AWS S3)</option>
                </select>
                {mediaType === 'video' ? (
                  <input
                    type="text"
                    required
                    placeholder="Vimeo Video ID (e.g. 76979871)"
                    value={vimeoId}
                    onChange={(e) => setVimeoId(e.target.value)}
                    className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2.5 text-xs"
                  />
                ) : (
                  <input
                    type="text"
                    required
                    placeholder="AWS S3 Audio Key (e.g. audio/evening-reset.mp3)"
                    value={s3AudioKey}
                    onChange={(e) => setS3AudioKey(e.target.value)}
                    className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2.5 text-xs"
                  />
                )}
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
                    className="flex items-center justify-between rounded-2xl border border-[#e5e5ea] bg-white p-5 text-xs"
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

          {tab === 'crm' && (
            <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
              <section className="space-y-4 rounded-2xl border border-[#e5e5ea] bg-white p-6">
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
                          {c.email} · {c.phone} · /c/{c.sourceCheckoutSlug}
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
                            notify(`Synced ${c.email} to Lovable CRM.`);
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
                <div className="space-y-3 rounded-2xl border border-[#e5e5ea] bg-white p-6">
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
                        notify('Offer access granted.');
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

                <div className="space-y-3 rounded-2xl border border-[#e5e5ea] bg-white p-6">
                  <h2 className="flex items-center gap-1.5 text-sm font-semibold text-[#1d1d1f]">
                    <Webhook className="h-4 w-4 text-blue-600" /> Lovable CRM Webhook
                  </h2>
                  <input
                    type="url"
                    placeholder="https://your-lovable-crm.com/api/webhook"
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

          {tab === 'email' && (
            <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
              <div className="space-y-4">
                <div className="space-y-3 rounded-2xl border border-[#e5e5ea] bg-white p-6">
                  <h2 className="text-sm font-semibold text-[#1d1d1f]">Resend Email Settings</h2>
                  <input
                    type="email"
                    value={resendFromEmail}
                    onChange={(e) => setResendFromEmail(e.target.value)}
                    className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2 text-xs"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      await saveIntegration('resend', true, {
                        from_email: resendFromEmail,
                        from_name: 'SuperDads Alliance',
                      });
                      notify('Resend config saved.');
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
                    notify('Email dispatched via Resend.');
                  }}
                  className="space-y-3 rounded-2xl border border-[#e5e5ea] bg-white p-6"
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

              <section className="rounded-2xl border border-[#e5e5ea] bg-white p-6">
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

          {tab === 'whatsapp' && (
            <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr]">
              <div className="space-y-4">
                <div className="space-y-3 rounded-2xl border border-[#e5e5ea] bg-white p-6">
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
                      notify('Wati settings saved.');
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
                    notify('WhatsApp message dispatched via Wati.');
                  }}
                  className="space-y-3 rounded-2xl border border-[#e5e5ea] bg-white p-6"
                >
                  <h2 className="text-sm font-semibold text-[#1d1d1f]">Send WhatsApp via Wati</h2>
                  <input
                    type="tel"
                    required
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

              <section className="rounded-2xl border border-[#e5e5ea] bg-white p-6">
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

          {tab === 'payments' && (
            <section className="max-w-xl space-y-4 rounded-2xl border border-[#e5e5ea] bg-white p-6">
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

          {tab === 'storage' && (
            <section className="max-w-xl space-y-4 rounded-2xl border border-[#e5e5ea] bg-white p-6">
              <h2 className="text-sm font-semibold text-[#1d1d1f]">
                AWS S3 Private Media Storage (Non-Downloadable eBooks &amp; Voice)
              </h2>
              <input
                type="text"
                placeholder="S3 Bucket Name"
                value={s3Bucket}
                onChange={(e) => setS3Bucket(e.target.value)}
                className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2.5 text-xs"
              />
              <input
                type="text"
                placeholder="AWS Region (e.g. ap-south-1)"
                value={s3Region}
                onChange={(e) => setS3Region(e.target.value)}
                className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2.5 text-xs"
              />
              <input
                type="text"
                placeholder="CloudFront Domain (optional)"
                value={s3Cloudfront}
                onChange={(e) => setS3Cloudfront(e.target.value)}
                className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2.5 text-xs"
              />
              <button
                type="button"
                onClick={async () => {
                  await saveIntegration('aws_s3', Boolean(s3Bucket), {
                    bucket: s3Bucket,
                    region: s3Region,
                    cloudfront_domain: s3Cloudfront,
                  });
                  notify('AWS S3 storage settings saved.');
                }}
                className="w-full rounded-full bg-blue-600 py-2.5 text-xs font-semibold text-white"
              >
                Save AWS S3 Settings
              </button>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
