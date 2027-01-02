import { AlertCircle, Check, Copy, IndianRupee, Lock, Share2, Users, Wallet } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { SdaHeader } from '../components/SdaHeader';
import { useSda } from '../context/SdaContext';
import { calculateReferralBalances } from '../lib/referralRules';

export function AffiliatesPage() {
  const {
    user,
    affiliate,
    commissions,
    payouts,
    contacts,
    payoutWorkflowEnabled,
    requestPayout,
  } = useSda();
  const [copied, setCopied] = useState(false);
  const [payoutNotice, setPayoutNotice] = useState('');

  if (!affiliate.referralCode) {
    return (
      <div className="min-h-screen bg-[#f5f5f7]">
        <SdaHeader sectionLabel="Family Mirror · Affiliates & Ledger" />
        <main className="mx-auto max-w-2xl px-4 py-16">
          <div className="rounded-[26px] border border-[#e5e5ea] bg-white p-8 text-center">
            <Lock className="mx-auto h-8 w-8 text-zinc-400" />
            <h1 className="mt-3 text-xl font-semibold text-[#1d1d1f]">
              Referral Program Unavailable
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-[#6e6e73]">
              The Family Mirror referral &amp; payout program is not currently active for{' '}
              <span className="font-medium text-[#1d1d1f]">{user.email || 'your account'}</span>.
              There are no verified referral earnings or payout destinations configured.
            </p>
            <Link
              to="/"
              className="mt-5 inline-block rounded-full bg-[#1d1d1f] px-5 py-2.5 text-xs font-semibold text-white hover:bg-zinc-800"
            >
              Back to Dashboard
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const myLink = `${window.location.origin}/c/alliance-gold?ref=${affiliate.referralCode}`;
  const myCommissions = commissions.filter(
    (c) => c.affiliateUserId === user.id || c.affiliateCode === affiliate.referralCode
  );
  const myPayouts = payouts.filter((p) => p.affiliateCode === affiliate.referralCode);
  const balances = calculateReferralBalances({
    commissions: myCommissions,
    payouts: myPayouts,
  });
  const hasPendingRequest = myPayouts.some((p) => p.status === 'requested');
  const canRequestPayout =
    payoutWorkflowEnabled &&
    balances.availableToWithdrawInr > 0 &&
    Boolean(affiliate.upiOrBank?.trim()) &&
    !hasPendingRequest;

  const attributedLeads = contacts.filter(
    (c) => c.referredByCode?.toUpperCase() === affiliate.referralCode.toUpperCase()
  );

  const handleCopy = () => {
    navigator.clipboard?.writeText(myLink).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleRequestPayout = async () => {
    const res = await requestPayout(balances.availableToWithdrawInr);
    setPayoutNotice(
      res.ok
        ? 'Payout request submitted.'
        : res.error ?? 'Payout request could not be submitted.'
    );
  };

  return (
    <div className="min-h-screen bg-[#f5f5f7]">
      <SdaHeader sectionLabel="Family Mirror · Affiliates & Ledger" />

      <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6">
        <div className="flex flex-col justify-between gap-4 rounded-[26px] border border-[#e5e5ea] bg-white p-6 sm:flex-row sm:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-[11px] font-semibold text-blue-700">
              <Share2 className="h-3.5 w-3.5" />
              Family Mirror Program · Tier 1 ({affiliate.tier1RatePct}%) &amp; Tier 2 (
              {affiliate.tier2RatePct}%)
            </span>
            <h1 className="mt-2 text-2xl font-semibold text-[#1d1d1f]">
              Your Referral &amp; Commission Hub
            </h1>
            <p className="mt-1 text-xs text-[#6e6e73]">
              Share your personal checkout link. Commissions are recorded only on verified paid orders.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <code className="rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3 py-2 text-xs font-medium text-[#1d1d1f]">
              /c/alliance-gold?ref={affiliate.referralCode}
            </code>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1d1d1f] px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Copied' : 'Copy Link'}</span>
            </button>
            <Link
              to={`/c/alliance-gold?ref=${affiliate.referralCode}`}
              className="rounded-full border border-[#e5e5ea] px-4 py-2 text-xs font-semibold text-[#1d1d1f] hover:bg-[#f5f5f7]"
            >
              Test Link →
            </Link>
          </div>
        </div>

        {/* Summary Cards (Separated Pending / Approved / Paid / Reversed) */}
        <div className="mt-6 grid gap-5 sm:grid-cols-4">
          <div className="rounded-[24px] border border-[#e5e5ea] bg-white p-5">
            <p className="flex items-center gap-1.5 text-xs text-[#6e6e73]">
              <IndianRupee className="h-3.5 w-3.5 text-emerald-600" /> Approved Earnings
            </p>
            <p className="mt-2 text-2xl font-bold text-[#1d1d1f]">
              ₹{balances.approvedInr.toLocaleString('en-IN')}
            </p>
            <p className="mt-1 text-[11px] text-[#6e6e73]">
              Pending ₹{balances.pendingInr.toLocaleString('en-IN')} · Paid ₹
              {balances.paidInr.toLocaleString('en-IN')}
            </p>
          </div>
          <div className="rounded-[24px] border border-[#e5e5ea] bg-white p-5">
            <p className="flex items-center gap-1.5 text-xs text-[#6e6e73]">
              <Wallet className="h-3.5 w-3.5 text-blue-600" /> Available for Payout
            </p>
            <div className="mt-2 flex items-center justify-between gap-2">
              <p className="text-2xl font-bold text-[#1d1d1f]">
                ₹{balances.availableToWithdrawInr.toLocaleString('en-IN')}
              </p>
              <button
                type="button"
                id="request-payout-btn"
                disabled={!canRequestPayout}
                onClick={handleRequestPayout}
                className="rounded-full bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-zinc-200 disabled:text-zinc-500"
              >
                Request Payout
              </button>
            </div>
            {!payoutWorkflowEnabled && (
              <p className="mt-1.5 flex items-center gap-1 text-[11px] text-amber-700">
                <AlertCircle className="h-3 w-3 shrink-0" />
                Payouts are currently disabled until automated processing is enabled.
              </p>
            )}
          </div>
          <div className="rounded-[24px] border border-[#e5e5ea] bg-white p-5">
            <p className="text-xs text-[#6e6e73]">Reversed / Clawed Back</p>
            <p className="mt-2 text-2xl font-bold text-[#1d1d1f]">
              ₹{balances.clawedBackInr.toLocaleString('en-IN')}
            </p>
          </div>
          <div className="rounded-[24px] border border-[#e5e5ea] bg-white p-5">
            <p className="flex items-center gap-1.5 text-xs text-[#6e6e73]">
              <Users className="h-3.5 w-3.5 text-indigo-600" /> Attributed Contacts
            </p>
            <p className="mt-2 text-2xl font-bold text-[#1d1d1f]">{attributedLeads.length}</p>
          </div>
        </div>

        {payoutNotice && (
          <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
            {payoutNotice}
          </div>
        )}

        {/* Commission Ledger & Payouts */}
        <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
          <section className="rounded-[24px] border border-[#e5e5ea] bg-white p-6">
            <h2 className="text-sm font-semibold text-[#1d1d1f]">Commission Ledger</h2>
            {myCommissions.length === 0 ? (
              <p className="mt-4 text-xs text-[#6e6e73]">
                No verified commissions recorded yet.
              </p>
            ) : (
              <div className="mt-4 space-y-2.5">
                {myCommissions.map((com) => (
                  <div
                    key={com.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e5e5ea] p-3.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#1d1d1f]">
                        {com.buyerName} · Tier {com.tier}
                        {com.commissionRatePct ? ` (${com.commissionRatePct}%)` : ''}
                      </p>
                      <p className="text-[#6e6e73]">
                        Order #{com.receiptId}
                        {com.sourcePaymentId ? ` · Payment ${com.sourcePaymentId}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-bold text-[#1d1d1f]">
                        ₹{com.amountInr.toLocaleString('en-IN')}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          com.status === 'approved' || com.status === 'paid'
                            ? 'bg-emerald-50 text-emerald-700'
                            : com.status === 'clawed_back'
                              ? 'bg-red-50 text-red-700'
                              : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {com.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-[24px] border border-[#e5e5ea] bg-white p-6">
            <h2 className="text-sm font-semibold text-[#1d1d1f]">Payout Requests</h2>
            <p className="mt-1 text-xs text-[#6e6e73]">
              UPI / Bank: {affiliate.upiOrBank?.trim() || 'Not configured'}
            </p>
            {myPayouts.length === 0 ? (
              <p className="mt-4 text-xs text-[#6e6e73]">No payout requests submitted yet.</p>
            ) : (
              <div className="mt-4 space-y-2.5">
                {myPayouts.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between rounded-xl border border-[#e5e5ea] p-3 text-xs"
                  >
                    <span className="font-semibold text-[#1d1d1f]">
                      ₹{p.amountInr.toLocaleString('en-IN')}
                    </span>
                    <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700">
                      {p.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
