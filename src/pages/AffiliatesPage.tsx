import { Check, Copy, IndianRupee, Share2, Users, Wallet } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { SdaHeader } from '../components/SdaHeader';
import { useSda } from '../context/SdaContext';

export function AffiliatesPage() {
  const { affiliate, commissions, payouts, contacts, requestPayout } = useSda();
  const [copied, setCopied] = useState(false);

  const myLink = `${window.location.origin}/c/alliance-gold?ref=${affiliate.referralCode}`;
  const myCommissions = commissions.filter((c) => c.affiliateCode === affiliate.referralCode);
  const totalApproved = myCommissions
    .filter((c) => c.status === 'approved' || c.status === 'paid')
    .reduce((acc, c) => acc + c.amountInr, 0);
  const totalRequested = payouts.reduce((acc, p) => acc + p.amountInr, 0);
  const availableToWithdraw = Math.max(0, totalApproved - totalRequested);
  const attributedLeads = contacts.filter((c) => c.referredByCode === affiliate.referralCode);

  const handleCopy = () => {
    navigator.clipboard?.writeText(myLink).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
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
              Share your personal checkout link. Leads are lifetime-attributed to your code.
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

        {/* Summary Cards */}
        <div className="mt-6 grid gap-5 sm:grid-cols-3">
          <div className="rounded-[24px] border border-[#e5e5ea] bg-white p-5">
            <p className="flex items-center gap-1.5 text-xs text-[#6e6e73]">
              <IndianRupee className="h-3.5 w-3.5 text-emerald-600" /> Approved Earnings
            </p>
            <p className="mt-2 text-2xl font-bold text-[#1d1d1f]">
              ₹{totalApproved.toLocaleString('en-IN')}
            </p>
          </div>
          <div className="rounded-[24px] border border-[#e5e5ea] bg-white p-5">
            <p className="flex items-center gap-1.5 text-xs text-[#6e6e73]">
              <Wallet className="h-3.5 w-3.5 text-blue-600" /> Available for Payout
            </p>
            <div className="mt-2 flex items-center justify-between">
              <p className="text-2xl font-bold text-[#1d1d1f]">
                ₹{availableToWithdraw.toLocaleString('en-IN')}
              </p>
              {availableToWithdraw > 0 && (
                <button
                  type="button"
                  id="request-payout-btn"
                  onClick={() => requestPayout(availableToWithdraw)}
                  className="rounded-full bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  Request Payout
                </button>
              )}
            </div>
          </div>
          <div className="rounded-[24px] border border-[#e5e5ea] bg-white p-5">
            <p className="flex items-center gap-1.5 text-xs text-[#6e6e73]">
              <Users className="h-3.5 w-3.5 text-indigo-600" /> Lifetime Attributed Contacts
            </p>
            <p className="mt-2 text-2xl font-bold text-[#1d1d1f]">{attributedLeads.length}</p>
          </div>
        </div>

        {/* Commission Ledger & Payouts */}
        <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
          <section className="rounded-[24px] border border-[#e5e5ea] bg-white p-6">
            <h2 className="text-sm font-semibold text-[#1d1d1f]">Commission Ledger</h2>
            <div className="mt-4 space-y-2.5">
              {myCommissions.map((com) => (
                <div
                  key={com.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e5e5ea] p-3.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#1d1d1f]">
                      {com.buyerName} · Tier {com.tier}
                    </p>
                    <p className="text-[#6e6e73]">Order #{com.receiptId}</p>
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
          </section>

          <section className="rounded-[24px] border border-[#e5e5ea] bg-white p-6">
            <h2 className="text-sm font-semibold text-[#1d1d1f]">Payout Requests</h2>
            <p className="mt-1 text-xs text-[#6e6e73]">UPI / Bank: {affiliate.upiOrBank}</p>
            {payouts.length === 0 ? (
              <p className="mt-4 text-xs text-[#6e6e73]">No payout requests submitted yet.</p>
            ) : (
              <div className="mt-4 space-y-2.5">
                {payouts.map((p) => (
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
