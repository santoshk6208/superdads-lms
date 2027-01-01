import { useState, type FormEvent } from 'react';
import {
  Award,
  BarChart3,
  Calendar,
  Copy,
  GitBranch,
  Plus,
  Tag,
  Trash2,
  TrendingUp,
  Video,
  Webhook,
} from 'lucide-react';
import { useSda } from '../../context/SdaContext';

interface TagMangoStudioPanelProps {
  mode: 'analytics' | 'coupons' | 'events' | 'tracking';
  onNotify: (msg: string) => void;
}

export function TagMangoStudioPanel({ mode, onNotify }: TagMangoStudioPanelProps) {
  const {
    offers,
    orders,
    contacts,
    courses,
    coupons,
    addCoupon,
    events,
    addEvent,
    deleteEvent,
    certificates,
    user,
  } = useSda();

  // Coupon form
  const [couponCode, setCouponCode] = useState('');
  const [discountType, setDiscountType] = useState<'percent' | 'flat_inr'>('percent');
  const [discountValue, setDiscountValue] = useState('20');
  const [couponOfferId, setCouponOfferId] = useState('');

  // Event form
  const [evTitle, setEvTitle] = useState('');
  const [evHost, setEvHost] = useState(user.fullName);
  const [evDate, setEvDate] = useState('Saturday, 10 Jan');
  const [evTime, setEvTime] = useState('8:00 PM IST');
  const [evUrl, setEvUrl] = useState('https://zoom.us/j/');
  const [evDesc, setEvDesc] = useState('');

  // Tracking Pixels (persisted in localStorage for instant studio preview)
  const [metaPixel, setMetaPixel] = useState(() => localStorage.getItem('sda_meta_pixel') ?? '');
  const [gtmId, setGtmId] = useState(() => localStorage.getItem('sda_gtm_id') ?? '');
  const [zapierHook, setZapierHook] = useState(() => localStorage.getItem('sda_zapier_hook') ?? '');
  const [pabblyHook, setPabblyHook] = useState(() => localStorage.getItem('sda_pabbly_hook') ?? '');

  if (mode === 'analytics') {
    const paidOrders = orders.filter((o) => o.status === 'paid');
    const revenue = paidOrders.reduce((acc, o) => acc + o.finalAmountInr, 0);
    const customersCount = contacts.filter((c) => c.status === 'customer').length;
    const convRate =
      contacts.length > 0 ? Math.round((customersCount / contacts.length) * 100) : 0;

    // Group offers into TagMango-style Value Ladder Levels
    const level0 = offers.filter((o) => o.isFree);
    const level1 = offers.filter(
      (o) => !o.isFree && (o.paymentPlans[0]?.amountInr ?? 0) > 0 && (o.paymentPlans[0]?.amountInr ?? 0) <= 2500
    );
    const level2 = offers.filter(
      (o) => !o.isFree && (o.paymentPlans[0]?.amountInr ?? 0) > 2500 && (o.paymentPlans[0]?.amountInr ?? 0) <= 20000
    );
    const level3 = offers.filter(
      (o) => !o.isFree && (o.paymentPlans[0]?.amountInr ?? 0) > 20000
    );

    const levels = [
      { level: 0, name: 'Level 0 · Lead Magnets & Free Access', items: level0 },
      { level: 1, name: 'Level 1 · Entry Workshops & Initiation', items: level1 },
      { level: 2, name: 'Level 2 · Core Journeys & Memberships', items: level2 },
      { level: 3, name: 'Level 3 · Integration & 1:1 Coaching', items: level3 },
    ];

    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-4">
          <div className="rounded-2xl border border-[#e5e5ea] bg-white p-5">
            <div className="flex items-center justify-between text-xs text-[#6e6e73]">
              <span>Gross Revenue</span>
              <TrendingUp className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-1.5 text-2xl font-bold text-[#1d1d1f]">
              ₹{revenue.toLocaleString('en-IN')}
            </p>
          </div>
          <div className="rounded-2xl border border-[#e5e5ea] bg-white p-5">
            <div className="flex items-center justify-between text-xs text-[#6e6e73]">
              <span>Lead → Customer</span>
              <BarChart3 className="h-4 w-4 text-blue-600" />
            </div>
            <p className="mt-1.5 text-2xl font-bold text-[#1d1d1f]">{convRate}%</p>
          </div>
          <div className="rounded-2xl border border-[#e5e5ea] bg-white p-5">
            <p className="text-xs text-[#6e6e73]">Total Contacts</p>
            <p className="mt-1.5 text-2xl font-bold text-[#1d1d1f]">{contacts.length}</p>
          </div>
          <div className="rounded-2xl border border-[#e5e5ea] bg-white p-5">
            <p className="text-xs text-[#6e6e73]">Published Courses</p>
            <p className="mt-1.5 text-2xl font-bold text-[#1d1d1f]">
              {courses.filter((c) => c.isPublished).length}
            </p>
          </div>
        </div>

        <section className="rounded-2xl border border-[#e5e5ea] bg-white p-6 space-y-4">
          <div className="flex items-center gap-2">
            <GitBranch className="h-4 w-4 text-blue-600" />
            <div>
              <h2 className="text-sm font-bold text-[#1d1d1f]">
                Value Ladder &amp; Conversion Path
              </h2>
              <p className="text-xs text-[#6e6e73]">
                Live breakdown of how subscribers move from free offers into core journeys and coaching.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {levels.map((lvl) => (
              <div
                key={lvl.level}
                className="rounded-2xl border border-[#e5e5ea] bg-[#f5f5f7]/60 p-4"
              >
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#6e6e73]">
                  {lvl.name}
                </p>
                {lvl.items.length === 0 ? (
                  <p className="mt-2 text-xs text-slate-400">
                    No offers in this tier yet. Create one in Offers &amp; Checkouts.
                  </p>
                ) : (
                  <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {lvl.items.map((o) => {
                      const oOrders = paidOrders.filter((ord) => ord.offerId === o.id).length;
                      const price = o.isFree
                        ? 'Free'
                        : `₹${(o.paymentPlans[0]?.amountInr ?? 0).toLocaleString('en-IN')}`;
                      return (
                        <div
                          key={o.id}
                          className="rounded-xl border border-[#e5e5ea] bg-white p-3.5 text-xs"
                        >
                          <p className="font-semibold text-[#1d1d1f] truncate">{o.name}</p>
                          <div className="mt-1.5 flex items-center justify-between text-[#6e6e73]">
                            <span>{price}</span>
                            <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
                              {oOrders} enrolled
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  }

  if (mode === 'coupons') {
    const handleCreateCoupon = async (e: FormEvent) => {
      e.preventDefault();
      if (!couponCode.trim()) return;
      await addCoupon({
        id: `coup-${Date.now()}`,
        code: couponCode.trim().toUpperCase(),
        discountType,
        discountValue: Math.max(1, Number(discountValue) || 10),
        offerId: couponOfferId || undefined,
        usedCount: 0,
        isActive: true,
      });
      setCouponCode('');
      onNotify('Coupon created and synced to database.');
    };

    return (
      <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <form
          onSubmit={handleCreateCoupon}
          className="space-y-4 rounded-2xl border border-[#e5e5ea] bg-white p-6 self-start"
        >
          <div className="flex items-center gap-2">
            <Tag className="h-4 w-4 text-blue-600" />
            <h2 className="text-sm font-bold text-[#1d1d1f]">Create Discount Coupon</h2>
          </div>
          <input
            required
            value={couponCode}
            onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
            placeholder="Code (e.g., SUPERDAD20)"
            className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2.5 text-xs font-mono uppercase"
          />
          <div className="grid grid-cols-2 gap-3">
            <select
              value={discountType}
              onChange={(e) => setDiscountType(e.target.value as 'percent' | 'flat_inr')}
              className="rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3 py-2.5 text-xs"
            >
              <option value="percent">Percentage (%)</option>
              <option value="flat_inr">Flat Amount (₹)</option>
            </select>
            <input
              type="number"
              min={1}
              required
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              className="rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3 py-2.5 text-xs"
            />
          </div>
          <select
            value={couponOfferId}
            onChange={(e) => setCouponOfferId(e.target.value)}
            className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3 py-2.5 text-xs"
          >
            <option value="">All Offers</option>
            {offers.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="w-full rounded-full bg-blue-600 py-2.5 text-xs font-semibold text-white hover:bg-blue-700"
          >
            Save Coupon
          </button>
        </form>

        <section className="rounded-2xl border border-[#e5e5ea] bg-white p-6">
          <h2 className="text-sm font-bold text-[#1d1d1f]">Active Coupons ({coupons.length})</h2>
          <div className="mt-4 space-y-2.5">
            {coupons.length === 0 ? (
              <p className="text-xs text-[#6e6e73]">No coupons created yet.</p>
            ) : (
              coupons.map((c) => {
                const linkedOffer = offers.find((o) => o.id === c.offerId);
                return (
                  <div
                    key={c.id}
                    className="flex items-center justify-between rounded-xl border border-[#e5e5ea] p-3.5 text-xs"
                  >
                    <div>
                      <p className="font-mono font-bold text-[#1d1d1f]">{c.code}</p>
                      <p className="text-[#6e6e73]">
                        {c.discountType === 'percent'
                          ? `${c.discountValue}% off`
                          : `₹${c.discountValue} off`}{' '}
                        · {linkedOffer ? linkedOffer.name : 'All Offers'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(c.code);
                        onNotify(`Copied ${c.code}`);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#e5e5ea] px-2.5 py-1 text-xs font-semibold hover:bg-[#f5f5f7]"
                    >
                      <Copy className="h-3 w-3" /> Copy
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>
    );
  }

  if (mode === 'events') {
    const handleAddEvent = (e: FormEvent) => {
      e.preventDefault();
      if (!evTitle.trim()) return;
      addEvent({
        title: evTitle.trim(),
        hostName: evHost.trim() || user.fullName,
        dateLabel: evDate.trim(),
        timeLabel: evTime.trim(),
        meetingUrl: evUrl.trim(),
        description: evDesc.trim(),
      });
      setEvTitle('');
      setEvDesc('');
      onNotify('Live workshop published to /events.');
    };

    return (
      <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <form
          onSubmit={handleAddEvent}
          className="space-y-4 rounded-2xl border border-[#e5e5ea] bg-white p-6 self-start"
        >
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-blue-600" />
            <h2 className="text-sm font-bold text-[#1d1d1f]">Schedule Live Workshop</h2>
          </div>
          <input
            required
            value={evTitle}
            onChange={(e) => setEvTitle(e.target.value)}
            placeholder="Workshop Title (e.g., Sunday Fathers Circle)"
            className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2.5 text-xs"
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              value={evDate}
              onChange={(e) => setEvDate(e.target.value)}
              placeholder="Date (e.g., Sat, 10 Jan)"
              className="rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3 py-2.5 text-xs"
            />
            <input
              value={evTime}
              onChange={(e) => setEvTime(e.target.value)}
              placeholder="Time (e.g., 8:00 PM IST)"
              className="rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3 py-2.5 text-xs"
            />
          </div>
          <input
            value={evHost}
            onChange={(e) => setEvHost(e.target.value)}
            placeholder="Host Name"
            className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2.5 text-xs"
          />
          <input
            value={evUrl}
            onChange={(e) => setEvUrl(e.target.value)}
            placeholder="Zoom / Google Meet URL"
            className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2.5 text-xs"
          />
          <textarea
            rows={2}
            value={evDesc}
            onChange={(e) => setEvDesc(e.target.value)}
            placeholder="Workshop agenda..."
            className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2.5 text-xs"
          />
          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-blue-600 py-2.5 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" /> Publish Workshop
          </button>
        </form>

        <section className="rounded-2xl border border-[#e5e5ea] bg-white p-6">
          <h2 className="text-sm font-bold text-[#1d1d1f]">Scheduled Workshops ({events.length})</h2>
          <div className="mt-4 space-y-3">
            {events.map((ev) => (
              <div
                key={ev.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#e5e5ea] p-4 text-xs"
              >
                <div>
                  <p className="font-semibold text-[#1d1d1f] flex items-center gap-1.5">
                    <Video className="h-3.5 w-3.5 text-blue-600" />
                    {ev.title}
                  </p>
                  <p className="mt-0.5 text-[#6e6e73]">
                    {ev.dateLabel} · {ev.timeLabel} · Host: {ev.hostName} · {ev.rsvpCount} RSVPs
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    deleteEvent(ev.id);
                    onNotify(`Removed "${ev.title}".`);
                  }}
                  className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  }

  // mode === 'tracking'
  const handleSaveTracking = (e: FormEvent) => {
    e.preventDefault();
    localStorage.setItem('sda_meta_pixel', metaPixel);
    localStorage.setItem('sda_gtm_id', gtmId);
    localStorage.setItem('sda_zapier_hook', zapierHook);
    localStorage.setItem('sda_pabbly_hook', pabblyHook);
    onNotify('Tracking Pixels & Automation Webhooks saved.');
  };

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <form
        onSubmit={handleSaveTracking}
        className="space-y-4 rounded-2xl border border-[#e5e5ea] bg-white p-6"
      >
        <div className="flex items-center gap-2">
          <Webhook className="h-4 w-4 text-blue-600" />
          <h2 className="text-sm font-bold text-[#1d1d1f]">
            Tracking Pixels &amp; Automation Webhooks
          </h2>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#1d1d1f]">
            Meta Conversions API / Pixel ID
          </label>
          <input
            value={metaPixel}
            onChange={(e) => setMetaPixel(e.target.value)}
            placeholder="e.g., 123456789012345"
            className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2.5 text-xs"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#1d1d1f]">
            Google Tag Manager (GTM ID)
          </label>
          <input
            value={gtmId}
            onChange={(e) => setGtmId(e.target.value)}
            placeholder="GTM-XXXXXXX"
            className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2.5 text-xs"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#1d1d1f]">
            Zapier Webhook URL
          </label>
          <input
            value={zapierHook}
            onChange={(e) => setZapierHook(e.target.value)}
            placeholder="https://hooks.zapier.com/hooks/catch/..."
            className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2.5 text-xs"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-[#1d1d1f]">
            Pabbly Connect Webhook URL
          </label>
          <input
            value={pabblyHook}
            onChange={(e) => setPabblyHook(e.target.value)}
            placeholder="https://connect.pabbly.com/workflow/sendwebhookdata/..."
            className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2.5 text-xs"
          />
        </div>
        <button
          type="submit"
          className="rounded-full bg-[#1d1d1f] px-5 py-2.5 text-xs font-semibold text-white hover:bg-zinc-800"
        >
          Save Pixels &amp; Webhooks
        </button>
      </form>

      <section className="rounded-2xl border border-[#e5e5ea] bg-white p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Award className="h-4 w-4 text-emerald-600" />
          <h2 className="text-sm font-bold text-[#1d1d1f]">
            Issued Certificates ({certificates.length})
          </h2>
        </div>
        {certificates.length === 0 ? (
          <p className="text-xs text-[#6e6e73]">
            Certificates are automatically issued when a student completes 100% of a course.
          </p>
        ) : (
          <div className="space-y-2.5">
            {certificates.map((cert) => (
              <div
                key={cert.id}
                className="rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] p-3.5 text-xs"
              >
                <p className="font-semibold text-[#1d1d1f]">{cert.courseTitle}</p>
                <p className="text-[#6e6e73]">
                  {cert.recipientName} · Code: <span className="font-mono">{cert.certificateCode}</span>
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
