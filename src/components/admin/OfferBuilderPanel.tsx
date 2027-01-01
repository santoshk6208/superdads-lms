import {
  CheckCircle2,
  Copy,
  Edit3,
  ExternalLink,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useSda } from '../../context/SdaContext';
import type { Offer, OfferPaymentPlan, PaymentPlanType } from '../../types/sda';

export function OfferBuilderPanel({ onNotify }: { onNotify: (msg: string) => void }) {
  const {
    courses,
    offers,
    checkoutPages,
    saveOfferAndCheckout,
    deleteOffer,
    uploadPublicAsset,
  } = useSda();

  const [editingOfferId, setEditingOfferId] = useState<string | null>(null);
  const [showEditor, setShowEditor] = useState(false);

  // Offer + Checkout Page Form State
  const [offerName, setOfferName] = useState('');
  const [slug, setSlug] = useState('');
  const [headline, setHeadline] = useState('');
  const [subheadline, setSubheadline] = useState('');
  const [bannerUrl, setBannerUrl] = useState('/images/course-arch.jpg');
  const [description, setDescription] = useState('');
  const [highlights, setHighlights] = useState<string[]>([
    'Instant lifetime access to unlocked modules',
    'Protected in-app video, audio & flipbook manuals',
  ]);
  const [ctaText, setCtaText] = useState('Continue to Enrollment');
  const [allowCoupons, setAllowCoupons] = useState(true);
  const [showTimer, setShowTimer] = useState(false);
  const [redirectUrl, setRedirectUrl] = useState('');
  const [selectedCourseIds, setSelectedCourseIds] = useState<string[]>([]);
  const [plans, setPlans] = useState<
    Array<{
      label: string;
      planType: PaymentPlanType;
      amountInr: number;
      installmentCount: number;
      razorpayPlanId?: string;
    }>
  >([
    { label: 'One-Time Full Access', planType: 'one_time', amountInr: 4999, installmentCount: 1 },
  ]);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const openNewEditor = () => {
    setEditingOfferId(null);
    setOfferName('');
    setSlug('');
    setHeadline('');
    setSubheadline('');
    setBannerUrl('/images/course-arch.jpg');
    setDescription('');
    setHighlights([
      'Instant access to all unlocked courses',
      'Protected in-app video, audio & flipbook resources',
    ]);
    setCtaText('Continue to Enrollment');
    setAllowCoupons(true);
    setShowTimer(false);
    setRedirectUrl('');
    setSelectedCourseIds(courses[0] ? [courses[0].id] : []);
    setPlans([
      { label: 'One-Time Full Access', planType: 'one_time', amountInr: 4999, installmentCount: 1 },
    ]);
    setShowEditor(true);
  };

  const openEditEditor = (offer: Offer) => {
    const cp = checkoutPages.find((p) => p.offerId === offer.id);
    setEditingOfferId(offer.id);
    setOfferName(offer.name);
    setSlug(cp?.slug ?? offer.slug);
    setHeadline(cp?.headline ?? offer.name);
    setSubheadline(cp?.subheadline ?? '');
    setBannerUrl(cp?.bannerUrl ?? '/images/course-arch.jpg');
    setDescription(cp?.description ?? offer.description);
    setHighlights(cp?.highlights && cp.highlights.length > 0 ? cp.highlights : ['Instant access']);
    setCtaText(cp?.ctaText ?? 'Continue to Enrollment');
    setAllowCoupons(cp?.allowCoupons ?? true);
    setShowTimer(cp?.showTimer ?? false);
    setRedirectUrl(cp?.postPaymentRedirectUrl ?? '');
    setSelectedCourseIds(offer.courseIds);
    setPlans(
      offer.paymentPlans.map((p) => ({
        label: p.label,
        planType: p.planType,
        amountInr: p.amountInr,
        installmentCount: p.installmentCount,
        razorpayPlanId: p.razorpayPlanId,
      }))
    );
    setShowEditor(true);
  };

  const handleBannerUpload = async (file?: File) => {
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadPublicAsset(file, 'offer-banners');
      setBannerUrl(url);
      onNotify('Offer banner image uploaded.');
    } catch (err) {
      onNotify(`Image upload error: ${(err as Error).message}`);
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!offerName.trim()) return;
    setSaving(true);
    try {
      const cleanSlug = (slug || offerName).toLowerCase().replace(/[^a-z0-9-]+/g, '-');
      const offerId = editingOfferId ?? `offer-${Date.now()}`;
      const isFree = plans.every((p) => p.planType === 'free' || p.amountInr === 0);

      const formattedPlans: OfferPaymentPlan[] = plans.map((p, idx) => ({
        id: `plan-${Date.now()}-${idx}`,
        offerId,
        label: p.label.trim() || 'Access Plan',
        planType: p.planType,
        amountInr: p.planType === 'free' ? 0 : Number(p.amountInr),
        installmentCount: p.planType === 'emi_subscription' ? Number(p.installmentCount) || 3 : 1,
        razorpayPlanId: p.razorpayPlanId?.trim() || undefined,
        isDefault: idx === 0,
      }));

      await saveOfferAndCheckout({
        existingOfferId: editingOfferId ?? undefined,
        offer: {
          id: offerId,
          slug: cleanSlug,
          name: offerName.trim(),
          description: description.trim(),
          isFree,
          isActive: true,
          courseIds: selectedCourseIds,
          membershipIds: [],
          paymentPlans: formattedPlans,
        },
        checkoutPage: {
          slug: cleanSlug,
          headline: headline.trim() || offerName.trim(),
          subheadline: subheadline.trim(),
          bannerUrl: bannerUrl.trim() || '/images/course-arch.jpg',
          description: description.trim(),
          highlights: highlights.filter((h) => h.trim().length > 0),
          ctaText: ctaText.trim() || 'Continue to Enrollment',
          allowCoupons,
          showTimer,
          postPaymentRedirectUrl: redirectUrl.trim() || undefined,
          isPublished: true,
        },
      });

      setShowEditor(false);
      onNotify(`Saved Offer & published checkout page at /c/${cleanSlug}`);
    } catch (err) {
      onNotify(`Error saving offer: ${(err as Error).message}`);
    } finally {
      setSaving(false);
    }
  };

  if (!showEditor) {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-[#1d1d1f]">
              Offers &amp; Checkout Pages ({offers.length})
            </h2>
            <p className="text-xs text-[#6e6e73]">
              Every Offer automatically creates and links a customizable Checkout Page (`/c/:slug`).
            </p>
          </div>
          <button
            type="button"
            onClick={openNewEditor}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#2563eb] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1d4ed8]"
          >
            <Plus className="h-4 w-4" /> New Offer &amp; Checkout Page
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {offers.map((offer) => {
            const cp = checkoutPages.find((p) => p.offerId === offer.id);
            return (
              <div
                key={offer.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-[#e5e5ea] bg-white"
              >
                <img
                  src={cp?.bannerUrl || '/images/course-arch.jpg'}
                  alt={offer.name}
                  className="h-36 w-full object-cover"
                />
                <div className="flex flex-1 flex-col p-5 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold text-[#1d1d1f]">{offer.name}</h3>
                      <p className="mt-1 line-clamp-2 text-[#6e6e73]">
                        {cp?.description || offer.description}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {offer.paymentPlans.map((p) => (
                      <span
                        key={p.id}
                        className="rounded-full bg-[#f5f5f7] px-2.5 py-1 font-medium text-[#1d1d1f]"
                      >
                        {p.label}: {p.amountInr === 0 ? 'Free' : `₹${p.amountInr.toLocaleString('en-IN')}`}
                      </span>
                    ))}
                  </div>

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-[#f5f5f7] pt-4">
                    {cp && (
                      <Link
                        to={`/c/${cp.slug}`}
                        className="inline-flex items-center gap-1 font-semibold text-[#2563eb] hover:underline"
                      >
                        <span>/c/{cp.slug}</span>
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                    )}
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => openEditEditor(offer)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#e5e5ea] px-3 py-1.5 font-semibold text-[#1d1d1f] hover:bg-[#f5f5f7]"
                      >
                        <Edit3 className="h-3 w-3" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingOfferId(null);
                          openEditEditor({ ...offer, name: `${offer.name} (Copy)` });
                          setEditingOfferId(null);
                          setSlug(`${cp?.slug ?? offer.slug}-copy`);
                        }}
                        className="inline-flex items-center gap-1 rounded-full border border-[#e5e5ea] px-3 py-1.5 font-semibold text-[#1d1d1f] hover:bg-[#f5f5f7]"
                      >
                        <Copy className="h-3 w-3" /> Duplicate
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await deleteOffer(offer.id);
                          onNotify('Offer deleted.');
                        }}
                        className="p-1.5 text-zinc-400 hover:text-red-600"
                        title="Delete Offer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.25fr_1fr]">
      {/* Left: Deep Offer & Checkout Editor */}
      <form
        onSubmit={handleSave}
        className="space-y-5 rounded-2xl border border-[#e5e5ea] bg-white p-6"
      >
        <div className="flex items-center justify-between border-b border-[#f5f5f7] pb-4">
          <h2 className="text-base font-semibold text-[#1d1d1f]">
            {editingOfferId ? 'Edit Offer & Checkout Page' : 'Create Offer & Checkout Page'}
          </h2>
          <button
            type="button"
            onClick={() => setShowEditor(false)}
            className="text-xs font-semibold text-[#6e6e73] hover:text-[#1d1d1f]"
          >
            ← Back to Offers
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#1d1d1f]">Offer Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. SuperDads Gold Cohort"
              value={offerName}
              onChange={(e) => setOfferName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1d1d1f]">
              Checkout URL Slug (/c/...)
            </label>
            <input
              type="text"
              placeholder="e.g. gold-cohort-2027"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2 text-xs"
            />
          </div>
        </div>

        {/* Banner Image Upload */}
        <div>
          <label className="block text-xs font-semibold text-[#1d1d1f]">
            Offer Banner Image
          </label>
          <div className="mt-1.5 flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#1d1d1f] px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800">
              <Upload className="h-3.5 w-3.5" />
              <span>{uploading ? 'Uploading...' : 'Upload Image'}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleBannerUpload(e.target.files?.[0])}
              />
            </label>
            <input
              type="text"
              placeholder="Or paste image URL..."
              value={bannerUrl}
              onChange={(e) => setBannerUrl(e.target.value)}
              className="flex-1 rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2 text-xs"
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#1d1d1f]">Page Headline</label>
            <input
              type="text"
              placeholder="Headline shown on Checkout Page"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1d1d1f]">Subheadline</label>
            <input
              type="text"
              placeholder="Short promise below headline"
              value={subheadline}
              onChange={(e) => setSubheadline(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2 text-xs"
            />
          </div>
        </div>

        {/* Rich Description */}
        <div>
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-[#1d1d1f]">
              Offer Description &amp; Sales Copy
            </label>
            <div className="flex gap-1.5 text-[11px]">
              <button
                type="button"
                onClick={() => setDescription((d) => `${d}\n**Bold highlight**`)}
                className="rounded border border-[#e5e5ea] px-2 py-0.5 font-bold"
              >
                B
              </button>
              <button
                type="button"
                onClick={() => setDescription((d) => `${d}\n• Key benefit`)}
                className="rounded border border-[#e5e5ea] px-2 py-0.5"
              >
                • List
              </button>
            </div>
          </div>
          <textarea
            rows={4}
            required
            placeholder="Write your full offer description, outcomes, and schedule..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2.5 text-xs leading-relaxed"
          />
        </div>

        {/* Highlights Bullets */}
        <div>
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-[#1d1d1f]">
              What&apos;s Included (Bullet Highlights)
            </label>
            <button
              type="button"
              onClick={() => setHighlights([...highlights, ''])}
              className="text-xs font-semibold text-[#2563eb]"
            >
              + Add Bullet
            </button>
          </div>
          <div className="mt-2 space-y-2">
            {highlights.map((h, i) => (
              <div key={i} className="flex items-center gap-2">
                <input
                  type="text"
                  value={h}
                  onChange={(e) =>
                    setHighlights(highlights.map((item, idx) => (idx === i ? e.target.value : item)))
                  }
                  className="flex-1 rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={() => setHighlights(highlights.filter((_, idx) => idx !== i))}
                  className="p-1.5 text-zinc-400 hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Linked Courses */}
        <div>
          <label className="block text-xs font-semibold text-[#1d1d1f]">
            Courses Unlocked by This Offer
          </label>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {courses.map((c) => (
              <label
                key={c.id}
                className="flex items-center gap-2 rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3 py-2 text-xs"
              >
                <input
                  type="checkbox"
                  checked={selectedCourseIds.includes(c.id)}
                  onChange={() =>
                    setSelectedCourseIds((prev) =>
                      prev.includes(c.id) ? prev.filter((x) => x !== c.id) : [...prev, c.id]
                    )
                  }
                />
                <span className="truncate">{c.title}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Multiple Payment Plans */}
        <div>
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-[#1d1d1f]">
              Pricing &amp; Payment Plans (Free, One-Time, EMI)
            </label>
            <button
              type="button"
              onClick={() =>
                setPlans([
                  ...plans,
                  {
                    label: '3 Monthly EMIs',
                    planType: 'emi_subscription',
                    amountInr: 1800,
                    installmentCount: 3,
                  },
                ])
              }
              className="text-xs font-semibold text-[#2563eb]"
            >
              + Add Plan
            </button>
          </div>
          <div className="mt-2 space-y-2.5">
            {plans.map((p, idx) => (
              <div
                key={idx}
                className="grid gap-2 rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] p-3 sm:grid-cols-4"
              >
                <input
                  type="text"
                  placeholder="Plan label"
                  value={p.label}
                  onChange={(e) =>
                    setPlans(plans.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)))
                  }
                  className="rounded-lg border border-[#e5e5ea] bg-white px-2.5 py-1.5 text-xs"
                />
                <select
                  value={p.planType}
                  onChange={(e) =>
                    setPlans(
                      plans.map((x, i) =>
                        i === idx ? { ...x, planType: e.target.value as PaymentPlanType } : x
                      )
                    )
                  }
                  className="rounded-lg border border-[#e5e5ea] bg-white px-2 py-1.5 text-xs"
                >
                  <option value="one_time">One-Time</option>
                  <option value="emi_subscription">EMI / Subscription</option>
                  <option value="free">Free (₹0)</option>
                </select>
                <input
                  type="number"
                  disabled={p.planType === 'free'}
                  placeholder="Amount ₹"
                  value={p.planType === 'free' ? 0 : p.amountInr}
                  onChange={(e) =>
                    setPlans(
                      plans.map((x, i) =>
                        i === idx ? { ...x, amountInr: Number(e.target.value) } : x
                      )
                    )
                  }
                  className="rounded-lg border border-[#e5e5ea] bg-white px-2.5 py-1.5 text-xs"
                />
                <div className="flex items-center gap-1.5">
                  {p.planType === 'emi_subscription' && (
                    <input
                      type="number"
                      min={2}
                      placeholder="EMIs"
                      value={p.installmentCount}
                      onChange={(e) =>
                        setPlans(
                          plans.map((x, i) =>
                            i === idx ? { ...x, installmentCount: Number(e.target.value) } : x
                          )
                        )
                      }
                      className="w-16 rounded-lg border border-[#e5e5ea] bg-white px-2 py-1.5 text-xs"
                    />
                  )}
                  {plans.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setPlans(plans.filter((_, i) => i !== idx))}
                      className="ml-auto p-1 text-zinc-400 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Checkout Options */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#1d1d1f]">CTA Button Text</label>
            <input
              type="text"
              value={ctaText}
              onChange={(e) => setCtaText(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#1d1d1f]">
              Post-Payment Redirect URL
            </label>
            <input
              type="url"
              placeholder="https://... (optional)"
              value={redirectUrl}
              onChange={(e) => setRedirectUrl(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2 text-xs"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-6 text-xs font-medium text-[#1d1d1f]">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={allowCoupons}
              onChange={(e) => setAllowCoupons(e.target.checked)}
            />
            Allow Coupon Codes
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={showTimer}
              onChange={(e) => setShowTimer(e.target.checked)}
            />
            Show Countdown Timer
          </label>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full rounded-full bg-[#2563eb] py-3 text-xs font-semibold text-white hover:bg-[#1d4ed8] disabled:opacity-50"
        >
          {saving ? 'Saving...' : 'Save Offer & Publish Checkout Page'}
        </button>
      </form>

      {/* Right: Live Checkout Page Preview */}
      <aside className="lg:sticky lg:top-24 lg:self-start">
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-[#6e6e73]">
          Live Checkout Page Preview
        </p>
        <div className="overflow-hidden rounded-2xl border border-[#e5e5ea] bg-white shadow-xs">
          <img
            src={bannerUrl || '/images/course-arch.jpg'}
            alt="Preview"
            className="h-44 w-full object-cover"
          />
          <div className="p-5">
            <h3 className="text-lg font-bold text-[#1d1d1f]">
              {headline || offerName || 'Your Offer Headline'}
            </h3>
            {subheadline && <p className="mt-1 text-xs text-[#6e6e73]">{subheadline}</p>}
            <p className="mt-3 whitespace-pre-line text-xs leading-relaxed text-[#424245]">
              {description || 'Your offer description appears here...'}
            </p>
            {highlights.filter(Boolean).length > 0 && (
              <ul className="mt-4 space-y-1.5 border-t border-[#f5f5f7] pt-3">
                {highlights.filter(Boolean).map((h, i) => (
                  <li key={i} className="flex items-center gap-2 text-xs text-[#424245]">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span>{h}</span>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-4 space-y-2 border-t border-[#f5f5f7] pt-3">
              {plans.map((p, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between rounded-xl border border-[#e5e5ea] px-3 py-2 text-xs"
                >
                  <span className="font-semibold text-[#1d1d1f]">{p.label}</span>
                  <span className="font-bold text-[#1d1d1f]">
                    {p.planType === 'free' ? 'Free' : `₹${Number(p.amountInr).toLocaleString('en-IN')}`}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-4 rounded-full bg-[#2563eb] py-2.5 text-center text-xs font-semibold text-white">
              {ctaText || 'Continue to Enrollment'}
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
