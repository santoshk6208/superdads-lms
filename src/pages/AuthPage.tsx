import { ArrowRight, KeyRound, Lock, Mail, Smartphone } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<'signin' | 'signup' | 'reset'>('signin');
  const [authMethod, setAuthMethod] = useState<'email' | 'phone'>('email');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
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
              ? 'Demo mode: password reset email simulated.'
              : 'Demo mode active — redirecting to Feed.',
        });
        if (mode !== 'reset') {
          window.setTimeout(() => navigate('/'), 500);
        }
        return;
      }

      if (authMethod === 'phone' && mode === 'signin') {
        setStatusMsg({
          ok: false,
          text: 'Use "Continue with email" below for instant Supabase sign-in, or enable Phone SMS OTP in Supabase Auth.',
        });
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
          options: {
            data: {
              full_name: fullName,
              phone: phone.startsWith('+') ? phone : `+91${phone.replace(/\D/g, '')}`,
            },
          },
        });
        if (error) throw error;
        setStatusMsg({
          ok: true,
          text: 'Account created! Check your email to verify your address, then sign in.',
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
    <div className="flex min-h-screen flex-col items-center justify-between bg-[#f8fafc] px-4 py-10">
      <div />

      <div className="w-full max-w-md rounded-2xl border border-[#e5e7eb] bg-white p-8 shadow-sm">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-amber-400 bg-[#1d1d1f] text-xs font-bold text-amber-200">
            SD
          </span>
          <span className="text-sm font-semibold text-[#111827]">SuperDads Alliance™</span>
        </div>

        <h1 className="mt-6 text-2xl font-bold text-[#111827]">
          {mode === 'signin'
            ? 'Welcome back'
            : mode === 'signup'
            ? 'Create an account'
            : 'Reset password'}
        </h1>
        <p className="mt-1 text-xs text-[#6b7280]">
          {mode === 'signin'
            ? authMethod === 'phone'
              ? "Sign in with your mobile number and we'll text you a one-time code."
              : 'Sign in with your registered email and password.'
            : mode === 'signup'
            ? 'Register to access your personal SuperDads Alliance dashboard.'
            : 'Enter your email to receive a reset link.'}
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {mode === 'signup' && (
            <>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4b5563]">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="Your full name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-[#e5e7eb] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#2563eb]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4b5563]">
                  Mobile Number
                </label>
                <div className="mt-1.5 flex overflow-hidden rounded-xl border border-[#e5e7eb] focus-within:border-[#2563eb]">
                  <span className="bg-[#f9fafb] px-3 py-2.5 text-xs font-medium text-[#4b5563] border-r border-[#e5e7eb]">
                    IN · +91
                  </span>
                  <input
                    type="tel"
                    required
                    placeholder="98765 43210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm outline-none"
                  />
                </div>
              </div>
            </>
          )}

          {mode === 'signin' && authMethod === 'phone' ? (
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-[#4b5563]">
                Mobile Number
              </label>
              <div className="mt-1.5 flex overflow-hidden rounded-xl border border-[#e5e7eb] focus-within:border-[#2563eb]">
                <span className="bg-[#f9fafb] px-3 py-2.5 text-xs font-medium text-[#4b5563] border-r border-[#e5e7eb]">
                  IN · +91
                </span>
                <input
                  type="tel"
                  required
                  placeholder="98765 43210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm outline-none"
                />
              </div>
            </div>
          ) : (
            <div>
              <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#4b5563]">
                <Mail className="h-3.5 w-3.5" /> Email
              </label>
              <input
                type="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#e5e7eb] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#2563eb]"
              />
            </div>
          )}

          {mode !== 'reset' && authMethod === 'email' && (
            <div>
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#4b5563]">
                  <Lock className="h-3.5 w-3.5" /> Password
                </label>
                {mode === 'signin' && (
                  <button
                    type="button"
                    onClick={() => setMode('reset')}
                    className="text-xs font-medium text-[#2563eb] hover:underline"
                  >
                    Forgot?
                  </button>
                )}
              </div>
              <input
                type="password"
                required
                minLength={8}
                placeholder="Min 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-[#e5e7eb] bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#2563eb]"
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
            className="flex w-full items-center justify-center gap-2 rounded-full bg-[#2563eb] py-3 text-sm font-semibold text-white transition hover:bg-[#1d4ed8] disabled:opacity-50"
          >
            {mode === 'reset' && <KeyRound className="h-4 w-4" />}
            <span>
              {loading
                ? 'Please wait...'
                : mode === 'signin'
                ? authMethod === 'phone'
                  ? 'Send OTP'
                  : 'Sign In'
                : mode === 'signup'
                ? 'Create Account'
                : 'Send Reset Link'}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        {mode === 'signin' && (
          <>
            <div className="my-5 flex items-center gap-3 text-xs text-[#9ca3af]">
              <div className="h-px flex-1 bg-[#e5e7eb]" />
              <span>or</span>
              <div className="h-px flex-1 bg-[#e5e7eb]" />
            </div>

            <button
              type="button"
              onClick={() => {
                setAuthMethod((m) => (m === 'email' ? 'phone' : 'email'));
                setStatusMsg(null);
              }}
              className="flex w-full items-center justify-center gap-2 rounded-full border border-[#e5e7eb] bg-white py-2.5 text-xs font-semibold text-[#111827] hover:bg-[#f9fafb]"
            >
              {authMethod === 'email' ? (
                <>
                  <Smartphone className="h-4 w-4" />
                  <span>Continue with mobile OTP</span>
                </>
              ) : (
                <>
                  <Mail className="h-4 w-4" />
                  <span>Continue with email</span>
                </>
              )}
            </button>
          </>
        )}

        <p className="mt-6 text-center text-xs text-[#6b7280]">
          {mode === 'signin' ? (
            <>
              New here?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setAuthMethod('email');
                  setStatusMsg(null);
                }}
                className="font-semibold text-[#2563eb] hover:underline"
              >
                Create an account
              </button>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setStatusMsg(null);
                }}
                className="font-semibold text-[#2563eb] hover:underline"
              >
                Sign in
              </button>
            </>
          )}
        </p>
      </div>

      <footer className="mt-8 text-center text-[11px] text-[#6b7280]">
        SuperDads Alliance™ 2027. All rights reserved. ·{' '}
        <Link to="/c/alliance-gold" className="hover:underline">
          Offers
        </Link>
      </footer>
    </div>
  );
}
