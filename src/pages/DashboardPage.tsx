import { ArrowRight, CheckCircle2, Flame, Heart, Lock, Play, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SdaHeader } from '../components/SdaHeader';
import { useSda } from '../context/SdaContext';

export function DashboardPage() {
  const {
    user,
    courses,
    offers,
    checkoutPages,
    hasCourseAccess,
    getCourseProgress,
    progress,
    toggleLessonComplete,
  } = useSda();

  const missionLessonId = 'les-pf-1';
  const missionDone = Boolean(progress[missionLessonId]?.completed);
  const initiationCourse = courses[0];
  const initiationProgress = initiationCourse ? getCourseProgress(initiationCourse.id) : null;

  return (
    <div className="min-h-screen bg-[#f5f5f7]">
      <SdaHeader sectionLabel="Member Main Dashboard" />

      <main className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6 sm:py-10">
        {/* Top Greeting & Streak */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-medium text-[#6e6e73]">SuperDads Alliance</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[#1d1d1f] sm:text-3xl">
              Good morning, {user.fullName.split(' ')[0]}
            </h1>
          </div>
          <div className="inline-flex items-center gap-2 self-start rounded-full border border-blue-200 bg-blue-50 px-4 py-1.5 text-xs font-semibold text-blue-700">
            <Flame className="h-3.5 w-3.5 text-orange-500" />
            <span>{user.streakDays}-Day Fatherhood Streak</span>
          </div>
        </div>

        {/* Today's Mission Card */}
        <section className="mt-6 flex flex-col justify-between gap-4 rounded-[24px] border border-[#e5e5ea] bg-white p-5 shadow-[0_2px_10px_rgba(0,0,0,0.02)] sm:flex-row sm:items-center sm:p-6">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
              <Heart className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-blue-600">Today&apos;s Mission</p>
              <h2 className="text-base font-semibold text-[#1d1d1f] sm:text-lg">
                The 5-Minute Connection Lab
              </h2>
              <p className="text-xs text-[#6e6e73]">
                Practice active emotional listening before bedtime
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => toggleLessonComplete(missionLessonId)}
            className={`inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold transition ${
              missionDone
                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                : 'bg-blue-600 text-white hover:bg-blue-700'
            }`}
          >
            {missionDone && <CheckCircle2 className="h-4 w-4" />}
            <span>{missionDone ? 'Completed' : 'Mark Complete'}</span>
          </button>
        </section>

        {/* Continue Watching + Live Circle Grid */}
        <section className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
          {initiationCourse && (
            <div className="flex flex-col overflow-hidden rounded-[26px] border border-[#e5e5ea] bg-white p-5 shadow-[0_2px_10px_rgba(0,0,0,0.02)] sm:flex-row sm:gap-6">
              <Link
                to={`/learn/${initiationCourse.slug}`}
                className="group relative aspect-video w-full shrink-0 overflow-hidden rounded-2xl bg-zinc-900 sm:w-64"
              >
                <img
                  src={initiationCourse.thumbnailUrl}
                  alt={initiationCourse.title}
                  className="h-full w-full object-cover opacity-90 transition duration-300 group-hover:scale-105"
                />
                <span className="absolute inset-0 flex items-center justify-center">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/95 text-[#1d1d1f] shadow-md">
                    <Play className="ml-0.5 h-5 w-5" />
                  </span>
                </span>
              </Link>

              <div className="mt-4 flex flex-1 flex-col justify-between sm:mt-0">
                <div>
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-600">
                    Continue Watching
                  </span>
                  <h3 className="mt-1 text-xl font-semibold text-[#1d1d1f]">
                    {initiationCourse.title}
                  </h3>
                  <p className="mt-1 text-xs text-[#6e6e73]">
                    {initiationCourse.modules[0]?.lessons[0]?.title}
                  </p>
                </div>

                <div className="mt-5">
                  <div className="flex justify-between text-xs text-[#6e6e73]">
                    <span>{initiationProgress?.percent ?? 0}% complete</span>
                    <span>
                      {initiationProgress?.completed ?? 0}/{initiationProgress?.total ?? 0} lessons
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#f5f5f7]">
                    <div
                      className="h-full rounded-full bg-blue-600 transition-all"
                      style={{ width: `${initiationProgress?.percent ?? 0}%` }}
                    />
                  </div>
                  <Link
                    to={`/learn/${initiationCourse.slug}`}
                    className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#1d1d1f] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-zinc-800"
                  >
                    <span>Resume Lesson</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          )}

          {/* Live Circle Card */}
          <div className="flex flex-col justify-between rounded-[26px] border border-[#e5e5ea] bg-white p-6 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600">
                <span className="h-2 w-2 rounded-full bg-blue-600" />
                Live Circle
              </span>
              <h3 className="mt-2 text-lg font-semibold text-[#1d1d1f]">
                Weekly Alliance Mastermind with Santosh
              </h3>
            </div>

            <div className="mt-6">
              <p className="text-3xl font-bold tracking-tight text-[#1d1d1f]">In 2 days</p>
              <p className="mt-1 text-xs text-[#6e6e73]">Sunday, 8:00 PM IST · Zoom Circle</p>
            </div>
          </div>
        </section>

        {/* Your Journeys */}
        <section className="mt-10">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[#1d1d1f]">Your Journeys</h2>
            <Link
              to="/c/alliance-gold"
              className="text-xs font-semibold text-blue-600 hover:text-blue-700"
            >
              Upgrade via Gold Offer →
            </Link>
          </div>

          <div className="mt-4 grid gap-6 md:grid-cols-3">
            {courses.map((course) => {
              const unlocked = hasCourseAccess(course.id);
              const prog = getCourseProgress(course.id);

              return (
                <article
                  key={course.id}
                  className="flex flex-col overflow-hidden rounded-[24px] border border-[#e5e5ea] bg-white transition hover:shadow-md"
                >
                  <div className="relative aspect-[16/10] overflow-hidden bg-zinc-100">
                    <img
                      src={course.thumbnailUrl}
                      alt={course.title}
                      className="h-full w-full object-cover"
                    />
                    <span
                      className={`absolute right-3 top-3 inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold ${
                        unlocked
                          ? 'bg-emerald-600 text-white'
                          : 'bg-black/70 text-white backdrop-blur-xs'
                      }`}
                    >
                      {unlocked ? (
                        <>
                          <CheckCircle2 className="h-3 w-3" /> Unlocked
                        </>
                      ) : (
                        <>
                          <Lock className="h-3 w-3" /> Locked
                        </>
                      )}
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col p-5">
                    <h3 className="text-base font-semibold text-[#1d1d1f]">{course.title}</h3>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#6e6e73]">
                      {course.subtitle}
                    </p>

                    <div className="mt-auto pt-5">
                      {unlocked ? (
                        <>
                          <div className="mb-3 flex justify-between text-[11px] text-[#6e6e73]">
                            <span>{prog.percent}% Complete</span>
                            <span>
                              {prog.completed}/{prog.total}
                            </span>
                          </div>
                          <Link
                            to={`/learn/${course.slug}`}
                            className="flex w-full items-center justify-center gap-1.5 rounded-full bg-[#1d1d1f] px-4 py-2.5 text-xs font-semibold text-white hover:bg-zinc-800"
                          >
                            <span>Open Player</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </>
                      ) : (
                        <Link
                          to={
                            course.id === 'course-present-father'
                              ? '/c/free-starter'
                              : '/c/alliance-gold'
                          }
                          className="flex w-full items-center justify-center gap-1.5 rounded-full border border-[#e5e5ea] bg-[#f5f5f7] px-4 py-2.5 text-xs font-semibold text-[#1d1d1f] hover:bg-zinc-200/70"
                        >
                          <Sparkles className="h-3.5 w-3.5 text-blue-600" />
                          <span>
                            {course.id === 'course-present-father'
                              ? 'Claim Free Offer'
                              : 'Unlock via Offer'}
                          </span>
                        </Link>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        {/* Active Offers / Checkout Pages */}
        <section className="mt-10">
          <h2 className="text-lg font-semibold text-[#1d1d1f]">Active Checkout Pages</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {checkoutPages.map((cp) => {
              const offer = offers.find((o) => o.id === cp.offerId);
              return (
                <Link
                  key={cp.id}
                  to={`/c/${cp.slug}`}
                  className="flex items-center justify-between rounded-[22px] border border-[#e5e5ea] bg-white p-5 transition hover:border-blue-300"
                >
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-600">
                      /c/{cp.slug} · {offer?.isFree ? 'Free Offer' : 'Paid + EMI Plans'}
                    </span>
                    <p className="mt-1 text-sm font-semibold text-[#1d1d1f]">{cp.headline}</p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#6e6e73]" />
                </Link>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
