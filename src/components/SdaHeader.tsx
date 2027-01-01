import {
  Bell,
  BookOpen,
  Compass,
  FileText,
  LayoutGrid,
  Lightbulb,
  Moon,
  Shield,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Sun,
  Trophy,
  Users,
  Video,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useSda } from '../context/SdaContext';

export function SdaHeader({ sectionLabel: _sectionLabel }: { sectionLabel?: string }) {
  const { user } = useSda();
  const location = useLocation();
  const [moreOpen, setMoreOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);

  const navItems = [
    { label: 'Events', to: '/events', icon: Video },
    { label: 'Courses', to: '/courses', icon: BookOpen },
    { label: 'Activation Hub', to: '/learn/superdads-initiation', icon: Sparkles },
    { label: 'Emotional Leadership', to: '/resources', icon: Lightbulb },
    { label: 'SuperDads Era', to: '/community', icon: Shield },
    { label: 'Blog', to: '/c/free-starter', icon: FileText },
    { label: 'Feed', to: '/', icon: Compass },
  ];

  const isActive = (path: string) =>
    path === '/' ? location.pathname === '/' : location.pathname.startsWith(path);

  return (
    <header className="sticky top-0 z-40 border-b border-[#e5e7eb] bg-white">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-4 sm:px-6">
        {/* Left: Brand Emblem */}
        <Link to="/" className="flex items-center gap-2.5 shrink-0">
          <span className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-amber-400 bg-[#1d1d1f] text-xs font-bold text-amber-200">
            SD
          </span>
        </Link>

        {/* Center: TagMango Primary Nav */}
        <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.to);
            return (
              <Link
                key={item.label}
                to={item.to}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-[13px] font-medium transition ${
                  active
                    ? 'bg-[#eff6ff] font-semibold text-[#111827]'
                    : 'text-[#4b5563] hover:bg-[#f3f4f6] hover:text-[#111827]'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'text-[#2563eb]' : 'text-[#6b7280]'}`} />
                <span>{item.label}</span>
              </Link>
            );
          })}

          {/* More 4-Square Grid Overflow Menu */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setMoreOpen((o) => !o)}
              aria-label="More navigation links"
              className={`flex h-9 w-9 items-center justify-center rounded-full border transition ${
                moreOpen
                  ? 'border-[#2563eb] bg-[#eff6ff] text-[#2563eb]'
                  : 'border-[#e5e7eb] text-[#4b5563] hover:bg-[#f3f4f6]'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>

            {moreOpen && (
              <div
                onMouseLeave={() => setMoreOpen(false)}
                className="absolute right-0 mt-2 w-56 rounded-2xl border border-[#e5e7eb] bg-white p-2 shadow-lg"
              >
                <Link
                  to="/c/alliance-gold"
                  onClick={() => setMoreOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#1f2937] hover:bg-[#f3f4f6]"
                >
                  <ShoppingBag className="h-4 w-4 text-[#2563eb]" />
                  <span>Storefront &amp; Offers</span>
                </Link>
                <Link
                  to="/affiliates"
                  onClick={() => setMoreOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#1f2937] hover:bg-[#f3f4f6]"
                >
                  <Users className="h-4 w-4 text-[#2563eb]" />
                  <span>Family Mirror Affiliates</span>
                </Link>
                <Link
                  to="/leaderboard"
                  onClick={() => setMoreOpen(false)}
                  className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-[#1f2937] hover:bg-[#f3f4f6]"
                >
                  <Trophy className="h-4 w-4 text-[#2563eb]" />
                  <span>Leaderboard &amp; Badges</span>
                </Link>
                {user.role === 'admin' && (
                  <Link
                    to="/admin"
                    onClick={() => setMoreOpen(false)}
                    className="mt-1 flex items-center gap-2.5 rounded-xl border-t border-[#f3f4f6] px-3 py-2.5 text-xs font-semibold text-[#111827] hover:bg-[#eff6ff]"
                  >
                    <ShieldCheck className="h-4 w-4 text-[#2563eb]" />
                    <span>Admin Control Center</span>
                  </Link>
                )}
              </div>
            )}
          </div>
        </nav>

        {/* Right: Dark mode, Bell, Account */}
        <div className="flex items-center gap-2.5">
          {user.role === 'admin' && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-1 rounded-full border border-[#e5e7eb] px-3 py-1.5 text-xs font-semibold text-[#111827] hover:bg-[#f3f4f6]"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#2563eb]" />
              <span className="hidden sm:inline">Admin</span>
            </Link>
          )}
          <button
            type="button"
            onClick={() => setDarkMode((d) => !d)}
            aria-label="Toggle dark mode"
            className="flex h-9 w-9 items-center justify-center rounded-full text-[#4b5563] hover:bg-[#f3f4f6]"
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <Link
            to="/events"
            aria-label="Notifications"
            className="flex h-9 w-9 items-center justify-center rounded-full text-[#4b5563] hover:bg-[#f3f4f6]"
          >
            <Bell className="h-4 w-4" />
          </Link>
          <Link
            to="/account"
            title={user.fullName}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#e5e7eb] text-xs font-semibold text-[#374151] hover:ring-2 hover:ring-[#2563eb]"
          >
            {user.fullName.slice(0, 2).toUpperCase()}
          </Link>
        </div>
      </div>

      {/* Mobile Nav */}
      <div className="flex gap-1 overflow-x-auto border-t border-[#f3f4f6] px-3 py-2 lg:hidden">
        {navItems.map((item) => (
          <Link
            key={item.label}
            to={item.to}
            className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${
              isActive(item.to) ? 'bg-[#eff6ff] font-semibold text-[#111827]' : 'text-[#4b5563]'
            }`}
          >
            {item.label}
          </Link>
        ))}
      </div>
    </header>
  );
}
