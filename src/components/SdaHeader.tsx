import { ShieldCheck } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useSda } from '../context/SdaContext';

export function SdaHeader({ sectionLabel }: { sectionLabel?: string }) {
  const { user, courses, progress } = useSda();
  const location = useLocation();

  const allLessons = courses.flatMap((c) => c.modules.flatMap((m) => m.lessons));
  const completedCount = allLessons.filter((l) => progress[l.id]?.completed).length;
  const pct = allLessons.length > 0 ? Math.round((completedCount / allLessons.length) * 100) : 0;

  return (
    <header className="sticky top-0 z-40 border-b border-[#e5e5ea] bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1d1d1f] text-xs font-bold text-white">
              SD
            </span>
            <span className="text-sm font-semibold tracking-tight text-[#1d1d1f]">
              SuperDads Alliance
            </span>
          </Link>
          {sectionLabel && (
            <>
              <span className="text-zinc-300">|</span>
              <span className="hidden text-xs font-medium text-[#6e6e73] sm:inline">
                {sectionLabel}
              </span>
            </>
          )}
        </div>

        <nav className="flex items-center gap-1 sm:gap-3 text-xs font-medium">
          <Link
            to="/"
            className={`rounded-full px-3 py-1.5 transition ${
              location.pathname === '/'
                ? 'bg-[#f5f5f7] font-semibold text-[#1d1d1f]'
                : 'text-[#6e6e73] hover:text-[#1d1d1f]'
            }`}
          >
            Dashboard
          </Link>
          <Link
            to="/community"
            className={`hidden rounded-full px-3 py-1.5 transition md:inline-block ${
              location.pathname === '/community'
                ? 'bg-[#f5f5f7] font-semibold text-[#1d1d1f]'
                : 'text-[#6e6e73] hover:text-[#1d1d1f]'
            }`}
          >
            Community
          </Link>
          <Link
            to="/affiliates"
            className={`hidden rounded-full px-3 py-1.5 transition md:inline-block ${
              location.pathname === '/affiliates'
                ? 'bg-[#f5f5f7] font-semibold text-[#1d1d1f]'
                : 'text-[#6e6e73] hover:text-[#1d1d1f]'
            }`}
          >
            Affiliates
          </Link>
          <Link
            to="/leaderboard"
            className={`hidden rounded-full px-3 py-1.5 transition lg:inline-block ${
              location.pathname === '/leaderboard'
                ? 'bg-[#f5f5f7] font-semibold text-[#1d1d1f]'
                : 'text-[#6e6e73] hover:text-[#1d1d1f]'
            }`}
          >
            Leaderboard
          </Link>
          <Link
            to="/c/alliance-gold"
            className={`rounded-full px-3 py-1.5 transition ${
              location.pathname.startsWith('/c/')
                ? 'bg-[#f5f5f7] font-semibold text-[#1d1d1f]'
                : 'text-[#6e6e73] hover:text-[#1d1d1f]'
            }`}
          >
            Checkout
          </Link>
          <Link
            to="/admin"
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 transition ${
              location.pathname === '/admin'
                ? 'bg-[#1d1d1f] font-semibold text-white'
                : 'text-[#6e6e73] hover:text-[#1d1d1f]'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Admin</span>
          </Link>

          <div className="hidden items-center gap-2 rounded-full border border-[#e5e5ea] bg-[#f5f5f7] px-3 py-1 md:flex">
            <div className="h-1.5 w-12 overflow-hidden rounded-full bg-zinc-200">
              <div
                className="h-full rounded-full bg-blue-600 transition-all"
                style={{ width: `${pct}%` }}
              />
            </div>
            <span className="text-[11px] font-semibold text-[#1d1d1f]">
              {completedCount}/{allLessons.length} Done ({pct}%)
            </span>
          </div>

          <Link
            to="/account"
            title={user.email}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-zinc-900 text-xs font-semibold text-white"
          >
            {user.fullName.slice(0, 2).toUpperCase()}
          </Link>
        </nav>
      </div>
    </header>
  );
}
