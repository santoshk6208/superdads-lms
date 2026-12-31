import { ArrowRight, KeyRound, Lock, Mail } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<'signin' | 'signup' | 'reset'>('signin');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('+91');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    setLoading(true);

    try {
      if (!isSupabaseConfigured || !supabase) {
        setStatusMsg({
          ok: true,
          text:
            mode === 'reset'
              ? 'Demo mode: password reset email simulated. Configure VITE_SUPABASE_URL on Vercel for live auth.'
              : 'Demo mode active — redirecting to Member Dashboard.',
        });
        if (mode !== 'reset') {
          window.setTimeout(() => navigate('/'), 600);
        }
        return;
      }

      if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate('/');
      } else if (mode === 'signup') {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: fullName, phone } },
        });
        if (error) throw error;
        setStatusMsg({
          ok: true,
          text: 'Account created! Check your email to verify your address before signing in.',
        });
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/auth`,
        });
        if (error) throw error;
        setStatusMsg({ ok: true, text: 'Password reset link sent to your email.' });
      }
    } catch (err) {
      setStatusMsg({ ok: false, text: (err as Error).message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f5f5f7] px-4 py-12">
      <Link to="/" className="mb-6 flex items-center gap-2.5">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1d1d1f] text-xs font-bold text-white">
          SD
        </span>
        <span className="text-base font-semibold text-[#1d1d1f]">SuperDads Alliance</span>
      </Link>

      <div className="w-full max-w-md rounded-[28px] border border-[#e5e5ea] bg-white p-7 shadow-xs">
        <div className="flex rounded-full bg-[#f5f5f7] p-1 text-xs font-semibold">
          {[
            { id: 'signin' as const, label: 'Sign In' },
            { id: 'signup' as const, label: 'Create Account' },
            { id: 'reset' as const, label: 'Reset' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setMode(t.id);
                setStatusMsg(null);
              }}
              className={`flex-1 rounded-full py-2 transition ${
                mode === t.id ? 'bg-white text-[#1d1d1f] shadow-2xs' : 'text-[#6e6e73]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <h1 className="mt-5 text-xl font-semibold text-[#1d1d1f]">
          {mode === 'signin'
            ? 'Welcome back, Dad'
            : mode === 'signup'
            ? 'Join SuperDads Alliance'
            : 'Reset your password'}
        </h1>
        <p className="mt-1 text-xs text-[#6e6e73]">
          {isSupabaseConfigured
            ? 'Connected to Supabase Auth'
            : 'Running in local preview mode (connect Supabase env vars in Vercel for live auth)'}
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {mode === 'signup' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-[#1d1d1f]">Full Name</label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2.5 text-sm outline-none focus:border-blue-600"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#1d1d1f]">
                  Phone (E.164 for Razorpay)
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2.5 text-sm outline-none focus:border-blue-600"
                />
              </div>
            </>
          )}

          <div>
            <label className="flex items-center gap-1.5 text-xs font-semibold text-[#1d1d1f]">
              <Mail className="h-3.5 w-3.5 text-[#6e6e73]" /> Email
            </label>
            <input
              type="email"
              required
              placeholder="santosh@superdadsalliance.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2.5 text-sm outline-none focus:border-blue-600"
            />
          </div>

          {mode !== 'reset' && (
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-[#1d1d1f]">
                <Lock className="h-3.5 w-3.5 text-[#6e6e73]" /> Password
              </label>
              <input
                type="password"
                required
                minLength={8}
                placeholder="Min 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2.5 text-sm outline-none focus:border-blue-600"
              />
            </div>
          )}

          {statusMsg && (
            <p
              className={`rounded-xl p-3 text-xs font-medium ${
                statusMsg.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-700'
              }`}
            >
              {statusMsg.text}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-blue-600 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
          >
            {mode === 'reset' ? <KeyRound className="h-4 w-4" /> : null}
            <span>
              {loading
                ? 'Please wait...'
                : mode === 'signin'
                ? 'Sign In'
                : mode === 'signup'
                ? 'Create Account'
                : 'Send Reset Link'}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
