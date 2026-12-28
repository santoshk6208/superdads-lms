import { Plus, RotateCcw } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { SdaHeader } from '../components/SdaHeader';
import { useSda } from '../context/SdaContext';

export function AdminPage() {
  const {
    courses,
    offers,
    checkoutPages,
    contacts,
    orders,
    automations,
    broadcasts,
    refundOrderAndRevoke,
    addOffer,
    addCheckoutPage,
    toggleAutomation,
    sendBroadcast,
  } = useSda();

  const [tab, setTab] = useState<'orders' | 'leads' | 'offers' | 'pages' | 'automation'>('orders');
  const [bcTitle, setBcTitle] = useState('');
  const [bcChannel, setBcChannel] = useState<'whatsapp' | 'email'>('whatsapp');
  const [bcAudience, setBcAudience] = useState<'All Members' | 'Leads Only' | 'Gold Tier'>('All Members');
  const [bcMessage, setBcMessage] = useState('');

  // Quick Offer Builder state
  const [offerName, setOfferName] = useState('');
  const [offerFree, setOfferFree] = useState(false);
  const [oneTimePrice, setOneTimePrice] = useState(4999);
  const [emiPrice, setEmiPrice] = useState(1800);
  const [selectedCourseId, setSelectedCourseId] = useState(courses[0]?.id ?? '');

  // Quick Checkout Page Builder state
  const [pageSlug, setPageSlug] = useState('');
  const [pageOfferId, setPageOfferId] = useState(offers[0]?.id ?? '');
  const [pageHeadline, setPageHeadline] = useState('');
  const [redirectUrl, setRedirectUrl] = useState('');

  const handleCreateOffer = (e: FormEvent) => {
    e.preventDefault();
    if (!offerName.trim()) return;
    const id = `offer-${Date.now()}`;
    addOffer({
      id,
      slug: offerName.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
      name: offerName.trim(),
      description: 'Created in Admin Offer Builder',
      isFree: offerFree,
      isActive: true,
      courseIds: selectedCourseId ? [selectedCourseId] : [],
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
              label: 'One-Time Payment',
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
    });
    setOfferName('');
  };

  const handleCreateCheckoutPage = (e: FormEvent) => {
    e.preventDefault();
    if (!pageSlug.trim() || !pageHeadline.trim()) return;
    addCheckoutPage({
      id: `chk-${Date.now()}`,
      slug: pageSlug.toLowerCase().replace(/[^a-z0-9-]+/g, '-'),
      offerId: pageOfferId || offers[0].id,
      headline: pageHeadline.trim(),
      subheadline: 'Instant automated enrollment via Razorpay.',
      bannerUrl: '/images/course-arch.jpg',
      description: 'Configured in SDA Checkout Page Builder.',
      postPaymentRedirectUrl: redirectUrl.trim() || undefined,
      isPublished: true,
    });
    setPageSlug('');
    setPageHeadline('');
    setRedirectUrl('');
  };

  return (
    <div className="min-h-screen bg-[#f5f5f7]">
      <SdaHeader sectionLabel="Admin Console & Order Inspector" />

      <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-[#1d1d1f]">SDA Admin Console</h1>
            <p className="text-xs text-[#6e6e73]">
              Manage Offers, Checkout Pages, Leads (2-step capture), and Razorpay Order Refunds.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { id: 'orders' as const, label: `Orders (${orders.length})` },
              { id: 'leads' as const, label: `Leads (${contacts.length})` },
              { id: 'offers' as const, label: `Offers (${offers.length})` },
              { id: 'pages' as const, label: `Checkout Pages (${checkoutPages.length})` },
              { id: 'automation' as const, label: `Automation (${automations.length})` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  tab === t.id
                    ? 'bg-[#1d1d1f] text-white'
                    : 'border border-[#e5e5ea] bg-white text-[#6e6e73] hover:text-[#1d1d1f]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Orders & Entitlement Inspector */}
        {tab === 'orders' && (
          <section className="mt-6 rounded-[24px] border border-[#e5e5ea] bg-white p-6">
            <h2 className="text-sm font-semibold text-[#1d1d1f]">
              Order &amp; Entitlement Inspector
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
                        Razorpay: {ord.razorpayPaymentId ?? ord.razorpayOrderId ?? 'Free'} ·
                        ₹{ord.finalAmountInr.toLocaleString('en-IN')}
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
        )}

        {/* Leads Table */}
        {tab === 'leads' && (
          <section className="mt-6 rounded-[24px] border border-[#e5e5ea] bg-white p-6">
            <h2 className="text-sm font-semibold text-[#1d1d1f]">
              Captured Contacts &amp; Leads (Step 1 Checkout)
            </h2>
            <div className="mt-4 space-y-2.5">
              {contacts.map((c) => (
                <div
                  key={c.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e5e5ea] p-3.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#1d1d1f]">{c.fullName}</p>
                    <p className="text-[#6e6e73]">
                      {c.email} · {c.phone} · Source: /c/{c.sourceCheckoutSlug}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 font-semibold ${
                      c.status === 'customer'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-blue-50 text-blue-700'
                    }`}
                  >
                    {c.status}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Offers Builder */}
        {tab === 'offers' && (
          <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.3fr]">
            <form
              onSubmit={handleCreateOffer}
              className="space-y-4 rounded-[24px] border border-[#e5e5ea] bg-white p-6"
            >
              <h2 className="text-sm font-semibold text-[#1d1d1f]">Create Offer</h2>
              <input
                type="text"
                required
                placeholder="Offer Name (e.g. Fatherhood Sprint)"
                value={offerName}
                onChange={(e) => setOfferName(e.target.value)}
                className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2.5 text-xs outline-none"
              />
              <select
                value={selectedCourseId}
                onChange={(e) => setSelectedCourseId(e.target.value)}
                className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2.5 text-xs"
              >
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    Grants: {c.title}
                  </option>
                ))}
              </select>
              <label className="flex items-center gap-2 text-xs font-medium text-[#1d1d1f]">
                <input
                  type="checkbox"
                  checked={offerFree}
                  onChange={(e) => setOfferFree(e.target.checked)}
                />
                Free Offer (₹0 Lead Magnet)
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
              <button
                type="submit"
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-blue-600 py-2.5 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <Plus className="h-3.5 w-3.5" /> Save Offer
              </button>
            </form>

            <div className="space-y-3">
              {offers.map((o) => (
                <div
                  key={o.id}
                  className="rounded-[22px] border border-[#e5e5ea] bg-white p-5 text-xs"
                >
                  <p className="text-sm font-semibold text-[#1d1d1f]">{o.name}</p>
                  <p className="mt-1 text-[#6e6e73]">{o.description}</p>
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
              ))}
            </div>
          </div>
        )}

        {/* Checkout Pages Builder */}
        {tab === 'pages' && (
          <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.3fr]">
            <form
              onSubmit={handleCreateCheckoutPage}
              className="space-y-4 rounded-[24px] border border-[#e5e5ea] bg-white p-6"
            >
              <h2 className="text-sm font-semibold text-[#1d1d1f]">Create Checkout Page</h2>
              <input
                type="text"
                required
                placeholder="URL Slug (e.g. jan-cohort)"
                value={pageSlug}
                onChange={(e) => setPageSlug(e.target.value)}
                className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2.5 text-xs"
              />
              <select
                value={pageOfferId}
                onChange={(e) => setPageOfferId(e.target.value)}
                className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2.5 text-xs"
              >
                {offers.map((o) => (
                  <option key={o.id} value={o.id}>
                    Offer: {o.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                placeholder="Headline"
                value={pageHeadline}
                onChange={(e) => setPageHeadline(e.target.value)}
                className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2.5 text-xs"
              />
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
                <Plus className="h-3.5 w-3.5" /> Publish Checkout Page
              </button>
            </form>

            <div className="space-y-3">
              {checkoutPages.map((cp) => (
                <div
                  key={cp.id}
                  className="flex items-center justify-between rounded-[22px] border border-[#e5e5ea] bg-white p-5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#1d1d1f]">{cp.headline}</p>
                    <p className="mt-0.5 text-[#6e6e73]">/c/{cp.slug}</p>
                  </div>
                  <Link
                    to={`/c/${cp.slug}`}
                    className="rounded-full bg-[#1d1d1f] px-4 py-2 font-semibold text-white"
                  >
                    Open Page →
                  </Link>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Automation & Broadcasts */}
        {tab === 'automation' && (
          <div className="mt-6 grid gap-6 lg:grid-cols-[1.2fr_1fr]">
            <section className="rounded-[24px] border border-[#e5e5ea] bg-white p-6">
              <h2 className="text-sm font-semibold text-[#1d1d1f]">
                WhatsApp &amp; Email Automation Rules
              </h2>
              <div className="mt-4 space-y-3">
                {automations.map((rule) => (
                  <div
                    key={rule.id}
                    className="rounded-2xl border border-[#e5e5ea] p-4 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[10px] font-semibold uppercase text-blue-700">
                          {rule.channel}
                        </span>
                        <p className="mt-1.5 font-semibold text-[#1d1d1f]">{rule.name}</p>
                        <p className="text-[11px] text-[#6e6e73]">Trigger: {rule.triggerEvent}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleAutomation(rule.id)}
                        className={`rounded-full px-3.5 py-1 text-[11px] font-semibold ${
                          rule.isActive
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-zinc-100 text-zinc-600'
                        }`}
                      >
                        {rule.isActive ? 'Active' : 'Paused'}
                      </button>
                    </div>
                    <p className="mt-2 rounded-xl bg-[#f5f5f7] p-2.5 font-mono text-[11px] text-[#424245]">
                      {rule.templatePreview}
                    </p>
                  </div>
                ))}
              </div>
            </section>

            <section className="space-y-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!bcTitle.trim() || !bcMessage.trim()) return;
                  sendBroadcast({
                    title: bcTitle.trim(),
                    channel: bcChannel,
                    audience: bcAudience,
                    message: bcMessage.trim(),
                  });
                  setBcTitle('');
                  setBcMessage('');
                }}
                className="space-y-3 rounded-[24px] border border-[#e5e5ea] bg-white p-6"
              >
                <h2 className="text-sm font-semibold text-[#1d1d1f]">Send Broadcast</h2>
                <input
                  type="text"
                  required
                  placeholder="Broadcast Title"
                  value={bcTitle}
                  onChange={(e) => setBcTitle(e.target.value)}
                  className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2 text-xs"
                />
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={bcChannel}
                    onChange={(e) => setBcChannel(e.target.value as 'whatsapp' | 'email')}
                    className="rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3 py-2 text-xs"
                  >
                    <option value="whatsapp">WhatsApp</option>
                    <option value="email">Email</option>
                  </select>
                  <select
                    value={bcAudience}
                    onChange={(e) =>
                      setBcAudience(
                        e.target.value as 'All Members' | 'Leads Only' | 'Gold Tier'
                      )
                    }
                    className="rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3 py-2 text-xs"
                  >
                    <option value="All Members">All Members</option>
                    <option value="Leads Only">Leads Only</option>
                    <option value="Gold Tier">Gold Tier</option>
                  </select>
                </div>
                <textarea
                  required
                  rows={3}
                  placeholder="Message body..."
                  value={bcMessage}
                  onChange={(e) => setBcMessage(e.target.value)}
                  className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2 text-xs"
                />
                <button
                  type="submit"
                  className="w-full rounded-full bg-blue-600 py-2.5 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  Send Broadcast
                </button>
              </form>

              <div className="rounded-[24px] border border-[#e5e5ea] bg-white p-5">
                <h3 className="text-xs font-semibold text-[#1d1d1f]">
                  Sent Broadcasts ({broadcasts.length})
                </h3>
                <div className="mt-3 space-y-2">
                  {broadcasts.map((b) => (
                    <div key={b.id} className="rounded-xl bg-[#f5f5f7] p-3 text-xs">
                      <p className="font-semibold text-[#1d1d1f]">
                        {b.title} · <span className="uppercase">{b.channel}</span> ({b.audience})
                      </p>
                      <p className="mt-1 text-[#6e6e73]">{b.message}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
