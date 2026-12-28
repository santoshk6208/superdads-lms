import { BookOpen, GraduationCap, ShoppingBag } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useLms } from '../context/LmsContext';

export function Navbar() {
  const { cart, enrollments } = useLms();
  const location = useLocation();

  const isActive = (path: string) =>
    location.pathname === path
      ? 'text-zinc-900 font-semibold'
      : 'text-zinc-600 hover:text-zinc-900';

  return (
    <header className="sticky top-0 z-40 border-b border-[#e7e4dc] bg-[#faf9f6]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5 group">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-zinc-900 text-amber-50 transition-transform group-hover:scale-105">
            <GraduationCap className="h-5 w-5" />
          </span>
          <div className="leading-tight">
            <span className="font-editorial text-lg font-semibold tracking-tight text-zinc-900">
              Atelier Academy
            </span>
            <span className="block text-[11px] font-medium uppercase tracking-widest text-zinc-500">
              Cohort &amp; Studio LMS
            </span>
          </div>
        </Link>

        <nav aria-label="Primary" className="flex items-center gap-6 text-sm">
          <Link to="/" className={`transition-colors ${isActive('/')}`}>
            Catalog
          </Link>
          <Link
            to="/my-learning"
            className={`inline-flex items-center gap-1.5 transition-colors ${isActive('/my-learning')}`}
          >
            <BookOpen className="h-4 w-4" />
            <span>My Learning</span>
            <span className="rounded-full bg-[#f3f0ea] px-2 py-0.5 text-xs font-semibold text-zinc-700">
              {enrollments.length}
            </span>
          </Link>
          <Link
            to="/checkout"
            id="nav-checkout-link"
            className="inline-flex items-center gap-2 rounded-full border border-zinc-900 bg-zinc-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-zinc-800"
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>Checkout</span>
            {cart.length > 0 && (
              <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-600 px-1 text-[10px] font-bold text-white">
                {cart.length}
              </span>
            )}
          </Link>
        </nav>
      </div>
    </header>
  );
}
