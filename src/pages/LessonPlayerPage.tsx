import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Circle,
  Lock,
  Pause,
  Play,
  Sparkles,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useLms } from '../context/LmsContext';

export function LessonPlayerPage() {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    courses,
    isEnrolled,
    getEnrollment,
    toggleLessonComplete,
    setLastAccessedLesson,
    getCourseProgress,
  } = useLms();

  const course = courses.find((c) => c.slug === slug);
  const enrolled = course ? isEnrolled(course.id) : false;
  const enrollment = course ? getEnrollment(course.id) : undefined;

  const allLessons = useMemo(
    () => (course ? course.modules.flatMap((m) => m.lessons) : []),
    [course]
  );

  const requestedLessonId = searchParams.get('lesson');
  const activeLesson =
    allLessons.find((l) => l.id === requestedLessonId) ??
    allLessons.find((l) => l.id === enrollment?.lastAccessedLessonId) ??
    allLessons[0];

  const [activeTab, setActiveTab] = useState<'takeaways' | 'transcript'>('takeaways');
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSeconds, setPlaybackSeconds] = useState(0);
  const [speed, setSpeed] = useState<'1x' | '1.25x' | '1.5x'>('1x');

  useEffect(() => {
    setIsPlaying(false);
    setPlaybackSeconds(0);
    if (course && activeLesson && enrolled) {
      setLastAccessedLesson(course.id, activeLesson.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeLesson?.id]);

  useEffect(() => {
    if (!isPlaying || !activeLesson) return;
    const totalSec = activeLesson.durationMinutes * 60;
    const timer = window.setInterval(() => {
      setPlaybackSeconds((prev) => {
        if (prev + 1 >= totalSec) {
          setIsPlaying(false);
          return totalSec;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isPlaying, activeLesson]);

  if (!course || !activeLesson) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-20 text-center">
        <h1 className="font-editorial text-3xl font-semibold text-zinc-900">Lesson not found</h1>
        <Link to="/" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-amber-800">
          <ArrowLeft className="h-4 w-4" /> Back to catalog
        </Link>
      </main>
    );
  }

  const canAccessLesson = enrolled || Boolean(activeLesson.isFreePreview);
  const currentIndex = allLessons.findIndex((l) => l.id === activeLesson.id);
  const nextLesson = currentIndex >= 0 ? allLessons[currentIndex + 1] : undefined;
  const isCompleted = enrollment?.completedLessonIds.includes(activeLesson.id) ?? false;
  const progress = getCourseProgress(course.id);

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const selectLesson = (lessonId: string) => {
    setSearchParams({ lesson: lessonId });
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e7e4dc] pb-4">
        <div className="flex items-center gap-3">
          <Link
            to={enrolled ? '/my-learning' : `/courses/${course.slug}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#e7e4dc] bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 hover:border-zinc-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{enrolled ? 'My Learning' : 'Course Overview'}</span>
          </Link>
          <span className="text-sm font-semibold text-zinc-900">{course.title}</span>
        </div>

        {enrolled && (
          <div className="flex items-center gap-3 text-xs">
            <span className="text-zinc-600">
              {progress.completed}/{progress.total} completed
            </span>
            <div className="h-2 w-28 overflow-hidden rounded-full bg-[#e7e4dc]">
              <div
                className="h-full rounded-full bg-emerald-700 transition-all"
                style={{ width: `${progress.percent}%` }}
              />
            </div>
            <span className="font-semibold text-zinc-900">{progress.percent}%</span>
          </div>
        )}
      </div>

      {/* Main Workspace */}
      <div className="mt-6 grid gap-8 lg:grid-cols-[1.65fr_1fr]">
        {/* Player + Notes */}
        <div>
          {canAccessLesson ? (
            <div className="overflow-hidden rounded-2xl border border-[#e7e4dc] bg-zinc-950 text-white shadow-sm">
              <div className="relative flex aspect-[16/9] flex-col justify-between bg-gradient-to-br from-zinc-900 via-zinc-950 to-stone-900 p-6 sm:p-8">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-amber-200">
                    {activeLesson.type} · {activeLesson.durationMinutes} min
                  </span>
                  {!enrolled && (
                    <span className="rounded-full bg-amber-600/90 px-3 py-1 text-[11px] font-semibold text-white">
                      Free Preview
                    </span>
                  )}
                </div>

                <div className="my-auto text-center">
                  <button
                    type="button"
                    onClick={() => setIsPlaying((p) => !p)}
                    aria-label={isPlaying ? 'Pause lesson' : 'Play lesson'}
                    className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-amber-600 text-white shadow-lg transition hover:scale-105 hover:bg-amber-500"
                  >
                    {isPlaying ? <Pause className="h-7 w-7" /> : <Play className="ml-0.5 h-7 w-7" />}
                  </button>
                  <p className="font-editorial mt-4 text-xl font-medium text-zinc-100 sm:text-2xl">
                    {activeLesson.title}
                  </p>
                  <p className="mt-1 text-xs text-zinc-400">
                    {course.instructor.name} · {course.instructor.role}
                  </p>
                </div>

                {/* Scrubber Controls */}
                <div className="space-y-2">
                  <input
                    type="range"
                    aria-label="Lesson progress"
                    min={0}
                    max={activeLesson.durationMinutes * 60}
                    value={playbackSeconds}
                    onChange={(e) => setPlaybackSeconds(Number(e.target.value))}
                    className="h-1.5 w-full cursor-pointer accent-amber-500"
                  />
                  <div className="flex items-center justify-between text-xs text-zinc-400">
                    <span>
                      {formatTime(playbackSeconds)} / {activeLesson.durationMinutes}:00
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setSpeed((s) => (s === '1x' ? '1.25x' : s === '1.25x' ? '1.5x' : '1x'))
                      }
                      className="rounded bg-white/10 px-2 py-0.5 font-semibold text-zinc-200 hover:bg-white/20"
                    >
                      {speed}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex aspect-[16/9] flex-col items-center justify-center rounded-2xl border border-[#e7e4dc] bg-[#f3f0ea] p-8 text-center">
              <Lock className="h-9 w-9 text-amber-800" />
              <h2 className="font-editorial mt-3 text-2xl font-semibold text-zinc-900">
                Enroll to unlock this lesson
              </h2>
              <p className="mt-1.5 max-w-md text-sm text-zinc-600">
                This lesson is part of the full curriculum. Enroll to unlock all modules,
                workshops, and cohort sessions.
              </p>
              <Link
                to={`/courses/${course.slug}`}
                className="mt-5 inline-flex items-center gap-2 rounded-full bg-amber-700 px-6 py-2.5 text-sm font-semibold text-white hover:bg-amber-800"
              >
                <span>View Enrollment Options</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          )}

          {/* Lesson Header & Actions */}
          <div className="mt-6 flex flex-col gap-4 border-b border-[#e7e4dc] pb-6 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h1 className="font-editorial text-2xl font-semibold text-zinc-900 sm:text-3xl">
                {activeLesson.title}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-zinc-600">{activeLesson.summary}</p>
            </div>

            {enrolled && (
              <div className="flex shrink-0 items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => toggleLessonComplete(course.id, activeLesson.id)}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
                    isCompleted
                      ? 'bg-emerald-800 text-white hover:bg-emerald-900'
                      : 'border border-[#e7e4dc] bg-white text-zinc-800 hover:border-zinc-400'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>{isCompleted ? 'Completed' : 'Mark Complete'}</span>
                </button>
                {nextLesson && (
                  <button
                    type="button"
                    onClick={() => selectLesson(nextLesson.id)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-zinc-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-zinc-800"
                  >
                    <span>Next</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Takeaways / Transcript Tabs */}
          <div className="mt-6">
            <div className="flex gap-4 border-b border-[#e7e4dc]">
              {[
                { id: 'takeaways' as const, label: 'Key Takeaways', icon: Sparkles },
                { id: 'transcript' as const, label: 'Lesson Transcript', icon: BookOpen },
              ].map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 border-b-2 pb-3 text-xs font-semibold transition ${
                      active
                        ? 'border-amber-700 text-zinc-900'
                        : 'border-transparent text-zinc-500 hover:text-zinc-800'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-5 rounded-2xl border border-[#e7e4dc] bg-white p-6">
              {activeTab === 'takeaways' ? (
                <ul className="space-y-3">
                  {activeLesson.keyTakeaways.map((point) => (
                    <li key={point} className="flex items-start gap-2.5 text-sm text-zinc-700">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm leading-relaxed text-zinc-700">{activeLesson.transcript}</p>
              )}
            </div>
          </div>
        </div>

        {/* Right Sidebar: Curriculum */}
        <aside className="rounded-2xl border border-[#e7e4dc] bg-white p-5 lg:self-start">
          <h2 className="font-editorial text-lg font-semibold text-zinc-900">Curriculum</h2>
          <div className="mt-4 space-y-5">
            {course.modules.map((mod) => (
              <div key={mod.id}>
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  {mod.title}
                </p>
                <div className="mt-2 space-y-1.5">
                  {mod.lessons.map((lesson) => {
                    const current = lesson.id === activeLesson.id;
                    const done = enrollment?.completedLessonIds.includes(lesson.id);
                    const locked = !enrolled && !lesson.isFreePreview;

                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        onClick={() => selectLesson(lesson.id)}
                        className={`flex w-full items-start justify-between gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs transition ${
                          current
                            ? 'bg-amber-50 font-semibold text-amber-950 ring-1 ring-amber-700/30'
                            : 'text-zinc-700 hover:bg-[#faf9f6]'
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          {locked ? (
                            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-400" />
                          ) : done ? (
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" />
                          ) : (
                            <Circle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-400" />
                          )}
                          <span>{lesson.title}</span>
                        </div>
                        <span className="shrink-0 text-[11px] text-zinc-400">
                          {lesson.durationMinutes}m
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </main>
  );
}
