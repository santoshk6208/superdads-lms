import {
  ArrowRight,
  CheckCircle2,
  Clock,
  CreditCard,
  ExternalLink,
  Lock,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Tag,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { SdaHeader } from '../components/SdaHeader';
import { useSda } from '../context/SdaContext';
import {
  resolveCheckoutPrefill,
  resolveCountdownState,
  resolvePublicCheckoutState,
} from '../lib/checkoutAndIdentityRules';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { sdaService } from '../services/sdaService';
import type { Order } from '../types/sda';

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if ((window as unknown as { Razorpay?: unknown }).Razorpay) {
      resolve(true);
      return;
    }
    const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function OfferCheckoutPage() {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const {
    authReady,
    catalogReady,
    isAuthenticated,
    user,
    siteSettings,
    courses,
    memberships,
    offers,
    coupons,
    checkoutPages,
    captureLead,
    createPendingOrder,
    confirmOrderAndGrantEntitlements,
  } = useSda();

  const checkoutState = resolvePublicCheckoutState({
    catalogReady,
    slug,
    checkoutPages,
    offers,
  });
  const page = checkoutState.status === 'ready' ? checkoutState.page : undefined;
  const offer = checkoutState.status === 'ready' ? checkoutState.offer : undefined;

  const [selectedPlanId, setSelectedPlanId] = useState<string>(
    () =>
      offer?.paymentPlans.find((p) => p.isDefault)?.id ?? offer?.paymentPlans[0]?.id ?? ''
  );

  // Step 1: Lead capture (empty for signed-out visitors; prefilled for signed-in users)
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [hasUserEdited, setHasUserEdited] = useState(false);
  const [fullName, setFullName] = useState(() =>
    authReady && isAuthenticated ? user.fullName : ''
  );
  const [email, setEmail] = useState(() =>
    authReady && isAuthenticated ? user.email : ''
  );
  const [phone, setPhone] = useState(() =>
    authReady && isAuthenticated ? user.phone : ''
  );
  const [referredByCode] = useState(() => searchParams.get('ref')?.toUpperCase() ?? '');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [couponMsg, setCouponMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Step 2: Inline Razorpay Modal state
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);
  const [razorpayOpen, setRazorpayOpen] = useState(false);
  const [modalNotice, setModalNotice] = useState('');
  const [liveRzp, setLiveRzp] = useState<{
    keyId: string;
    razorpayOrderId?: string;
    razorpaySubscriptionId?: string;
    amountPaise: number;
  } | null>(null);

  // Sync personal fields when auth resolves (never overwrites user-edited input)
  useEffect(() => {
    const next = resolveCheckoutPrefill({
      authReady,
      isAuthenticated,
      user,
      currentDraft: { fullName, email, phone },
      hasUserEdited,
    });
    if (!hasUserEdited) {
      setFullName(next.fullName);
      setEmail(next.email);
      setPhone(next.phone);
    }
  }, [authReady, isAuthenticated, user, hasUserEdited]);

  // Countdown tick only when saved offer enables showTimer with a valid future deadline
  const [nowMs, setNowMs] = useState(() => Date.now());
  const countdown = resolveCountdownState({
    showTimer: page?.showTimer,
    timerDeadline: page?.timerDeadline,
    nowMs,
  });
  useEffect(() => {
    if (!countdown.visible) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [countdown.visible]);

  useEffect(() => {
    if (!offer) return;
    setSelectedPlanId(
      offer.paymentPlans.find((p) => p.isDefault)?.id ?? offer.paymentPlans[0]?.id ?? ''
    );
    setStep(1);
    setAppliedCoupon('');
    setCouponInput('');
    setCouponMsg(null);
    setActiveOrder(null);
    setRazorpayOpen(false);
    setModalNotice('');
    setLiveRzp(null);
  }, [page?.id]);

  if (checkoutState.status === 'loading') {
    return (
      <div className="min-h-screen bg-[#f5f5f7]">
        <SdaHeader sectionLabel="Checkout" />
        <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
          <div className="grid gap-8 lg:grid-cols-[1.25fr_1fr]" aria-busy="true" aria-label="Loading offer">
            <div className="space-y-4 rounded-[26px] border border-[#e5e5ea] bg-white p-6">
              <div className="h-44 w-full animate-pulse rounded-2xl bg-[#f5f5f7]" />
              <div className="h-6 w-2/3 animate-pulse rounded-lg bg-[#f5f5f7]" />
              <div className="h-4 w-full animate-pulse rounded-lg bg-[#f5f5f7]" />
              <div className="h-4 w-4/5 animate-pulse rounded-lg bg-[#f5f5f7]" />
            </div>
            <div className="space-y-4 rounded-[26px] border border-[#e5e5ea] bg-white p-6">
              <div className="h-5 w-1/2 animate-pulse rounded-lg bg-[#f5f5f7]" />
              <div className="h-10 w-full animate-pulse rounded-xl bg-[#f5f5f7]" />
              <div className="h-10 w-full animate-pulse rounded-xl bg-[#f5f5f7]" />
              <div className="h-10 w-full animate-pulse rounded-xl bg-[#f5f5f7]" />
              <div className="h-11 w-full animate-pulse rounded-full bg-[#f5f5f7]" />
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (checkoutState.status === 'unavailable' || !page || !offer) {
    return (
      <div className="min-h-screen bg-[#f5f5f7]">
        <SdaHeader sectionLabel="Checkout" />
        <main className="mx-auto max-w-xl px-4 py-20 text-center">
          <div className="rounded-[26px] border border-[#e5e5ea] bg-white p-8">
            <h1 className="text-xl font-semibold text-[#1d1d1f]">Offer Unavailable</h1>
            <p className="mt-2 text-xs text-[#6e6e73]">
              {checkoutState.status === 'unavailable'
                ? checkoutState.reason
                : 'This checkout link is not available.'}
            </p>
            <Link
              to="/courses"
              className="mt-5 inline-block rounded-full bg-[#1d1d1f] px-5 py-2.5 text-xs font-semibold text-white hover:bg-zinc-800"
            >
              Browse Available Courses
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const selectedPlan =
    offer.paymentPlans.find((p) => p.id === selectedPlanId) ?? offer.paymentPlans[0];

  const validateLiveCoupon = (code: string) => {
    const clean = code.trim().toUpperCase();
    if (!clean) return { valid: false, discountInr: 0, message: 'Enter a coupon code.' };
    const found = coupons.find((c) => c.code.toUpperCase() === clean && c.isActive !== false);
    if (found) {
      if (found.expiresAt && new Date(found.expiresAt) <= new Date()) {
        return { valid: false, discountInr: 0, message: 'This coupon has expired.' };
      }
      if (found.maxUses && found.usedCount >= found.maxUses) {
        return { valid: false, discountInr: 0, message: 'This coupon has reached its usage limit.' };
      }
      if (found.offerId && found.offerId !== offer.id) {
        return { valid: false, discountInr: 0, message: 'Coupon is not valid for this offer.' };
      }
      const discountInr =
        found.discountType === 'percent'
          ? Math.round((selectedPlan.amountInr * found.discountValue) / 100)
          : Math.min(selectedPlan.amountInr, found.discountValue);
      return {
        valid: true,
        discountInr,
        message: `Coupon ${clean} applied (-₹${discountInr.toLocaleString('en-IN')}).`,
      };
    }
    return sdaService.validateCoupon(clean, offer.id, selectedPlan.amountInr);
  };

  const couponResult = appliedCoupon
    ? validateLiveCoupon(appliedCoupon)
    : { valid: false, discountInr: 0, message: '' };
  const finalAmountInr = Math.max(0, selectedPlan.amountInr - couponResult.discountInr);
  const grantedCourseIds = sdaService.resolveOfferCourseIds(offer, memberships);
  const grantedCourses = courses.filter((c) => grantedCourseIds.includes(c.id));

  const formatTimer = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return `${h.toString().padStart(2, '0')}h : ${m.toString().padStart(2, '0')}m : ${s
      .toString()
      .padStart(2, '0')}s`;
  };

  const handleApplyCoupon = () => {
    const res = validateLiveCoupon(couponInput);
    if (res.valid) {
      setAppliedCoupon(couponInput.trim().toUpperCase());
      setCouponMsg({ ok: true, text: res.message });
    } else {
      setAppliedCoupon('');
      setCouponMsg({ ok: false, text: res.message });
    }
  };

  const openRealRazorpayModal = async (
    orderObj: Order,
    rzpInfo: {
      keyId: string;
      razorpayOrderId?: string;
      razorpaySubscriptionId?: string;
      amountPaise: number;
    }
  ) => {
    const loaded = await loadRazorpayScript();
    const RazorpayCtor = (window as unknown as { Razorpay?: new (opts: Record<string, unknown>) => { open: () => void } }).Razorpay;
    if (!loaded || !RazorpayCtor) {
      setRazorpayOpen(true);
      return;
    }

    const options: Record<string, unknown> = {
      key: rzpInfo.keyId,
      amount: rzpInfo.amountPaise,
      currency: 'INR',
      name: siteSettings.siteName || 'SuperDads Alliance',
      description: offer.name,
      prefill: {
        name: fullName.trim(),
        email: email.trim(),
        contact: phone.trim(),
      },
      theme: {
        color: siteSettings.primaryColor || '#2563eb',
      },
      modal: {
        ondismiss: () => {
          setModalNotice(
            'Payment modal closed. Your order remains pending—click Open Razorpay Checkout Modal to retry without duplicate charges.'
          );
        },
      },
      handler: async (response: {
        razorpay_payment_id: string;
        razorpay_order_id?: string;
        razorpay_subscription_id?: string;
        razorpay_signature: string;
      }) => {
        if (isSupabaseConfigured && supabase) {
          await supabase.functions.invoke('verify-payment', {
            body: {
              orderId: orderObj.id,
              razorpay_order_id: response.razorpay_order_id ?? rzpInfo.razorpayOrderId,
              razorpay_subscription_id:
                response.razorpay_subscription_id ?? rzpInfo.razorpaySubscriptionId,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            },
          });
        }
        const paid = await confirmOrderAndGrantEntitlements(
          orderObj.id,
          response.razorpay_payment_id
        );
        if (paid) {
          setActiveOrder(paid);
          setStep(3);
        }
      },
    };

    if (rzpInfo.razorpaySubscriptionId) {
      options.subscription_id = rzpInfo.razorpaySubscriptionId;
    } else if (rzpInfo.razorpayOrderId) {
      options.order_id = rzpInfo.razorpayOrderId;
    }

    const rzp = new RazorpayCtor(options);
    rzp.open();
  };

  // Step 1 Submit -> Save Lead immediately -> Create Order via Edge Function -> Open Razorpay Modal (or instant grant if Free)
  const handleLeadSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const contact = await captureLead({
        fullName,
        email,
        phone,
        sourceCheckoutSlug: page.slug,
        referredByCode: referredByCode || undefined,
      });

      if (isSupabaseConfigured && supabase) {
        const { data: fnData, error: fnErr } = await supabase.functions.invoke('create-order', {
          body: {
            checkoutSlug: page.slug,
            offerId: offer.id,
            paymentPlanId: selectedPlan.id,
            couponCode: appliedCoupon || undefined,
            referredByCode: referredByCode || undefined,
            contact: { fullName, email, phone },
          },
        });

        if (!fnErr && fnData?.orderId) {
          const serverOrder: Order = {
            id: fnData.orderId,
            contactId: contact.id,
            userId: user.id,
            offerId: offer.id,
            paymentPlanId: selectedPlan.id,
            checkoutPageId: page.id,
            couponCode: appliedCoupon || undefined,
            referredByCode: referredByCode || undefined,
            baseAmountInr: selectedPlan.amountInr,
            discountInr: Math.max(0, selectedPlan.amountInr - Math.round((fnData.amountPaise ?? 0) / 100)),
            finalAmountInr: Math.round((fnData.amountPaise ?? 0) / 100),
            status: fnData.isFree ? 'paid' : 'pending',
            razorpayOrderId: fnData.razorpayOrderId ?? undefined,
            razorpaySubscriptionId: fnData.razorpaySubscriptionId ?? undefined,
            receiptId: fnData.receiptId ?? `SDA-${Date.now()}`,
            createdAt: new Date().toISOString(),
          };
          setActiveOrder(serverOrder);

          if (fnData.isFree) {
            const paid = await confirmOrderAndGrantEntitlements(serverOrder.id);
            setActiveOrder(paid ?? serverOrder);
            setStep(3);
            return;
          }

          setStep(2);
          setModalNotice('');
          if (fnData.mode === 'razorpay' && fnData.keyId) {
            const rzpInfo = {
              keyId: fnData.keyId,
              razorpayOrderId: fnData.razorpayOrderId ?? undefined,
              razorpaySubscriptionId: fnData.razorpaySubscriptionId ?? undefined,
              amountPaise: fnData.amountPaise,
            };
            setLiveRzp(rzpInfo);
            await openRealRazorpayModal(serverOrder, rzpInfo);
            return;
          }

          setRazorpayOpen(true);
          return;
        }
      }

      // Local / fallback path
      const order = await createPendingOrder({
        contactId: contact.id,
        offerId: offer.id,
        paymentPlanId: selectedPlan.id,
        checkoutPageId: page.id,
        couponCode: appliedCoupon || undefined,
        referredByCode: referredByCode || undefined,
      });
      setActiveOrder(order);

      if (order.finalAmountInr === 0) {
        const paid = await confirmOrderAndGrantEntitlements(order.id);
        if (paid) {
          setActiveOrder(paid);
          setStep(3);
        }
        return;
      }

      setStep(2);
      setModalNotice('');
      setRazorpayOpen(true);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRazorpaySuccess = async () => {
    if (!activeOrder) return;
    const paid = await confirmOrderAndGrantEntitlements(activeOrder.id);
    if (paid) {
      setActiveOrder(paid);
      setRazorpayOpen(false);
      setStep(3);
    }
  };

  const handleRazorpayDismiss = () => {
    setRazorpayOpen(false);
    setModalNotice(
      'Payment modal closed (e.g., UPI app switch). Your order remains pending—click Retry Payment to reuse the same Order ID without duplicate charges.'
    );
  };

  // Step 3: Payment Confirmation & Access Granted (or Post-Payment Redirect)
  if (step === 3 && activeOrder) {
    return (
      <div className="min-h-screen bg-[#f5f5f7]">
        <SdaHeader sectionLabel="Payment Confirmation & Access Granted" />
        <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-6 w-6" />
            </span>
            <div>
              <p className="text-xs font-semibold text-emerald-700">
                {activeOrder.finalAmountInr === 0 ? 'Free Offer Claimed' : 'Payment Verified'}
              </p>
              <h1 className="text-2xl font-semibold text-[#1d1d1f] sm:text-3xl">
                Welcome to the Alliance, {fullName.split(' ')[0]}
              </h1>
            </div>
          </div>

          <div className="mt-6 grid gap-5 md:grid-cols-2">
            <div className="rounded-[24px] border border-[#e5e5ea] bg-white p-6">
              <p className="text-xs text-[#6e6e73]">Amount paid</p>
              <div className="mt-1 flex items-center justify-between">
                <p className="text-3xl font-bold text-[#1d1d1f]">
                  ₹{activeOrder.finalAmountInr.toLocaleString('en-IN')}
                </p>
                <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                  Captured
                </span>
              </div>
              <div className="mt-5 grid grid-cols-3 gap-2 border-t border-[#f5f5f7] pt-4 text-xs">
                <div>
                  <p className="text-[#6e6e73]">Order</p>
                  <p className="font-semibold text-[#1d1d1f]">#{activeOrder.receiptId}</p>
                </div>
                <div>
                  <p className="text-[#6e6e73]">Razorpay ID</p>
                  <p className="truncate font-semibold text-[#1d1d1f]">
                    {activeOrder.razorpayPaymentId ?? 'FREE-PASS'}
                  </p>
                </div>
                <div>
                  <p className="text-[#6e6e73]">Plan</p>
                  <p className="truncate font-semibold text-[#1d1d1f]">{selectedPlan.label}</p>
                </div>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-[24px] border border-[#e5e5ea] bg-white p-6">
              <div>
                <p className="text-xs text-[#6e6e73]">Automated Access Status</p>
                <p className="mt-1 text-base font-semibold text-[#1d1d1f]">
                  Entitlements granted via server verification
                </p>
              </div>
              <div className="mt-4 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                  <span className="h-2 w-2 rounded-full bg-emerald-600" />
                  {grantedCourses.length} pathway{grantedCourses.length > 1 ? 's' : ''} active
                </span>
                {page.postPaymentRedirectUrl && (
                  <a
                    href={page.postPaymentRedirectUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
                  >
                    <span>Continue to Forwarding URL</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>

          <h2 className="mt-8 text-base font-semibold text-[#1d1d1f]">
            Unlocked pathways ({grantedCourses.length})
          </h2>
          <div className="mt-4 grid gap-5 sm:grid-cols-3">
            {grantedCourses.map((c) => (
              <Link
                key={c.id}
                to={`/learn/${c.slug}`}
                className="overflow-hidden rounded-[22px] border border-[#e5e5ea] bg-white transition hover:shadow-md"
              >
                <img src={c.thumbnailUrl} alt={c.title} className="aspect-[16/10] w-full object-cover" />
                <div className="p-4">
                  <p className="text-sm font-semibold text-[#1d1d1f]">{c.title}</p>
                  <p className="mt-1 text-xs font-medium text-blue-600">Open Course Player →</p>
                </div>
              </Link>
            ))}
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f5f5f7]">
      <SdaHeader sectionLabel="Checkout & Order Summary" />

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        {countdown.visible && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#1d1d1f] px-5 py-3 text-xs text-white">
            <span className="inline-flex items-center gap-2 font-medium">
              <Clock className="h-4 w-4 text-amber-400" />
              Limited-Time Offer Ends In
            </span>
            <span className="font-mono text-sm font-semibold text-amber-300">
              {formatTimer(countdown.secondsLeft)}
            </span>
          </div>
        )}

        <div className="grid gap-8 lg:grid-cols-[1.25fr_1fr]">
          {/* Left: Offer Presentation & Payment Plans */}
          <div className="space-y-6">
            <div className="overflow-hidden rounded-[26px] border border-[#e5e5ea] bg-white">
              <img src={page.bannerUrl} alt={page.headline} className="h-48 w-full object-cover" />
              <div className="p-6">
                <span className="rounded-full bg-blue-50 px-3 py-1 text-[11px] font-semibold text-blue-700">
                  Offer · {offer.name}
                </span>
                <h1 className="mt-3 text-2xl font-semibold text-[#1d1d1f]">{page.headline}</h1>
                <p className="mt-1.5 text-sm text-[#6e6e73]">{page.subheadline}</p>
                <p className="mt-3 whitespace-pre-line text-xs leading-relaxed text-[#6e6e73]">
                  {page.description}
                </p>

                {page.highlights && page.highlights.length > 0 && (
                  <div className="mt-5 border-t border-[#f5f5f7] pt-4">
                    <p className="text-xs font-semibold text-[#1d1d1f]">What&apos;s Included:</p>
                    <ul className="mt-2 space-y-1.5">
                      {page.highlights.map((h) => (
                        <li key={h} className="flex items-center gap-2 text-xs text-[#6e6e73]">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="mt-5 border-t border-[#f5f5f7] pt-4">
                  <p className="text-xs font-semibold text-[#1d1d1f]">Courses Unlocked:</p>
                  <ul className="mt-2 space-y-1.5">
                    {grantedCourses.map((c) => (
                      <li key={c.id} className="flex items-center gap-2 text-xs text-[#6e6e73]">
                        <CheckCircle2 className="h-3.5 w-3.5 text-blue-600" />
                        <span>{c.title}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            {/* Multiple Payment Plans Selector */}
            <div className="rounded-[24px] border border-[#e5e5ea] bg-white p-6">
              <h2 className="text-sm font-semibold text-[#1d1d1f]">Select Payment Plan</h2>
              <div className="mt-3 space-y-2.5">
                {offer.paymentPlans.map((plan) => {
                  const active = plan.id === selectedPlan.id;
                  return (
                    <button
                      key={plan.id}
                      type="button"
                      onClick={() => setSelectedPlanId(plan.id)}
                      className={`flex w-full items-center justify-between rounded-2xl border p-4 text-left transition ${
                        active
                          ? 'border-blue-600 bg-blue-50/40 ring-1 ring-blue-600'
                          : 'border-[#e5e5ea] hover:border-zinc-400'
                      }`}
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#1d1d1f]">{plan.label}</p>
                        <p className="text-xs text-[#6e6e73]">
                          {plan.planType === 'free'
                            ? '₹0 · Instant access'
                            : plan.planType === 'emi_subscription'
                            ? `${plan.installmentCount} monthly installments via Razorpay`
                            : 'Single payment · Lifetime access'}
                        </p>
                      </div>
                      <span className="text-base font-bold text-[#1d1d1f]">
                        {plan.amountInr === 0
                          ? 'Free'
                          : `₹${plan.amountInr.toLocaleString('en-IN')}${
                              plan.planType === 'emi_subscription' ? '/mo' : ''
                            }`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: 2-Step Checkout Form */}
          <div className="lg:sticky lg:top-24 lg:self-start">
            <div className="rounded-[26px] border border-[#e5e5ea] bg-white p-6 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-blue-600">
                  Step {step} of 2 · {step === 1 ? 'Contact & Lead Capture' : 'Razorpay Payment'}
                </span>
                <Lock className="h-3.5 w-3.5 text-[#6e6e73]" />
              </div>

              {step === 1 ? (
                <form onSubmit={handleLeadSubmit} className="mt-4 space-y-4">
                  <div>
                    <label htmlFor="sda-name" className="block text-xs font-semibold text-[#1d1d1f]">
                      Full Name
                    </label>
                    <input
                      id="sda-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => {
                        setHasUserEdited(true);
                        setFullName(e.target.value);
                      }}
                      className="mt-1 w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2.5 text-sm outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label htmlFor="sda-email" className="block text-xs font-semibold text-[#1d1d1f]">
                      Email Address
                    </label>
                    <input
                      id="sda-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => {
                        setHasUserEdited(true);
                        setEmail(e.target.value);
                      }}
                      className="mt-1 w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2.5 text-sm outline-none focus:border-blue-600"
                    />
                  </div>
                  <div>
                    <label htmlFor="sda-phone" className="block text-xs font-semibold text-[#1d1d1f]">
                      WhatsApp / Phone (E.164 for Razorpay)
                    </label>
                    <input
                      id="sda-phone"
                      type="tel"
                      required
                      placeholder="+919876543210"
                      value={phone}
                      onChange={(e) => {
                        setHasUserEdited(true);
                        setPhone(e.target.value);
                      }}
                      className="mt-1 w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2.5 text-sm outline-none focus:border-blue-600"
                    />
                  </div>

                  {!offer.isFree && (
                    <div className="border-t border-[#f5f5f7] pt-3">
                      <label htmlFor="sda-coupon" className="flex items-center gap-1.5 text-xs font-semibold text-[#1d1d1f]">
                        <Tag className="h-3.5 w-3.5 text-blue-600" /> Coupon Code
                      </label>
                      <div className="mt-1.5 flex gap-2">
                        <input
                          id="sda-coupon"
                          type="text"
                          placeholder="SDA20"
                          value={couponInput}
                          onChange={(e) => setCouponInput(e.target.value)}
                          className="flex-1 rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3 py-2 text-xs uppercase outline-none focus:border-blue-600"
                        />
                        <button
                          type="button"
                          onClick={handleApplyCoupon}
                          className="rounded-xl border border-[#e5e5ea] px-4 py-2 text-xs font-semibold text-[#1d1d1f] hover:bg-[#f5f5f7]"
                        >
                          Apply
                        </button>
                      </div>
                      {couponMsg && (
                        <p className={`mt-1 text-xs ${couponMsg.ok ? 'text-emerald-700' : 'text-amber-700'}`}>
                          {couponMsg.text}
                        </p>
                      )}
                    </div>
                  )}

                  <div className="space-y-1.5 border-t border-[#f5f5f7] pt-3 text-xs">
                    <div className="flex justify-between text-[#6e6e73]">
                      <span>Plan ({selectedPlan.label})</span>
                      <span>₹{selectedPlan.amountInr.toLocaleString('en-IN')}</span>
                    </div>
                    {couponResult.discountInr > 0 && (
                      <div className="flex justify-between text-emerald-700">
                        <span>Coupon ({appliedCoupon})</span>
                        <span>-₹{couponResult.discountInr.toLocaleString('en-IN')}</span>
                      </div>
                    )}
                    <div className="flex justify-between pt-1 text-base font-bold text-[#1d1d1f]">
                      <span>Total</span>
                      <span>₹{finalAmountInr.toLocaleString('en-IN')}</span>
                    </div>
                  </div>

                  <button
                    type="submit"
                    id="sda-step1-btn"
                    disabled={submitting}
                    className="flex w-full items-center justify-center gap-2 rounded-full bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
                  >
                    <span>
                      {submitting
                        ? 'Preparing Checkout...'
                        : finalAmountInr === 0
                          ? 'Claim Free Access'
                          : `${page.ctaText || 'Continue to Enrollment'} — ₹${finalAmountInr.toLocaleString('en-IN')}`}
                    </span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </form>
              ) : (
                <div className="mt-4 space-y-4">
                  <div className="rounded-2xl bg-[#f5f5f7] p-4 text-xs">
                    <p className="font-semibold text-[#1d1d1f]">Pending Order #{activeOrder?.receiptId}</p>
                    <p className="mt-1 text-[#6e6e73]">
                      Razorpay ID: {activeOrder?.razorpayOrderId ?? activeOrder?.razorpaySubscriptionId}
                    </p>
                    <p className="mt-1 font-semibold text-[#1d1d1f]">
                      Amount: ₹{activeOrder?.finalAmountInr.toLocaleString('en-IN')}
                    </p>
                  </div>

                  {modalNotice && (
                    <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                      {modalNotice}
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      if (liveRzp && activeOrder) {
                        openRealRazorpayModal(activeOrder, liveRzp);
                      } else {
                        setRazorpayOpen(true);
                      }
                    }}
                    className="flex w-full items-center justify-center gap-2 rounded-full bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700"
                  >
                    <RefreshCw className="h-4 w-4" />
                    <span>Open Razorpay Checkout Modal</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Simulated Inline Razorpay Modal (Customer never leaves LMS) */}
      {razorpayOpen && activeOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md overflow-hidden rounded-[24px] bg-white shadow-2xl">
            <div className="flex items-center justify-between bg-[#0f2b5b] px-6 py-4 text-white">
              <div>
                <p className="text-xs opacity-80">SuperDads Alliance · Razorpay</p>
                <p className="text-lg font-bold">
                  ₹{activeOrder.finalAmountInr.toLocaleString('en-IN')}
                </p>
              </div>
              <ShieldCheck className="h-6 w-6 text-emerald-300" />
            </div>

            <div className="space-y-4 p-6">
              <p className="text-xs text-[#6e6e73]">
                Order: <span className="font-mono font-semibold text-[#1d1d1f]">{activeOrder.razorpayOrderId ?? activeOrder.razorpaySubscriptionId}</span>
              </p>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-[#e5e5ea] p-3">
                  <Smartphone className="h-4 w-4 text-blue-600" />
                  <p className="mt-1.5 font-semibold text-[#1d1d1f]">Dynamic UPI QR</p>
                  <p className="text-[11px] text-[#6e6e73]">GPay / PhonePe / Paytm</p>
                </div>
                <div className="rounded-xl border border-[#e5e5ea] p-3">
                  <CreditCard className="h-4 w-4 text-blue-600" />
                  <p className="mt-1.5 font-semibold text-[#1d1d1f]">Card / NetBanking</p>
                  <p className="text-[11px] text-[#6e6e73]">Instant confirmation</p>
                </div>
              </div>

              <div className="flex flex-col gap-2.5 pt-2">
                <button
                  type="button"
                  id="rzp-simulate-success"
                  onClick={handleRazorpaySuccess}
                  className="w-full rounded-full bg-emerald-600 py-3 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  Simulate Payment Success &amp; Verify Webhook
                </button>
                <button
                  type="button"
                  onClick={handleRazorpayDismiss}
                  className="w-full rounded-full border border-[#e5e5ea] py-2.5 text-xs font-semibold text-[#6e6e73] hover:bg-[#f5f5f7]"
                >
                  Simulate Modal Dismiss (UPI App Switch)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
