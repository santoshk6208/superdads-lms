import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  PlayCircle,
  Sparkles,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useLms } from '../context/LmsContext';
import type { EnrollmentTier } from '../types/lms';

export function CourseDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { courses, isEnrolled, addToCart } = useLms();

  const course = courses.find((c) => c.slug === slug);
  const [selectedTier, setSelectedTier] = useState<EnrollmentTier>('cohort');
  const [openModuleIds, setOpenModuleIds] = useState<string[]>(() =>
    course ? [course.modules[0]?.id ?? ''] : []
  );

  if (!course) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-20 text-center">
        <h1 className="font-editorial text-3xl font-semibold text-zinc-900">Course not found</h1>
        <Link to="/" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-amber-800">
          <ArrowLeft className="h-4 w-4" /> Back to catalog
        </Link>
      </main>
    );
  }

  const enrolled = isEnrolled(course.id);

  const toggleModule = (id: string) => {
    setOpenModuleIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleEnroll = () => {
    addToCart(course.id, selectedTier);
    navigate('/checkout');
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-600 hover:text-zinc-900"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Catalog
      </Link>

      <div className="mt-6 grid gap-10 lg:grid-cols-[1.45fr_1fr]">
        {/* Left Column: Course Overview & Syllabus */}
        <div>
          <span className="inline-block rounded-full bg-[#f3f0ea] px-3 py-1 text-xs font-semibold text-amber-900">
            {course.category} · {course.level}
          </span>
          <h1 className="font-editorial mt-3 text-3xl font-semibold tracking-tight text-zinc-900 sm:text-4xl">
            {course.title}
          </h1>
          <p className="mt-3 text-base leading-relaxed text-zinc-600">{course.subtitle}</p>

          <div className="mt-5 flex flex-wrap items-center gap-5 text-xs text-zinc-600">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-zinc-400" />
              {course.totalHours} hours total
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-zinc-400" />
              Next cohort: {course.nextCohortDate}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Users className="h-4 w-4 text-zinc-400" />
              {course.enrolledCount.toLocaleString()} enrolled
            </span>
          </div>

          <div className="mt-6 overflow-hidden rounded-2xl border border-[#e7e4dc] bg-white">
            <img
              src={course.coverImage}
              alt={course.title}
              className="aspect-[16/9] w-full object-cover"
            />
          </div>

          {/* Highlights */}
          <section className="mt-8 rounded-2xl border border-[#e7e4dc] bg-white p-6">
            <h2 className="font-editorial text-xl font-semibold text-zinc-900">
              What&apos;s included
            </h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {course.highlights.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm text-zinc-700">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* Syllabus Accordion */}
          <section className="mt-8">
            <h2 className="font-editorial text-2xl font-semibold text-zinc-900">
              Course Syllabus
            </h2>
            <div className="mt-4 space-y-3">
              {course.modules.map((mod) => {
                const isOpen = openModuleIds.includes(mod.id);
                return (
                  <div
                    key={mod.id}
                    className="overflow-hidden rounded-2xl border border-[#e7e4dc] bg-white"
                  >
                    <button
                      type="button"
                      onClick={() => toggleModule(mod.id)}
                      className="flex w-full items-center justify-between px-5 py-4 text-left hover:bg-[#faf9f6]"
                    >
                      <div>
                        <h3 className="text-sm font-semibold text-zinc-900">{mod.title}</h3>
                        <p className="mt-0.5 text-xs text-zinc-500">{mod.description}</p>
                      </div>
                      <ChevronDown
                        className={`h-4 w-4 text-zinc-500 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="border-t border-[#f3f0ea] divide-y divide-[#f3f0ea]">
                        {mod.lessons.map((lesson) => (
                          <div
                            key={lesson.id}
                            className="flex items-center justify-between px-5 py-3 text-sm"
                          >
                            <div className="flex items-center gap-3">
                              <PlayCircle className="h-4 w-4 text-amber-700" />
                              <span className="text-zinc-800">{lesson.title}</span>
                              {lesson.isFreePreview && (
                                <Link
                                  to={`/learn/${course.slug}?lesson=${lesson.id}`}
                                  className="rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 hover:bg-amber-100"
                                >
                                  Free Preview
                                </Link>
                              )}
                            </div>
                            <span className="text-xs text-zinc-500">
                              {lesson.durationMinutes} min
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Instructor */}
          <section className="mt-8 rounded-2xl border border-[#e7e4dc] bg-white p-6">
            <div className="flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-zinc-900 text-sm font-bold text-amber-50">
                {course.instructor.initials}
              </div>
              <div>
                <h3 className="text-sm font-semibold text-zinc-900">{course.instructor.name}</h3>
                <p className="text-xs text-zinc-500">{course.instructor.role}</p>
              </div>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-zinc-600">{course.instructor.bio}</p>
          </section>
        </div>

        {/* Right Column: Pricing & Enrollment Card */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-2xl border border-[#e7e4dc] bg-white p-6 shadow-xs">
            {enrolled ? (
              <div>
                <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
                  <CheckCircle2 className="h-4 w-4" />
                  You are enrolled
                </div>
                <h2 className="font-editorial mt-3 text-2xl font-semibold text-zinc-900">
                  Ready to continue
                </h2>
                <p className="mt-2 text-sm text-zinc-600">
                  All modules, transcripts, and studio lessons are unlocked in your workspace.
                </p>
                <Link
                  to={`/learn/${course.slug}`}
                  className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-800 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-900"
                >
                  <span>Open Lesson Player</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            ) : (
              <div>
                <h2 className="font-editorial text-2xl font-semibold text-zinc-900">
                  Choose your format
                </h2>
                <p className="mt-1 text-xs text-zinc-500">
                  Use code <code className="rounded bg-[#f3f0ea] px-1.5 py-0.5 font-semibold text-zinc-800">COHORT20</code> at checkout for 20% off.
                </p>

                <div className="mt-5 space-y-3">
                  <button
                    type="button"
                    onClick={() => setSelectedTier('cohort')}
                    className={`w-full rounded-xl border p-4 text-left transition ${
                      selectedTier === 'cohort'
                        ? 'border-amber-700 bg-amber-50/40 ring-1 ring-amber-700'
                        : 'border-[#e7e4dc] hover:border-zinc-400'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-zinc-900">
                        <Sparkles className="h-4 w-4 text-amber-700" />
                        Live Cohort + Self-Paced
                      </span>
                      <span className="text-lg font-bold text-zinc-900">${course.cohortPrice}</span>
                    </div>
                    <p className="mt-1.5 text-xs text-zinc-600">
                      Starts {course.nextCohortDate} · Only {course.cohortSeatsLeft} seats left.
                      Includes weekly live workshops &amp; peer review.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedTier('self_paced')}
                    className={`w-full rounded-xl border p-4 text-left transition ${
                      selectedTier === 'self_paced'
                        ? 'border-amber-700 bg-amber-50/40 ring-1 ring-amber-700'
                        : 'border-[#e7e4dc] hover:border-zinc-400'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-zinc-900">Self-Paced Access</span>
                      <span className="text-lg font-bold text-zinc-900">
                        ${course.selfPacedPrice}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs text-zinc-600">
                      Instant lifetime access to all recorded video lessons, code kits, and updates.
                    </p>
                  </button>
                </div>

                <button
                  type="button"
                  id="course-enroll-btn"
                  onClick={handleEnroll}
                  className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-amber-700 px-5 py-3.5 text-sm font-semibold text-white transition hover:bg-amber-800"
                >
                  <span>
                    Proceed to Checkout — $
                    {selectedTier === 'cohort' ? course.cohortPrice : course.selfPacedPrice}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                <ul className="mt-5 space-y-2 border-t border-[#f3f0ea] pt-4 text-xs text-zinc-600">
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-emerald-700" />
                    14-day no-questions-asked refund guarantee
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-emerald-700" />
                    Company expense invoice available at checkout
                  </li>
                </ul>
              </div>
            )}
          </div>
        </aside>
      </div>
    </main>
  );
}
