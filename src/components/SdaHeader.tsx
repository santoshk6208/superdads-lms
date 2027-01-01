import {
  BookOpen,
  Calendar,
  Compass,
  FolderOpen,
  LayoutGrid,
  ShieldCheck,
  ShoppingBag,
  Trophy,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useSda } from '../context/SdaContext';

export function SdaHeader({ sectionLabel }: { sectionLabel?: string }) {
  const { user } = useSda();
  const location = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);

  const navItems = [
    { label: 'Dashboard', to: '/', icon: Compass },
    { label: 'Courses', to: '/courses', icon: BookOpen },
    { label: 'Community', to: '/community', icon: Users },
    { label: 'Events', to: '/events', icon: Calendar },
    { label: 'Resources', to: '/resources', icon: FolderOpen },
    { label: 'Offers', to: '/c/alliance-gold', icon: ShoppingBag },
  ];

  const isActive = (path: string) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);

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
              <span className="hidden text-zinc-300 sm:inline">|</span>
              <span className="hidden text-xs font-medium text-[#6e6e73] md:inline">
                {sectionLabel}
              </span>
            </>
          )}
        </div>

        <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.to);
            return (
              <Link
                key={item.label}
                to={item.to}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'bg-[#f5f5f7] font-semibold text-[#1d1d1f]'
                    : 'text-[#6e6e73] hover:text-[#1d1d1f]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </Link>
            );
          })}

          <div className="relative">
            <button
              type="button"
              onClick={() => setMoreOpen((o) => !o)}
              aria-label="More features"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[#e5e5ea] text-[#6e6e73] hover:text-[#1d1d1f]"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
            </button>

            {moreOpen && (
              <div
                onMouseLeave={() => setMoreOpen(false)}
                className="absolute right-0 mt-2 w-52 rounded-2xl border border-[#e5e5ea] bg-white p-2 shadow-lg"
              >
                <Link
                  to="/affiliates"
                  onClick={() => setMoreOpen(false)}
                  className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#1d1d1f] hover:bg-[#f5f5f7]"
                >
                  <Users className="h-3.5 w-3.5 text-blue-600" />
                  <span>Family Mirror Affiliates</span>
                </Link>
                <Link
                  to="/leaderboard"
                  onClick={() => setMoreOpen(false)}
                  className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#1d1d1f] hover:bg-[#f5f5f7]"
                >
                  <Trophy className="h-3.5 w-3.5 text-blue-600" />
                  <span>Leaderboard &amp; Badges</span>
                </Link>
              </div>
            )}
          </div>
        </nav>

        <div className="flex items-center gap-2.5">
          {user.role === 'admin' && (
            <Link
              to="/admin"
              className={`inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                location.pathname === '/admin'
                  ? 'bg-[#1d1d1f] text-white'
                  : 'border border-[#e5e5ea] text-[#1d1d1f] hover:bg-[#f5f5f7]'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Admin</span>
            </Link>
          )}
          <Link
            to="/account"
            title={user.fullName}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1d1d1f] text-xs font-semibold text-white"
          >
            {user.fullName.slice(0, 2).toUpperCase()}
          </Link>
        </div>
      </div>
    </header>
  );
}
