import { GraduationCap } from 'lucide-react';
import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="mt-20 border-t border-[#e7e4dc] bg-[#f3f0ea]/60">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-zinc-900 text-amber-50">
            <GraduationCap className="h-4 w-4" />
          </span>
          <div>
            <p className="font-editorial text-base font-semibold text-zinc-900">Atelier Academy</p>
            <p className="text-xs text-zinc-500">
              Built with React, TypeScript &amp; Tailwind — ready for Lovable Cloud &amp; Supabase.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-6 text-xs font-medium text-zinc-600">
          <Link to="/" className="hover:text-zinc-900">
            Courses
          </Link>
          <Link to="/my-learning" className="hover:text-zinc-900">
            My Learning
          </Link>
          <Link to="/checkout" className="hover:text-zinc-900">
            Enrollment Checkout
          </Link>
        </div>
      </div>
    </footer>
  );
}
