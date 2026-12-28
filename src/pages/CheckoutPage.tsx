import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  FileText,
  Lock,
  Smartphone,
  Tag,
  Trash2,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useLms } from '../context/LmsContext';
import { lmsService } from '../services/lmsService';
import type { Enrollment } from '../types/lms';

export function CheckoutPage() {
  const {
    courses,
    cart,
    profile,
    updateCartTier,
    removeFromCart,
    completeCheckout,
  } = useLms();

  const [fullName, setFullName] = useState(profile.name);
  const [email, setEmail] = useState(profile.email);
  const [company, setCompany] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'upi' | 'invoice'>('card');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState('');
  const [promoError, setPromoError] = useState('');
  const [confirmed, setConfirmed] = useState<{
    enrollments: Enrollment[];
    totalPaid: number;
  } | null>(null);

  const cartDetails = cart
    .map((item) => {
      const course = courses.find((c) => c.id === item.courseId);
      if (!course) return null;
      const price = lmsService.calculateItemPrice(course, item.tier);
      return { ...item, course, price };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const subtotal = cartDetails.reduce((acc, item) => acc + item.price, 0);
  const promoCheck = appliedPromo ? lmsService.validatePromoCode(appliedPromo) : null;
  const discountAmount = promoCheck?.valid ? Math.round(subtotal * promoCheck.discountRate) : 0;
  const total = Math.max(0, subtotal - discountAmount);

  const handleApplyPromo = () => {
    const check = lmsService.validatePromoCode(promoInput);
    if (!check.valid) {
      setPromoError('Try COHORT20 (20% off) or WELCOME10 (10% off).');
      setAppliedPromo('');
      return;
    }
    setPromoError('');
    setAppliedPromo(promoInput.trim().toUpperCase());
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (cartDetails.length === 0) return;
    const result = completeCheckout({
      fullName: fullName.trim() || profile.name,
      email: email.trim() || profile.email,
      company: company.trim() || undefined,
      paymentMethod,
      promoCode: appliedPromo || undefined,
    });
    setConfirmed({
      enrollments: result.createdEnrollments,
      totalPaid: result.totalPaid,
    });
  };

  if (confirmed) {
    const firstCourse = courses.find((c) => c.id === confirmed.enrollments[0]?.courseId);
    return (
      <main className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <div className="rounded-2xl border border-[#e7e4dc] bg-white p-8 text-center shadow-xs">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-800">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <h1 className="font-editorial mt-5 text-3xl font-semibold text-zinc-900">
            Enrollment Confirmed
          </h1>
          <p className="mt-2 text-sm text-zinc-600">
            Receipt sent to <span className="font-semibold text-zinc-900">{email}</span> · Total
            paid: <span className="font-semibold text-zinc-900">${confirmed.totalPaid}</span>
          </p>

          <div className="mt-6 space-y-3 text-left">
            {confirmed.enrollments.map((enr) => {
              const course = courses.find((c) => c.id === enr.courseId);
              if (!course) return null;
              return (
                <div
                  key={enr.id}
                  className="flex items-center justify-between rounded-xl border border-[#e7e4dc] bg-[#faf9f6] p-4"
                >
                  <div>
                    <p className="text-sm font-semibold text-zinc-900">{course.title}</p>
                    <p className="text-xs text-zinc-500">
                      {enr.tier === 'cohort' ? enr.cohortLabel : 'Self-Paced Lifetime Access'}
                    </p>
                  </div>
                  <Link
                    to={`/learn/${course.slug}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-900"
                  >
                    <span>Start</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              );
            })}
          </div>

          <div className="mt-7 flex flex-wrap justify-center gap-3">
            {firstCourse && (
              <Link
                to={`/learn/${firstCourse.slug}`}
                className="inline-flex items-center gap-2 rounded-full bg-zinc-900 px-6 py-3 text-sm font-semibold text-white hover:bg-zinc-800"
              >
                <span>Go to Lesson Player</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}
            <Link
              to="/my-learning"
              className="inline-flex items-center gap-2 rounded-full border border-[#d6d2c7] bg-white px-6 py-3 text-sm font-semibold text-zinc-800 hover:border-zinc-400"
            >
              View My Learning
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-600 hover:text-zinc-900"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Continue browsing courses
      </Link>

      <h1 className="font-editorial mt-4 text-3xl font-semibold text-zinc-900 sm:text-4xl">
        Enrollment &amp; Checkout
      </h1>
      <p className="mt-1 text-sm text-zinc-600">
        Complete your enrollment to unlock immediate access to course modules and cohort resources.
      </p>

      {cartDetails.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-[#e7e4dc] bg-white p-10 text-center">
          <p className="font-editorial text-xl font-semibold text-zinc-900">
            Your enrollment cart is empty
          </p>
          <p className="mt-2 text-sm text-zinc-600">
            Pick a course or upcoming cohort from the catalog to get started.
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-zinc-900 px-6 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800"
          >
            Explore Catalog
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-8 grid gap-8 lg:grid-cols-[1.35fr_1fr]">
          {/* Left: Learner & Payment Details */}
          <div className="space-y-6">
            <section className="rounded-2xl border border-[#e7e4dc] bg-white p-6">
              <h2 className="font-editorial text-xl font-semibold text-zinc-900">
                1. Student Details
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="checkout-name" className="block text-xs font-semibold text-zinc-700">
                    Full Name
                  </label>
                  <input
                    id="checkout-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#e7e4dc] bg-[#faf9f6] px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-amber-700"
                  />
                </div>
                <div>
                  <label htmlFor="checkout-email" className="block text-xs font-semibold text-zinc-700">
                    Email for Receipt &amp; Access
                  </label>
                  <input
                    id="checkout-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#e7e4dc] bg-[#faf9f6] px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-amber-700"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="checkout-company" className="block text-xs font-semibold text-zinc-700">
                    Company / Team (optional, for L&amp;D reimbursement invoice)
                  </label>
                  <input
                    id="checkout-company"
                    type="text"
                    placeholder="e.g. Acme Labs Pvt Ltd"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#e7e4dc] bg-[#faf9f6] px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-amber-700"
                  />
                </div>
              </div>
            </section>

            <section className="rounded-2xl border border-[#e7e4dc] bg-white p-6">
              <h2 className="font-editorial text-xl font-semibold text-zinc-900">
                2. Payment Method
              </h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {[
                  { id: 'card' as const, label: 'Card', icon: CreditCard, desc: 'Visa / Mastercard' },
                  { id: 'upi' as const, label: 'UPI / Instant', icon: Smartphone, desc: 'GPay / PhonePe' },
                  { id: 'invoice' as const, label: 'Team Invoice', icon: FileText, desc: 'Net-15 L&D' },
                ].map((method) => {
                  const Icon = method.icon;
                  const active = paymentMethod === method.id;
                  return (
                    <button
                      key={method.id}
                      type="button"
                      onClick={() => setPaymentMethod(method.id)}
                      className={`rounded-xl border p-3.5 text-left transition ${
                        active
                          ? 'border-amber-700 bg-amber-50/40 ring-1 ring-amber-700'
                          : 'border-[#e7e4dc] hover:border-zinc-400'
                      }`}
                    >
                      <Icon className="h-4 w-4 text-amber-800" />
                      <p className="mt-2 text-xs font-semibold text-zinc-900">{method.label}</p>
                      <p className="text-[11px] text-zinc-500">{method.desc}</p>
                    </button>
                  );
                })}
              </div>

              {paymentMethod === 'card' && (
                <div className="mt-4 rounded-xl border border-[#e7e4dc] bg-[#faf9f6] p-4 text-xs text-zinc-600">
                  Demo checkout mode: no real card is charged. When connected to Lovable Cloud +
                  Stripe, this slot swaps to Stripe Elements or Checkout Session.
                </div>
              )}
            </section>
          </div>

          {/* Right: Order Summary */}
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-2xl border border-[#e7e4dc] bg-white p-6">
              <h2 className="font-editorial text-xl font-semibold text-zinc-900">
                Order Summary
              </h2>

              <div className="mt-4 divide-y divide-[#f3f0ea]">
                {cartDetails.map(({ course, tier, price }) => (
                  <div key={course.id} className="py-4 first:pt-0">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-zinc-900">{course.title}</p>
                        <div className="mt-2 flex items-center gap-2">
                          <select
                            aria-label={`Tier for ${course.title}`}
                            value={tier}
                            onChange={(e) =>
                              updateCartTier(course.id, e.target.value as 'self_paced' | 'cohort')
                            }
                            className="rounded-lg border border-[#e7e4dc] bg-[#faf9f6] px-2.5 py-1 text-xs font-medium text-zinc-700"
                          >
                            <option value="cohort">
                              Live Cohort (${course.cohortPrice})
                            </option>
                            <option value="self_paced">
                              Self-Paced (${course.selfPacedPrice})
                            </option>
                          </select>
                          <button
                            type="button"
                            onClick={() => removeFromCart(course.id)}
                            className="inline-flex items-center gap-1 text-xs text-zinc-400 hover:text-red-600"
                            aria-label={`Remove ${course.title}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                      <span className="text-sm font-bold text-zinc-900">${price}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Promo Code */}
              <div className="mt-4 border-t border-[#f3f0ea] pt-4">
                <label htmlFor="promo-code" className="flex items-center gap-1.5 text-xs font-semibold text-zinc-700">
                  <Tag className="h-3.5 w-3.5 text-amber-700" />
                  Promo Code
                </label>
                <div className="mt-2 flex gap-2">
                  <input
                    id="promo-code"
                    type="text"
                    placeholder="COHORT20"
                    value={promoInput}
                    onChange={(e) => setPromoInput(e.target.value)}
                    className="flex-1 rounded-xl border border-[#e7e4dc] bg-[#faf9f6] px-3 py-2 text-xs uppercase text-zinc-900 outline-none focus:border-amber-700"
                  />
                  <button
                    type="button"
                    onClick={handleApplyPromo}
                    className="rounded-xl border border-[#e7e4dc] bg-white px-4 py-2 text-xs font-semibold text-zinc-800 hover:border-zinc-400"
                  >
                    Apply
                  </button>
                </div>
                {promoError && <p className="mt-1.5 text-xs text-amber-800">{promoError}</p>}
                {promoCheck?.valid && (
                  <p className="mt-1.5 text-xs font-medium text-emerald-700">
                    Applied: {promoCheck.label}
                  </p>
                )}
              </div>

              {/* Totals */}
              <div className="mt-4 space-y-2 border-t border-[#f3f0ea] pt-4 text-sm">
                <div className="flex justify-between text-zinc-600">
                  <span>Subtotal</span>
                  <span>${subtotal}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount</span>
                    <span>-${discountAmount}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-[#f3f0ea] pt-2 text-base font-bold text-zinc-900">
                  <span>Total</span>
                  <span>${total}</span>
                </div>
              </div>

              <button
                type="submit"
                id="complete-enrollment-btn"
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-amber-700 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-amber-800"
              >
                <Lock className="h-4 w-4" />
                <span>Complete Enrollment — ${total}</span>
              </button>
            </div>
          </aside>
        </form>
      )}
    </main>
  );
}
