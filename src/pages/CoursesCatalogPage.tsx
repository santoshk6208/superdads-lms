import { ChevronDown, Lock, RefreshCw, Search } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { SdaHeader } from '../components/SdaHeader';
import { useSda } from '../context/SdaContext';

export function CoursesCatalogPage() {
  const { courses, hasCourseAccess, getCourseProgress } = useSda();
  const [query, setQuery] = useState('');
  const [accessFilter, setAccessFilter] = useState<'all' | 'unlocked' | 'locked'>('all');

  const inProgressCount = courses.filter((c) => {
    const p = getCourseProgress(c.id).percent;
    return p > 0 && p < 100;
  }).length;
  const completedCount = courses.filter((c) => getCourseProgress(c.id).percent === 100).length;

  const filtered = courses.filter((c) => {
    const matchesQuery =
      !query.trim() ||
      c.title.toLowerCase().includes(query.toLowerCase()) ||
      c.modules.some(
        (m) =>
          m.title.toLowerCase().includes(query.toLowerCase()) ||
          m.lessons.some((l) => l.title.toLowerCase().includes(query.toLowerCase()))
      );
    const unlocked = hasCourseAccess(c.id);
    const matchesAccess =
      accessFilter === 'all' ||
      (accessFilter === 'unlocked' && unlocked) ||
      (accessFilter === 'locked' && !unlocked);
    return matchesQuery && matchesAccess;
  });

  return (
    <div className="min-h-screen bg-[#f8fafc]">
      <SdaHeader />

      <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[#111827]">Courses</h1>
            <p className="mt-1 text-xs text-[#6b7280]">
              {courses.length} Courses · {inProgressCount} in progress · {completedCount} completed
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.location.reload()}
            aria-label="Refresh courses"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#e5e7eb] bg-white text-[#4b5563] hover:bg-[#f9fafb]"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>

        {/* Search Bar */}
        <div className="mt-6 flex items-center overflow-hidden rounded-full border border-[#e5e7eb] bg-white shadow-2xs">
          <button
            type="button"
            className="flex items-center gap-1.5 border-r border-[#e5e7eb] px-4 py-3 text-xs font-semibold text-[#111827]"
          >
            <span>Course</span>
            <ChevronDown className="h-3.5 w-3.5 text-[#6b7280]" />
          </button>
          <div className="flex flex-1 items-center gap-2 px-4">
            <Search className="h-4 w-4 text-[#9ca3af]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by course, chapter, or section title"
              className="w-full py-3 text-xs text-[#111827] outline-none placeholder:text-[#9ca3af]"
            />
          </div>
        </div>

        {/* Filter Pills */}
        <div className="mt-4 flex flex-wrap gap-2">
          {[
            { id: 'all' as const, label: 'Access Status: All' },
            { id: 'unlocked' as const, label: 'Unlocked Only' },
            { id: 'locked' as const, label: 'Locked / Upgrade' },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setAccessFilter(f.id)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-medium transition ${
                accessFilter === f.id
                  ? 'border-[#2563eb] bg-[#eff6ff] text-[#2563eb]'
                  : 'border-[#e5e7eb] bg-white text-[#374151] hover:bg-[#f9fafb]'
              }`}
            >
              <span>{f.label}</span>
              <ChevronDown className="h-3 w-3" />
            </button>
          ))}
        </div>

        {/* 3-Column Catalog Grid */}
        <div className="mt-7 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((course) => {
            const unlocked = hasCourseAccess(course.id);
            const lessonCount = course.modules.reduce((acc, m) => acc + m.lessons.length, 0);
            const prog = getCourseProgress(course.id);

            return (
              <article
                key={course.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-[#e5e7eb] bg-white shadow-2xs transition hover:shadow-md"
              >
                <div className="relative aspect-video overflow-hidden bg-zinc-100">
                  <img
                    src={course.thumbnailUrl}
                    alt={course.title}
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute right-0 top-3 rounded-l-md bg-[#111827] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                    NEW
                  </span>
                  {!unlocked && (
                    <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/70 px-2.5 py-1 text-[10px] font-semibold text-white">
                      <Lock className="h-3 w-3" /> Locked
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <h3 className="text-base font-bold text-[#111827]">{course.title}</h3>
                  <p className="mt-1 text-xs text-[#6b7280]">{course.instructorName}</p>
                  <p className="mt-2 text-xs text-[#6b7280]">
                    {course.modules.length} sections • {lessonCount} lessons
                    {unlocked && prog.percent > 0 ? ` • ${prog.percent}% complete` : ''}
                  </p>

                  <div className="mt-auto pt-5">
                    {unlocked ? (
                      <Link
                        to={`/learn/${course.slug}`}
                        className="block w-full rounded-full bg-[#3b82f6] py-2.5 text-center text-xs font-semibold text-white transition hover:bg-[#2563eb]"
                      >
                        {prog.percent > 0 ? 'Continue learning' : 'Start learning'}
                      </Link>
                    ) : (
                      <Link
                        to={
                          course.id === 'course-present-father' ||
                          course.slug === 'the-present-father'
                            ? '/c/free-starter'
                            : '/c/alliance-gold'
                        }
                        className="block w-full rounded-full border border-[#e5e7eb] bg-[#f8fafc] py-2.5 text-center text-xs font-semibold text-[#111827] transition hover:bg-[#f1f5f9]"
                      >
                        Unlock via Offer
                      </Link>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </main>
    </div>
  );
}
