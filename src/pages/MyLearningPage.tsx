import { ArrowRight, BookOpen, Calendar, CheckCircle2, PlayCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLms } from '../context/LmsContext';

export function MyLearningPage() {
  const { courses, enrollments, profile, getCourseProgress } = useLms();

  const enrolledItems = enrollments
    .map((enrollment) => {
      const course = courses.find((c) => c.id === enrollment.courseId);
      if (!course) return null;
      return { enrollment, course, progress: getCourseProgress(course.id) };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  return (
    <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-amber-800">
            Student Workspace
          </p>
          <h1 className="font-editorial mt-1 text-3xl font-semibold text-zinc-900 sm:text-4xl">
            Welcome back, {profile.name.split(' ')[0]}
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Pick up right where you left off across your enrolled courses and cohorts.
          </p>
        </div>
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-full border border-[#e7e4dc] bg-white px-4 py-2 text-xs font-semibold text-zinc-800 hover:border-zinc-400"
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span>Browse More Courses</span>
        </Link>
      </div>

      {enrolledItems.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-[#e7e4dc] bg-white p-12 text-center">
          <h2 className="font-editorial text-2xl font-semibold text-zinc-900">
            No active enrollments yet
          </h2>
          <p className="mt-2 text-sm text-zinc-600">
            Explore the catalog to join an upcoming cohort or start a self-paced course.
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-zinc-900 px-6 py-3 text-sm font-semibold text-white hover:bg-zinc-800"
          >
            <span>View Course Catalog</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {enrolledItems.map(({ enrollment, course, progress }) => (
            <article
              key={enrollment.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-[#e7e4dc] bg-white"
            >
              <div className="flex flex-col sm:flex-row">
                <img
                  src={course.coverImage}
                  alt={course.title}
                  className="h-44 w-full object-cover sm:h-auto sm:w-44"
                />
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-[#f3f0ea] px-2.5 py-0.5 text-[11px] font-semibold text-zinc-700">
                      {enrollment.tier === 'cohort' ? 'Live Cohort' : 'Self-Paced'}
                    </span>
                    {progress.percent === 100 && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Completed
                      </span>
                    )}
                  </div>

                  <h2 className="font-editorial mt-2.5 text-xl font-semibold text-zinc-900">
                    {course.title}
                  </h2>

                  {enrollment.cohortLabel && (
                    <p className="mt-1.5 inline-flex items-center gap-1.5 text-xs text-amber-800">
                      <Calendar className="h-3.5 w-3.5" />
                      {enrollment.cohortLabel}
                    </p>
                  )}

                  <div className="mt-4">
                    <div className="flex justify-between text-xs text-zinc-600">
                      <span>
                        {progress.completed} of {progress.total} lessons complete
                      </span>
                      <span className="font-semibold text-zinc-900">{progress.percent}%</span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#f3f0ea]">
                      <div
                        className="h-full rounded-full bg-emerald-700 transition-all duration-300"
                        style={{ width: `${progress.percent}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-5">
                    <Link
                      to={`/learn/${course.slug}`}
                      className="inline-flex items-center gap-2 rounded-xl bg-zinc-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-zinc-800"
                    >
                      <PlayCircle className="h-4 w-4" />
                      <span>{progress.completed > 0 ? 'Resume Learning' : 'Start Course'}</span>
                    </Link>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
