import { CheckCircle2, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { SdaHeader } from '../components/SdaHeader';
import { useSda } from '../context/SdaContext';

export function AccountPage() {
  const { user, courses, orders, entitlements, syncCourseAccess } = useSda();
  const [syncMessage, setSyncMessage] = useState('');

  const handleSync = () => {
    const { restoredCount } = syncCourseAccess();
    setSyncMessage(
      restoredCount > 0
        ? `Restored ${restoredCount} missing course entitlement(s) from verified Razorpay orders.`
        : 'All paid Razorpay orders are already synced with active entitlements.'
    );
  };

  const activeEntitlements = entitlements.filter(
    (e) => e.userId === user.id && e.status === 'active'
  );

  return (
    <div className="min-h-screen bg-[#f5f5f7]">
      <SdaHeader sectionLabel="Member Account & Entitlements" />

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <div className="flex flex-col justify-between gap-4 rounded-[26px] border border-[#e5e5ea] bg-white p-6 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-xl font-semibold text-[#1d1d1f]">{user.fullName}</h1>
            <p className="text-xs text-[#6e6e73]">
              {user.email} · {user.phone} · Role: {user.role}
            </p>
          </div>
          <button
            type="button"
            id="sync-course-access-btn"
            onClick={handleSync}
            className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-700"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Sync Course Access</span>
          </button>
        </div>

        {syncMessage && (
          <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-medium text-emerald-900">
            {syncMessage}
          </div>
        )}

        <section className="mt-6 rounded-[24px] border border-[#e5e5ea] bg-white p-6">
          <h2 className="text-sm font-semibold text-[#1d1d1f]">
            Active Entitlements ({activeEntitlements.length})
          </h2>
          <div className="mt-4 space-y-3">
            {activeEntitlements.map((ent) => {
              const course = courses.find((c) => c.id === ent.courseId);
              if (!course) return null;
              return (
                <div
                  key={ent.id}
                  className="flex items-center justify-between rounded-2xl border border-[#e5e5ea] bg-[#f5f5f7]/60 p-4"
                >
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    <span className="text-sm font-semibold text-[#1d1d1f]">{course.title}</span>
                  </div>
                  <Link
                    to={`/learn/${course.slug}`}
                    className="text-xs font-semibold text-blue-600 hover:underline"
                  >
                    Open Player →
                  </Link>
                </div>
              );
            })}
          </div>
        </section>

        <section className="mt-6 rounded-[24px] border border-[#e5e5ea] bg-white p-6">
          <h2 className="text-sm font-semibold text-[#1d1d1f]">Order History</h2>
          <div className="mt-4 space-y-2.5">
            {orders.map((ord) => (
              <div
                key={ord.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e5e5ea] p-3.5 text-xs"
              >
                <div>
                  <span className="font-semibold text-[#1d1d1f]">#{ord.receiptId}</span>
                  <span className="ml-2 text-[#6e6e73]">
                    {ord.razorpayPaymentId ?? ord.razorpayOrderId ?? 'Free Offer'}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold text-[#1d1d1f]">
                    ₹{ord.finalAmountInr.toLocaleString('en-IN')}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      ord.status === 'paid'
                        ? 'bg-emerald-50 text-emerald-700'
                        : ord.status === 'refunded'
                        ? 'bg-red-50 text-red-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {ord.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
