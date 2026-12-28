import { ArrowRight, Calendar, CheckCircle2, Clock, Star, Users } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLms } from '../context/LmsContext';
import type { CourseCategory } from '../types/lms';

const CATEGORIES: Array<'All' | CourseCategory> = [
  'All',
  'Engineering',
  'AI Systems',
  'Product Design',
];

export function CatalogPage() {
  const { courses, isEnrolled, addToCart, cart } = useLms();
  const [selectedCategory, setSelectedCategory] = useState<'All' | CourseCategory>('All');
  const navigate = useNavigate();

  const filtered =
    selectedCategory === 'All'
      ? courses
      : courses.filter((c) => c.category === selectedCategory);

  const handleQuickEnroll = (courseId: string) => {
    addToCart(courseId, 'cohort');
    navigate('/checkout');
  };

  return (
    <main>
      {/* Editorial Hero */}
      <section className="border-b border-[#e7e4dc] bg-[#f3f0ea]/45">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-amber-800">
              Winter 2027 Cohorts Open
            </p>
            <h1 className="font-editorial mt-3 text-4xl font-semibold tracking-tight text-zinc-900 sm:text-5xl sm:leading-[1.12]">
              Crafted courses for builders shipping real software.
            </h1>
            <p className="mt-4 text-base leading-relaxed text-zinc-600 sm:text-lg">
              Learn through structured video modules, live cohort critiques, and production
              blueprints. Start self-paced today or join the next live cohort.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a
                href="#catalog"
                className="inline-flex items-center gap-2 rounded-full bg-zinc-900 px-6 py-3 text-sm font-semibold text-white transition hover:bg-zinc-800"
              >
                <span>Browse Courses</span>
                <ArrowRight className="h-4 w-4" />
              </a>
              <Link
                to="/my-learning"
                className="inline-flex items-center gap-2 rounded-full border border-[#d6d2c7] bg-white px-6 py-3 text-sm font-semibold text-zinc-800 transition hover:border-zinc-400"
              >
                Continue Learning
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Catalog Section */}
      <section id="catalog" className="mx-auto max-w-6xl px-4 pt-12 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-editorial text-2xl font-semibold text-zinc-900 sm:text-3xl">
              Course &amp; Cohort Catalog
            </h2>
            <p className="mt-1 text-sm text-zinc-600">
              Choose Self-Paced access or reserve a seat in an instructor-led cohort.
            </p>
          </div>

          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Course categories">
            {CATEGORIES.map((category) => {
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setSelectedCategory(category)}
                  className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-zinc-900 text-white'
                      : 'border border-[#e7e4dc] bg-white text-zinc-600 hover:border-zinc-400 hover:text-zinc-900'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-8 grid gap-7 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((course) => {
            const enrolled = isEnrolled(course.id);
            const inCart = cart.some((item) => item.courseId === course.id);
            const lessonCount = course.modules.reduce((acc, m) => acc + m.lessons.length, 0);

            return (
              <article
                key={course.id}
                className="flex flex-col overflow-hidden rounded-2xl border border-[#e7e4dc] bg-white transition-all hover:border-zinc-300 hover:shadow-md"
              >
                <Link to={`/courses/${course.slug}`} className="group relative block aspect-[16/10] overflow-hidden bg-zinc-100">
                  <img
                    src={course.coverImage}
                    alt={course.title}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <span className="absolute left-3.5 top-3.5 rounded-full bg-white/95 px-3 py-1 text-[11px] font-semibold text-zinc-800 shadow-xs">
                    {course.category}
                  </span>
                  {enrolled && (
                    <span className="absolute right-3.5 top-3.5 inline-flex items-center gap-1 rounded-full bg-emerald-800 px-3 py-1 text-[11px] font-semibold text-white">
                      <CheckCircle2 className="h-3 w-3" />
                      Enrolled
                    </span>
                  )}
                </Link>

                <div className="flex flex-1 flex-col p-6">
                  <div className="flex items-center justify-between text-xs text-zinc-500">
                    <span className="inline-flex items-center gap-1 font-medium text-amber-800">
                      <Calendar className="h-3.5 w-3.5" />
                      Next cohort: {course.nextCohortDate}
                    </span>
                    <span className="inline-flex items-center gap-1 font-medium text-zinc-700">
                      <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                      {course.rating}
                    </span>
                  </div>

                  <Link to={`/courses/${course.slug}`} className="mt-2.5 block">
                    <h3 className="font-editorial text-xl font-semibold leading-snug text-zinc-900 hover:text-amber-800 transition-colors">
                      {course.title}
                    </h3>
                  </Link>
                  <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-zinc-600">
                    {course.subtitle}
                  </p>

                  <div className="mt-4 flex items-center gap-4 border-t border-[#f3f0ea] pt-4 text-xs text-zinc-500">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {course.totalHours}h · {lessonCount} lessons
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" />
                      {course.enrolledCount.toLocaleString()} learners
                    </span>
                  </div>

                  <div className="mt-auto pt-5">
                    <div className="flex items-baseline justify-between">
                      <div>
                        <span className="text-xs text-zinc-500">From </span>
                        <span className="text-lg font-bold text-zinc-900">
                          ${course.selfPacedPrice}
                        </span>
                        <span className="ml-1.5 text-xs text-zinc-500">
                          / ${course.cohortPrice} cohort
                        </span>
                      </div>
                    </div>

                    <div className="mt-4 flex gap-2.5">
                      {enrolled ? (
                        <Link
                          to={`/learn/${course.slug}`}
                          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-emerald-900"
                        >
                          <span>Continue Learning</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      ) : (
                        <>
                          <Link
                            to={`/courses/${course.slug}`}
                            className="flex-1 rounded-xl border border-[#e7e4dc] bg-[#faf9f6] px-3 py-2.5 text-center text-xs font-semibold text-zinc-800 transition hover:border-zinc-400"
                          >
                            View Syllabus
                          </Link>
                          <button
                            type="button"
                            onClick={() =>
                              inCart ? navigate('/checkout') : handleQuickEnroll(course.id)
                            }
                            className="flex-1 rounded-xl bg-amber-700 px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-amber-800"
                          >
                            {inCart ? 'In Checkout' : 'Enroll Now'}
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
}
