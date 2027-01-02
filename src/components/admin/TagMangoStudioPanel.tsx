import { useState, type FormEvent } from 'react';
import {
  Award,
  BarChart3,
  Calendar,
  Clock,
  Copy,
  Download,
  Edit3,
  GitBranch,
  KeyRound,
  PauseCircle,
  PlayCircle,
  Plus,
  RefreshCw,
  Tag,
  Trash2,
  TrendingUp,
  Users,
  Video,
  Webhook,
  XCircle,
} from 'lucide-react';
import { useSda } from '../../context/SdaContext';
import {
  computeCourseCompletionReport,
  computeReconciledAnalytics,
  toCsvString,
} from '../../lib/analyticsAndCertRules';
import { resolveProviderReportState } from '../../lib/eventRules';
import type { Coupon, LiveEvent } from '../../types/sda';

interface TagMangoStudioPanelProps {
  mode: 'analytics' | 'coupons' | 'events' | 'tracking';
  onNotify: (msg: string) => void;
}

function generateSecretCouponKey(length = 12): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const arr = new Uint32Array(length);
  crypto.getRandomValues(arr);
  return Array.from(arr, (n) => chars[n % chars.length]).join('');
}

export function TagMangoStudioPanel({ mode, onNotify }: TagMangoStudioPanelProps) {
  const {
    offers,
    orders,
    contacts,
    courses,
    enrollments,
    coupons,
    saveCoupon,
    toggleCouponActive,
    deleteCoupon,
    events,
    saveEvent,
    cancelEvent,
    deleteEvent,
    certificates,
    revokeCertificate,
    restoreCertificate,
    integrations,
    saveIntegration,
    user,
  } = useSda();

  const [analyticsStart, setAnalyticsStart] = useState('');
  const [analyticsEnd, setAnalyticsEnd] = useState('');

  // Coupon form state
  const [editingCouponId, setEditingCouponId] = useState<string | null>(null);
  const [couponCode, setCouponCode] = useState('');
  const [discountType, setDiscountType] = useState<'percent' | 'flat_inr'>('percent');
  const [discountValue, setDiscountValue] = useState('20');
  const [couponOfferId, setCouponOfferId] = useState('');
  const [couponMaxUses, setCouponMaxUses] = useState('');
  const [couponExpiresAt, setCouponExpiresAt] = useState('');
  const [couponIsSecret, setCouponIsSecret] = useState(false);
  const [couponIsActive, setCouponIsActive] = useState(true);

  // Event form state
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [evTitle, setEvTitle] = useState('');
  const [evHost, setEvHost] = useState(user.fullName);
  const [evDate, setEvDate] = useState('Saturday, 10 Jan');
  const [evTime, setEvTime] = useState('8:00 PM IST');
  const [evDuration, setEvDuration] = useState('60');
  const [evPlatform, setEvPlatform] = useState<'manual' | 'zoom' | 'demio'>('manual');
  const [evExternalId, setEvExternalId] = useState('');
  const [evUrl, setEvUrl] = useState('https://zoom.us/j/');
  const [evDesc, setEvDesc] = useState('');
  const [evAttended, setEvAttended] = useState('0');
  const [evReplayViews, setEvReplayViews] = useState('0');

  // Zoom & Demio Integration state
  const zoomInt = integrations.find((i) => i.id === 'zoom');
  const demioInt = integrations.find((i) => i.id === 'demio');
  const [zoomAccountId, setZoomAccountId] = useState(String(zoomInt?.config?.account_id ?? ''));
  const [zoomClientId, setZoomClientId] = useState(String(zoomInt?.config?.client_id ?? ''));
  const [zoomClientSecret, setZoomClientSecret] = useState(
    String(zoomInt?.config?.client_secret ?? '')
  );
  const [demioApiKey, setDemioApiKey] = useState(String(demioInt?.config?.api_key ?? ''));
  const [demioApiSecret, setDemioApiSecret] = useState(String(demioInt?.config?.api_secret ?? ''));
  const [showProviderSetup, setShowProviderSetup] = useState(false);

  // Tracking Pixels
  const [metaPixel, setMetaPixel] = useState(() => localStorage.getItem('sda_meta_pixel') ?? '');
  const [gtmId, setGtmId] = useState(() => localStorage.getItem('sda_gtm_id') ?? '');
  const [zapierHook, setZapierHook] = useState(() => localStorage.getItem('sda_zapier_hook') ?? '');
  const [pabblyHook, setPabblyHook] = useState(() => localStorage.getItem('sda_pabbly_hook') ?? '');

  if (mode === 'analytics') {
    const reconciled = computeReconciledAnalytics({
      orders,
      contacts,
      startDate: analyticsStart || undefined,
      endDate: analyticsEnd || undefined,
    });
    const paidOrders = orders.filter((o) => o.status === 'paid');
    const courseRows = computeCourseCompletionReport({ courses, enrollments, certificates });

    const downloadCsv = (filename: string, csv: string) => {
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    };

    const handleExportReconciled = () => {
      const csv = toCsvString(
        [
          'Start Date',
          'End Date',
          'Gross Revenue (INR)',
          'Refunded (INR)',
          'Net Revenue (INR)',
          'Paid Orders',
          'Refunded Orders',
          'Contacts',
          'Customers',
          'Lead->Customer %',
        ],
        [
          [
            analyticsStart || 'All',
            analyticsEnd || 'All',
            reconciled.grossRevenueInr,
            reconciled.refundedRevenueInr,
            reconciled.netRevenueInr,
            reconciled.paidOrderCount,
            reconciled.refundedOrderCount,
            reconciled.totalContacts,
            reconciled.customerCount,
            reconciled.leadToCustomerPct,
          ],
        ]
      );
      downloadCsv('sda-reconciled-analytics.csv', csv);
      onNotify('Exported reconciled analytics CSV.');
    };

    const handleExportCourses = () => {
      const csv = toCsvString(
        ['Course ID', 'Course Title', 'Enrolled Learners', 'Completed (Certified)', 'Completion %'],
        courseRows.map((r) => [
          r.courseId,
          r.courseTitle,
          r.enrolledLearners,
          r.completedLearners,
          r.completionRatePct,
        ])
      );
      downloadCsv('sda-course-completion-report.csv', csv);
      onNotify('Exported course completion CSV.');
    };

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
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e5e5ea] bg-white p-4">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-semibold text-[#1d1d1f]">Date Range:</span>
            <input
              type="date"
              value={analyticsStart}
              onChange={(e) => setAnalyticsStart(e.target.value)}
              className="rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3 py-1.5 text-xs"
            />
            <span className="text-[#6e6e73]">to</span>
            <input
              type="date"
              value={analyticsEnd}
              onChange={(e) => setAnalyticsEnd(e.target.value)}
              className="rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3 py-1.5 text-xs"
            />
            {(analyticsStart || analyticsEnd) && (
              <button
                type="button"
                onClick={() => {
                  setAnalyticsStart('');
                  setAnalyticsEnd('');
                }}
                className="text-[11px] font-semibold text-blue-600 hover:underline"
              >
                Reset
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={handleExportReconciled}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1d1d1f] px-4 py-1.5 text-xs font-semibold text-white hover:bg-zinc-800"
          >
            <Download className="h-3.5 w-3.5" />
            Export Reconciled CSV
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-4">
          <div className="rounded-2xl border border-[#e5e5ea] bg-white p-5">
            <div className="flex items-center justify-between text-xs text-[#6e6e73]">
              <span>Net Revenue</span>
              <TrendingUp className="h-4 w-4 text-emerald-600" />
            </div>
            <p className="mt-1.5 text-2xl font-bold text-[#1d1d1f]">
              ₹{reconciled.netRevenueInr.toLocaleString('en-IN')}
            </p>
            <p className="mt-1 text-[11px] text-[#6e6e73]">
              Gross ₹{reconciled.grossRevenueInr.toLocaleString('en-IN')} · Refunded ₹
              {reconciled.refundedRevenueInr.toLocaleString('en-IN')}
            </p>
          </div>
          <div className="rounded-2xl border border-[#e5e5ea] bg-white p-5">
            <div className="flex items-center justify-between text-xs text-[#6e6e73]">
              <span>Lead → Customer</span>
              <BarChart3 className="h-4 w-4 text-blue-600" />
            </div>
            <p className="mt-1.5 text-2xl font-bold text-[#1d1d1f]">
              {reconciled.leadToCustomerPct}%
            </p>
            <p className="mt-1 text-[11px] text-[#6e6e73]">
              {reconciled.customerCount} customers / {reconciled.totalContacts} contacts
            </p>
          </div>
          <div className="rounded-2xl border border-[#e5e5ea] bg-white p-5">
            <p className="text-xs text-[#6e6e73]">Paid Orders</p>
            <p className="mt-1.5 text-2xl font-bold text-[#1d1d1f]">{reconciled.paidOrderCount}</p>
            <p className="mt-1 text-[11px] text-[#6e6e73]">
              {reconciled.refundedOrderCount} refunded
            </p>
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

        <section className="rounded-2xl border border-[#e5e5ea] bg-white p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#1d1d1f]">Course Completion Report</h2>
              <p className="text-xs text-[#6e6e73]">
                Active enrollments vs. active issued certificates per course.
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportCourses}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-1.5 text-xs font-semibold text-[#1d1d1f] hover:bg-[#e5e5ea]"
            >
              <Download className="h-3.5 w-3.5" /> Export Course CSV
            </button>
          </div>
          <div className="space-y-2">
            {courseRows.map((row) => (
              <div
                key={row.courseId}
                className="flex items-center justify-between rounded-xl border border-[#e5e5ea] bg-[#f5f5f7]/60 px-4 py-2.5 text-xs"
              >
                <span className="font-semibold text-[#1d1d1f]">{row.courseTitle}</span>
                <span className="text-[#6e6e73]">
                  {row.enrolledLearners} enrolled · {row.completedLearners} certified (
                  {row.completionRatePct}%)
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    );
  }

  if (mode === 'coupons') {
    const resetCouponForm = () => {
      setEditingCouponId(null);
      setCouponCode('');
      setDiscountType('percent');
      setDiscountValue('20');
      setCouponOfferId('');
      setCouponMaxUses('');
      setCouponExpiresAt('');
      setCouponIsSecret(false);
      setCouponIsActive(true);
    };

    const loadCouponForEdit = (c: Coupon) => {
      setEditingCouponId(c.id);
      setCouponCode(c.code);
      setDiscountType(c.discountType);
      setDiscountValue(String(c.discountValue));
      setCouponOfferId(c.offerId ?? '');
      setCouponMaxUses(c.maxUses ? String(c.maxUses) : '');
      setCouponExpiresAt(c.expiresAt ? c.expiresAt.slice(0, 16) : '');
      setCouponIsSecret(Boolean(c.isSecretKey));
      setCouponIsActive(c.isActive);
    };

    const handleSaveCoupon = async (e: FormEvent) => {
      e.preventDefault();
      if (!couponCode.trim()) return;
      await saveCoupon({
        id: editingCouponId ?? undefined,
        code: couponCode.trim().toUpperCase(),
        discountType,
        discountValue: Math.max(1, Number(discountValue) || 10),
        offerId: couponOfferId || undefined,
        maxUses: couponMaxUses ? Math.max(1, Number(couponMaxUses)) : undefined,
        expiresAt: couponExpiresAt ? new Date(couponExpiresAt).toISOString() : undefined,
        isActive: couponIsActive,
        isSecretKey: couponIsSecret,
      });
      onNotify(editingCouponId ? 'Coupon updated.' : 'Coupon created and synced.');
      resetCouponForm();
    };

    return (
      <div className="grid gap-6 lg:grid-cols-[1fr_1.45fr]">
        <form
          onSubmit={handleSaveCoupon}
          className="space-y-4 rounded-2xl border border-[#e5e5ea] bg-white p-6 self-start"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Tag className="h-4 w-4 text-blue-600" />
              <h2 className="text-sm font-bold text-[#1d1d1f]">
                {editingCouponId ? 'Edit Coupon' : 'Create Coupon / Secret Key'}
              </h2>
            </div>
            {editingCouponId && (
              <button
                type="button"
                onClick={resetCouponForm}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                Cancel Edit
              </button>
            )}
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-semibold text-[#1d1d1f]">
                Coupon Code or 12-Char Secret Key
              </label>
              <button
                type="button"
                onClick={() => {
                  setCouponCode(generateSecretCouponKey(12));
                  setCouponIsSecret(true);
                }}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-slate-800"
              >
                <KeyRound className="h-3 w-3" /> Generate Secret Key
              </button>
            </div>
            <input
              required
              value={couponCode}
              onChange={(e) => {
                setCouponCode(e.target.value.toUpperCase());
                setCouponIsSecret(false);
              }}
              placeholder="e.g. SUPERDAD20 or click Generate Secret Key"
              className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2.5 text-xs font-mono uppercase"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#6e6e73]">
                Discount Type
              </label>
              <select
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value as 'percent' | 'flat_inr')}
                className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3 py-2.5 text-xs"
              >
                <option value="percent">Percentage (%)</option>
                <option value="flat_inr">Flat Amount (₹)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#6e6e73]">Value</label>
              <input
                type="number"
                min={1}
                required
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3 py-2.5 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-semibold text-[#6e6e73]">
              Offer Scope
            </label>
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
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#6e6e73]">
                Valid Until (Optional)
              </label>
              <input
                type="datetime-local"
                value={couponExpiresAt}
                onChange={(e) => setCouponExpiresAt(e.target.value)}
                className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold text-[#6e6e73]">
                Max Uses (Optional)
              </label>
              <input
                type="number"
                min={1}
                value={couponMaxUses}
                onChange={(e) => setCouponMaxUses(e.target.value)}
                placeholder="Unlimited"
                className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3 py-2 text-xs"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full rounded-full bg-blue-600 py-2.5 text-xs font-semibold text-white hover:bg-blue-700"
          >
            {editingCouponId ? 'Update Coupon' : 'Save Coupon'}
          </button>
        </form>

        <section className="rounded-2xl border border-[#e5e5ea] bg-white p-6">
          <h2 className="text-sm font-bold text-[#1d1d1f]">
            Coupons &amp; Secret Keys ({coupons.length})
          </h2>
          <div className="mt-4 space-y-2.5">
            {coupons.length === 0 ? (
              <p className="text-xs text-[#6e6e73]">No coupons created yet.</p>
            ) : (
              coupons.map((c) => {
                const linkedOffer = offers.find((o) => o.id === c.offerId);
                const expired = Boolean(c.expiresAt && new Date(c.expiresAt) <= new Date());
                return (
                  <div
                    key={c.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e5e5ea] p-3.5 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="font-mono font-bold text-[#1d1d1f]">{c.code}</p>
                        {c.isSecretKey && (
                          <span className="rounded-full bg-purple-50 px-2 py-0.5 text-[10px] font-semibold text-purple-700">
                            Secret Key
                          </span>
                        )}
                        {!c.isActive ? (
                          <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                            Revoked / Paused
                          </span>
                        ) : expired ? (
                          <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-700">
                            Expired
                          </span>
                        ) : (
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                            Active
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[#6e6e73]">
                        {c.discountType === 'percent'
                          ? `${c.discountValue}% off`
                          : `₹${c.discountValue} off`}{' '}
                        · {linkedOffer ? linkedOffer.name : 'All Offers'} · Used: {c.usedCount}
                        {c.maxUses ? `/${c.maxUses}` : ''}
                        {c.expiresAt
                          ? ` · Expires ${new Date(c.expiresAt).toLocaleDateString()}`
                          : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(c.code);
                          onNotify(`Copied ${c.code}`);
                        }}
                        title="Copy code"
                        className="rounded-lg border border-[#e5e5ea] p-1.5 text-slate-600 hover:bg-[#f5f5f7]"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => loadCouponForEdit(c)}
                        title="Edit coupon"
                        className="rounded-lg border border-[#e5e5ea] p-1.5 text-slate-600 hover:bg-[#f5f5f7]"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await toggleCouponActive(c.id, !c.isActive);
                          onNotify(c.isActive ? `Paused ${c.code}` : `Reactivated ${c.code}`);
                        }}
                        title={c.isActive ? 'Temporarily revoke' : 'Reactivate'}
                        className={`rounded-lg border p-1.5 ${
                          c.isActive
                            ? 'border-amber-200 text-amber-700 hover:bg-amber-50'
                            : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                        }`}
                      >
                        {c.isActive ? (
                          <PauseCircle className="h-3.5 w-3.5" />
                        ) : (
                          <PlayCircle className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          if (!window.confirm(`Delete coupon ${c.code}?`)) return;
                          await deleteCoupon(c.id);
                          onNotify(`Deleted ${c.code}`);
                        }}
                        title="Delete coupon"
                        className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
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
    const resetEventForm = () => {
      setEditingEventId(null);
      setEvTitle('');
      setEvHost(user.fullName);
      setEvDate('Saturday, 10 Jan');
      setEvTime('8:00 PM IST');
      setEvDuration('60');
      setEvPlatform('manual');
      setEvExternalId('');
      setEvUrl('https://zoom.us/j/');
      setEvDesc('');
      setEvAttended('0');
      setEvReplayViews('0');
    };

    const loadEventForEdit = (ev: LiveEvent) => {
      setEditingEventId(ev.id);
      setEvTitle(ev.title);
      setEvHost(ev.hostName);
      setEvDate(ev.dateLabel);
      setEvTime(ev.timeLabel);
      setEvDuration(String(ev.durationMinutes ?? 60));
      setEvPlatform(ev.platform ?? 'manual');
      setEvExternalId(ev.externalEventId ?? '');
      setEvUrl(ev.meetingUrl);
      setEvDesc(ev.description);
      setEvAttended(String(ev.attendedCount ?? 0));
      setEvReplayViews(String(ev.replayViews ?? 0));
    };

    const handleSaveEvent = async (e: FormEvent) => {
      e.preventDefault();
      if (!evTitle.trim()) return;
      await saveEvent({
        id: editingEventId ?? undefined,
        title: evTitle.trim(),
        hostName: evHost.trim() || user.fullName,
        dateLabel: evDate.trim(),
        timeLabel: evTime.trim(),
        durationMinutes: Math.max(15, Number(evDuration) || 60),
        platform: evPlatform,
        externalEventId: evExternalId.trim() || undefined,
        meetingUrl: evUrl.trim(),
        description: evDesc.trim(),
        attendedCount: Math.max(0, Number(evAttended) || 0),
        replayViews: Math.max(0, Number(evReplayViews) || 0),
      });
      onNotify(editingEventId ? 'Workshop updated.' : 'Live workshop published to /events.');
      resetEventForm();
    };

    const totalRsvps = events.reduce((acc, e) => acc + (e.rsvpCount ?? 0), 0);
    const totalAttended = events.reduce((acc, e) => acc + (e.attendedCount ?? 0), 0);
    const totalReplays = events.reduce((acc, e) => acc + (e.replayViews ?? 0), 0);
    const attendanceRate =
      totalRsvps > 0 ? Math.round((totalAttended / totalRsvps) * 100) : 0;

    return (
      <div className="space-y-6">
        {/* Event Attendance & Zoom/Demio Reporting Dashboard */}
        <div className="grid gap-4 sm:grid-cols-4">
          <div className="rounded-2xl border border-[#e5e5ea] bg-white p-5">
            <p className="text-xs text-[#6e6e73]">Total Workshops</p>
            <p className="mt-1 text-2xl font-bold text-[#1d1d1f]">{events.length}</p>
          </div>
          <div className="rounded-2xl border border-[#e5e5ea] bg-white p-5">
            <div className="flex items-center justify-between text-xs text-[#6e6e73]">
              <span>Registered / RSVPs</span>
              <Users className="h-4 w-4 text-blue-600" />
            </div>
            <p className="mt-1 text-2xl font-bold text-[#1d1d1f]">{totalRsvps}</p>
          </div>
          <div className="rounded-2xl border border-[#e5e5ea] bg-white p-5">
            <p className="text-xs text-[#6e6e73]">Live Attended ({attendanceRate}%)</p>
            <p className="mt-1 text-2xl font-bold text-emerald-700">{totalAttended}</p>
          </div>
          <div className="rounded-2xl border border-[#e5e5ea] bg-white p-5">
            <p className="text-xs text-[#6e6e73]">Replay Views</p>
            <p className="mt-1 text-2xl font-bold text-[#1d1d1f]">{totalReplays}</p>
          </div>
        </div>

        {/* Zoom & Demio Connector Bar */}
        <div className="rounded-2xl border border-[#e5e5ea] bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-[#1d1d1f]">
                Zoom &amp; Demio Webinar Connections
              </h3>
              <p className="text-xs text-[#6e6e73]">
                Zoom: {zoomInt?.isEnabled ? 'Connected' : 'Not connected'} · Demio:{' '}
                {demioInt?.isEnabled ? 'Connected' : 'Not connected'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowProviderSetup((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#e5e5ea] px-4 py-2 text-xs font-semibold text-[#1d1d1f] hover:bg-[#f5f5f7]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {showProviderSetup ? 'Hide API Settings' : 'Connect Zoom / Demio'}
            </button>
          </div>

          {showProviderSetup && (
            <div className="mt-4 grid gap-4 border-t border-[#e5e5ea] pt-4 md:grid-cols-2">
              <div className="space-y-2.5 rounded-xl bg-[#f5f5f7] p-4">
                <p className="text-xs font-bold text-[#1d1d1f]">Zoom Server-to-Server OAuth</p>
                <input
                  value={zoomAccountId}
                  onChange={(e) => setZoomAccountId(e.target.value)}
                  placeholder="Zoom Account ID"
                  className="w-full rounded-lg border border-[#e5e5ea] bg-white px-3 py-2 text-xs"
                />
                <input
                  value={zoomClientId}
                  onChange={(e) => setZoomClientId(e.target.value)}
                  placeholder="Zoom Client ID"
                  className="w-full rounded-lg border border-[#e5e5ea] bg-white px-3 py-2 text-xs"
                />
                <input
                  type="password"
                  value={zoomClientSecret}
                  onChange={(e) => setZoomClientSecret(e.target.value)}
                  placeholder="Zoom Client Secret"
                  className="w-full rounded-lg border border-[#e5e5ea] bg-white px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={async () => {
                    await saveIntegration('zoom', Boolean(zoomAccountId && zoomClientId), {
                      account_id: zoomAccountId.trim(),
                      client_id: zoomClientId.trim(),
                      client_secret: zoomClientSecret.trim(),
                    });
                    onNotify('Zoom integration saved.');
                  }}
                  className="rounded-full bg-blue-600 px-4 py-1.5 text-xs font-semibold text-white"
                >
                  Save Zoom
                </button>
              </div>

              <div className="space-y-2.5 rounded-xl bg-[#f5f5f7] p-4">
                <p className="text-xs font-bold text-[#1d1d1f]">Demio API Connection</p>
                <input
                  value={demioApiKey}
                  onChange={(e) => setDemioApiKey(e.target.value)}
                  placeholder="Demio API Key"
                  className="w-full rounded-lg border border-[#e5e5ea] bg-white px-3 py-2 text-xs"
                />
                <input
                  type="password"
                  value={demioApiSecret}
                  onChange={(e) => setDemioApiSecret(e.target.value)}
                  placeholder="Demio API Secret"
                  className="w-full rounded-lg border border-[#e5e5ea] bg-white px-3 py-2 text-xs"
                />
                <button
                  type="button"
                  onClick={async () => {
                    await saveIntegration('demio', Boolean(demioApiKey), {
                      api_key: demioApiKey.trim(),
                      api_secret: demioApiSecret.trim(),
                    });
                    onNotify('Demio integration saved.');
                  }}
                  className="rounded-full bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white"
                >
                  Save Demio
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
          <form
            onSubmit={handleSaveEvent}
            className="space-y-3.5 rounded-2xl border border-[#e5e5ea] bg-white p-6 self-start"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-blue-600" />
                <h2 className="text-sm font-bold text-[#1d1d1f]">
                  {editingEventId ? 'Edit Live Workshop' : 'Schedule Live Workshop'}
                </h2>
              </div>
              {editingEventId && (
                <button
                  type="button"
                  onClick={resetEventForm}
                  className="text-xs font-semibold text-slate-500"
                >
                  Cancel
                </button>
              )}
            </div>

            <input
              required
              value={evTitle}
              onChange={(e) => setEvTitle(e.target.value)}
              placeholder="Workshop Title (e.g., Sunday Fathers Circle)"
              className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2.5 text-xs"
            />
            <div className="grid grid-cols-3 gap-2.5">
              <input
                value={evDate}
                onChange={(e) => setEvDate(e.target.value)}
                placeholder="Date"
                className="rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3 py-2 text-xs"
              />
              <input
                value={evTime}
                onChange={(e) => setEvTime(e.target.value)}
                placeholder="Time"
                className="rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3 py-2 text-xs"
              />
              <input
                type="number"
                min={15}
                value={evDuration}
                onChange={(e) => setEvDuration(e.target.value)}
                placeholder="Mins"
                title="Duration in minutes"
                className="rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3 py-2 text-xs"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={evPlatform}
                onChange={(e) => setEvPlatform(e.target.value as 'manual' | 'zoom' | 'demio')}
                className="rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3 py-2 text-xs"
              >
                <option value="manual">Manual / Custom Link</option>
                <option value="zoom">Zoom Meeting / Webinar</option>
                <option value="demio">Demio Webinar</option>
              </select>
              <input
                value={evExternalId}
                onChange={(e) => setEvExternalId(e.target.value)}
                placeholder={
                  evPlatform === 'zoom'
                    ? 'Zoom Meeting ID'
                    : evPlatform === 'demio'
                      ? 'Demio Event ID'
                      : 'Host Name'
                }
                className="rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3 py-2 text-xs"
              />
            </div>

            <input
              value={evHost}
              onChange={(e) => setEvHost(e.target.value)}
              placeholder="Host Name"
              className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2 text-xs"
            />
            <input
              value={evUrl}
              onChange={(e) => setEvUrl(e.target.value)}
              placeholder="Join URL (Zoom / Demio / Google Meet)"
              className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2 text-xs"
            />
            <textarea
              rows={2}
              value={evDesc}
              onChange={(e) => setEvDesc(e.target.value)}
              placeholder="Workshop agenda..."
              className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2 text-xs"
            />

            {editingEventId && (
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-[10px] font-semibold text-[#6e6e73]">
                    Attended Count
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={evAttended}
                    onChange={(e) => setEvAttended(e.target.value)}
                    className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[10px] font-semibold text-[#6e6e73]">
                    Replay Views
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={evReplayViews}
                    onChange={(e) => setEvReplayViews(e.target.value)}
                    className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3 py-2 text-xs"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-full bg-blue-600 py-2.5 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" />
              {editingEventId ? 'Save Workshop Changes' : 'Publish Workshop'}
            </button>
          </form>

          <section className="rounded-2xl border border-[#e5e5ea] bg-white p-6">
            <h2 className="text-sm font-bold text-[#1d1d1f]">
              Workshops &amp; Attendance Reports ({events.length})
            </h2>
            <div className="mt-4 space-y-3">
              {events.map((ev) => {
                const plat = ev.platform ?? 'manual';
                const providerConnected =
                  plat === 'zoom'
                    ? Boolean(zoomInt?.isEnabled)
                    : plat === 'demio'
                      ? Boolean(demioInt?.isEnabled)
                      : true;
                const repState = resolveProviderReportState({
                  platform: plat,
                  providerConnected,
                });
                return (
                  <div
                    key={ev.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e5e5ea] p-4 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Video className="h-3.5 w-3.5 text-blue-600" />
                        <p className="font-semibold text-[#1d1d1f]">{ev.title}</p>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                          {plat}
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
                          <Clock className="h-2.5 w-2.5" /> {ev.durationMinutes ?? 60} min
                        </span>
                        {ev.status === 'canceled' ? (
                          <span className="rounded-full bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-700">
                            Canceled · Rev {ev.revision ?? 1}
                          </span>
                        ) : ev.status === 'rescheduled' ? (
                          <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                            Rescheduled · Rev {ev.revision ?? 1}
                          </span>
                        ) : (
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                            Scheduled · Rev {ev.revision ?? 1}
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[#6e6e73]">
                        {ev.dateLabel} · {ev.timeLabel} · Host: {ev.hostName}
                      </p>
                      <p className="mt-1 text-[11px] font-medium text-slate-700">
                        RSVPs: {ev.rsvpCount} ·{' '}
                        {repState.state === 'unavailable' ? (
                          <span className="text-amber-700">{repState.message}</span>
                        ) : (
                          <>
                            Attended: {ev.attendedCount ?? 0} · Replays: {ev.replayViews ?? 0}
                          </>
                        )}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => loadEventForEdit(ev)}
                        title="Edit / reschedule workshop"
                        className="rounded-lg border border-[#e5e5ea] p-1.5 text-slate-600 hover:bg-[#f5f5f7]"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      {ev.status !== 'canceled' && (
                        <button
                          type="button"
                          onClick={async () => {
                            await cancelEvent(ev.id);
                            onNotify(`Canceled "${ev.title}" and canceled queued reminders.`);
                          }}
                          title="Cancel workshop & reminders"
                          className="rounded-lg border border-amber-200 p-1.5 text-amber-700 hover:bg-amber-50"
                        >
                          <XCircle className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteEvent(ev.id);
                          onNotify(`Removed "${ev.title}".`);
                        }}
                        title="Delete workshop"
                        className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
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
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] p-3.5 text-xs"
              >
                <div>
                  <p className="font-semibold text-[#1d1d1f]">
                    {cert.courseTitle}{' '}
                    <span
                      className={`ml-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                        cert.status === 'revoked'
                          ? 'bg-rose-100 text-rose-700'
                          : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {cert.status ?? 'active'}
                    </span>
                  </p>
                  <p className="text-[#6e6e73]">
                    {cert.recipientName} · Code:{' '}
                    <span className="font-mono">{cert.certificateCode}</span>
                  </p>
                </div>
                {cert.status === 'revoked' ? (
                  <button
                    type="button"
                    onClick={() => restoreCertificate(cert.id)}
                    className="rounded-full border border-emerald-200 bg-white px-3 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-50"
                  >
                    Restore
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => revokeCertificate(cert.id, 'Revoked by admin')}
                    className="rounded-full border border-rose-200 bg-white px-3 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    Revoke
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
