import { CheckCircle2, LogOut, RefreshCw, Save } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { SdaHeader } from '../components/SdaHeader';
import { useSda } from '../context/SdaContext';

export function AccountPage() {
  const navigate = useNavigate();
  const { user, courses, orders, entitlements, syncCourseAccess, updateProfile, signOut } = useSda();
  const [fullName, setFullName] = useState(user.fullName);
  const [phone, setPhone] = useState(user.phone);
  const [savedMsg, setSavedMsg] = useState('');
  const [syncMessage, setSyncMessage] = useState('');

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    await updateProfile(fullName, phone);
    setSavedMsg('Profile updated.');
    window.setTimeout(() => setSavedMsg(''), 2500);
  };

  const handleSync = async () => {
    const { restoredCount } = await syncCourseAccess();
    setSyncMessage(
      restoredCount > 0
        ? `Restored ${restoredCount} missing course entitlement(s) from verified Razorpay orders.`
        : 'All paid Razorpay orders are synced with active entitlements.'
    );
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/auth');
  };

  const activeEntitlements = entitlements.filter(
    (e) => e.userId === user.id && e.status === 'active'
  );

  return (
    <div className="min-h-screen bg-[#f5f5f7]">
      <SdaHeader sectionLabel="Member Profile & Entitlements" />

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <div className="flex flex-col justify-between gap-4 rounded-[26px] border border-[#e5e5ea] bg-white p-6 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-xl font-semibold text-[#1d1d1f]">{user.fullName}</h1>
            <p className="text-xs text-[#6e6e73]">
              {user.email} · Role: <span className="font-semibold uppercase">{user.role}</span>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              id="sync-course-access-btn"
              onClick={handleSync}
              className="inline-flex items-center gap-2 rounded-full bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Sync Course Access</span>
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#e5e5ea] px-4 py-2.5 text-xs font-semibold text-[#1d1d1f] hover:bg-[#f5f5f7]"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {syncMessage && (
          <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-medium text-emerald-900">
            {syncMessage}
          </div>
        )}

        {/* Editable Member Profile */}
        <form
          onSubmit={handleSaveProfile}
          className="mt-6 rounded-[24px] border border-[#e5e5ea] bg-white p-6"
        >
          <h2 className="text-sm font-semibold text-[#1d1d1f]">Your Profile</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[#1d1d1f]">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#1d1d1f]">
                Phone / WhatsApp (E.164)
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2 text-xs"
              />
            </div>
          </div>
          <div className="mt-4 flex items-center gap-3">
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1d1d1f] px-4 py-2 text-xs font-semibold text-white"
            >
              <Save className="h-3.5 w-3.5" /> Save Profile
            </button>
            {savedMsg && <span className="text-xs font-medium text-emerald-700">{savedMsg}</span>}
          </div>
        </form>

        <section className="mt-6 rounded-[24px] border border-[#e5e5ea] bg-white p-6">
          <h2 className="text-sm font-semibold text-[#1d1d1f]">
            Your Unlocked Courses ({activeEntitlements.length})
          </h2>
          {activeEntitlements.length === 0 ? (
            <p className="mt-3 text-xs text-[#6e6e73]">
              No courses unlocked yet. Claim an Offer or ask an Admin to grant access.
            </p>
          ) : (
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
          )}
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
