import { ArrowLeft, BookOpen, ChevronLeft, ChevronRight, Lock, ZoomIn, ZoomOut } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { SdaHeader } from '../components/SdaHeader';
import { useSda } from '../context/SdaContext';

export function FlipbookResourcesPage() {
  const { user, courses, flipbooks, hasCourseAccess } = useSda();
  const [selectedId, setSelectedId] = useState(flipbooks[0]?.id ?? '');
  const [pageIdx, setPageIdx] = useState(0);
  const [zoomed, setZoomed] = useState(false);

  const activeBook = flipbooks.find((f) => f.id === selectedId) ?? flipbooks[0];
  const course = courses.find((c) => c.id === activeBook?.courseId);
  const unlocked = course ? hasCourseAccess(course.id) : false;

  if (!activeBook) return null;

  const leftPage = activeBook.pages[pageIdx];
  const rightPage = activeBook.pages[pageIdx + 1];

  const handleSelectBook = (id: string) => {
    setSelectedId(id);
    setPageIdx(0);
  };

  return (
    <div className="min-h-screen bg-[#f5f5f7]">
      <SdaHeader sectionLabel="Resources · Interactive Flipbook Reader" />

      <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6e6e73] hover:text-[#1d1d1f]"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back to Dashboard
            </Link>
            <h1 className="mt-2 text-2xl font-semibold text-[#1d1d1f]">
              Field Manuals &amp; Flipbooks
            </h1>
            <p className="text-xs text-[#6e6e73]">
              In-browser flipbook reader (downloads &amp; raw PDF export disabled).
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {flipbooks.map((fb) => (
              <button
                key={fb.id}
                type="button"
                onClick={() => handleSelectBook(fb.id)}
                className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
                  fb.id === activeBook.id
                    ? 'bg-[#1d1d1f] text-white'
                    : 'border border-[#e5e5ea] bg-white text-[#1d1d1f] hover:bg-zinc-100'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>{fb.title}</span>
              </button>
            ))}
          </div>
        </div>

        {!unlocked ? (
          <div className="mt-8 rounded-[26px] border border-[#e5e5ea] bg-white p-12 text-center">
            <Lock className="mx-auto h-9 w-9 text-blue-600" />
            <h2 className="mt-3 text-xl font-semibold text-[#1d1d1f]">
              Unlock {course?.title} to read this Flipbook
            </h2>
            <p className="mt-1.5 text-xs text-[#6e6e73]">
              Resources are protected and available exclusively to enrolled members.
            </p>
            <Link
              to={course?.id === 'course-present-father' ? '/c/free-starter' : '/c/alliance-gold'}
              className="mt-5 inline-flex items-center rounded-full bg-blue-600 px-6 py-2.5 text-xs font-semibold text-white hover:bg-blue-700"
            >
              Unlock via Offer
            </Link>
          </div>
        ) : (
          <section
            onContextMenu={(e) => e.preventDefault()}
            className="mt-6 select-none rounded-[28px] border border-[#e5e5ea] bg-[#e9e9ee] p-4 sm:p-8"
          >
            {/* Flipbook Toolbar */}
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-semibold text-[#1d1d1f]">
                {activeBook.title} · Page {pageIdx + 1}
                {rightPage ? `–${pageIdx + 2}` : ''} of {activeBook.pages.length}
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setZoomed((z) => !z)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1d1d1f] shadow-2xs"
                >
                  {zoomed ? <ZoomOut className="h-3.5 w-3.5" /> : <ZoomIn className="h-3.5 w-3.5" />}
                  <span>{zoomed ? '100%' : 'Zoom'}</span>
                </button>
              </div>
            </div>

            {/* Two-Page Book Spread */}
            <div
              className={`relative mx-auto grid gap-1 overflow-hidden rounded-2xl bg-[#d6d6dc] p-1 shadow-xl transition-transform ${
                zoomed ? 'max-w-5xl scale-[1.02]' : 'max-w-4xl'
              } md:grid-cols-2`}
            >
              {[leftPage, rightPage].map((pg, idx) =>
                pg ? (
                  <article
                    key={pg.pageNumber}
                    className="relative flex min-h-[380px] flex-col justify-between rounded-xl bg-[#fffdf9] p-7 sm:p-9"
                  >
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-widest text-blue-600">
                        Page {pg.pageNumber}
                      </p>
                      <h2 className="mt-2 text-xl font-semibold text-[#1d1d1f]">{pg.heading}</h2>
                      <p className="mt-4 text-sm leading-relaxed text-[#424245]">{pg.body}</p>
                      {pg.callout && (
                        <div className="mt-6 rounded-xl border border-blue-100 bg-blue-50/60 p-4 text-xs font-medium text-blue-900">
                          {pg.callout}
                        </div>
                      )}
                    </div>

                    <div className="mt-8 flex items-center justify-between border-t border-zinc-100 pt-3 text-[10px] text-zinc-400">
                      <span>SuperDads Alliance · Protected Reader</span>
                      <span className="font-mono">
                        {user.email} · #{user.id.slice(0, 6)}
                      </span>
                    </div>
                  </article>
                ) : (
                  <div
                    key={`empty-${idx}`}
                    className="hidden min-h-[380px] items-center justify-center rounded-xl bg-[#faf8f4] text-xs text-zinc-400 md:flex"
                  >
                    End of Manual
                  </div>
                )
              )}
            </div>

            {/* Page Turn Controls */}
            <div className="mt-6 flex items-center justify-center gap-4">
              <button
                type="button"
                disabled={pageIdx === 0}
                onClick={() => setPageIdx((i) => Math.max(0, i - 2))}
                className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#1d1d1f] shadow-2xs disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Previous Spread</span>
              </button>
              <button
                type="button"
                disabled={pageIdx + 2 >= activeBook.pages.length}
                onClick={() =>
                  setPageIdx((i) => (i + 2 < activeBook.pages.length ? i + 2 : i))
                }
                className="inline-flex items-center gap-1.5 rounded-full bg-[#1d1d1f] px-4 py-2 text-xs font-semibold text-white shadow-2xs disabled:opacity-40"
              >
                <span>Next Spread</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
