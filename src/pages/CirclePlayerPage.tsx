import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Circle,
  Clock,
  Compass,
  ExternalLink,
  FileText,
  Lock,
  MessageSquare,
  Paperclip,
  Send,
  Share2,
  Trophy,
  User as UserIcon,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ProtectedAudioPlayer } from '../components/ProtectedAudioPlayer';
import { ProtectedVimeoPlayer } from '../components/ProtectedVimeoPlayer';
import { SdaHeader } from '../components/SdaHeader';
import { useSda } from '../context/SdaContext';
import { resolveLessonDrip } from '../lib/dripResolver';

function extractYouTubeId(input?: string): string {
  if (!input) return '';
  const trimmed = input.trim();
  const match = trimmed.match(/(?:v=|youtu\.be\/|embed\/)([A-Za-z0-9_-]{6,})/);
  return match ? match[1] : trimmed;
}

export function CirclePlayerPage() {
  const { slug } = useParams<{ slug: string }>();
  const {
    user,
    courses,
    enrollments,
    hasCourseAccess,
    getCourseProgress,
    progress,
    toggleLessonComplete,
    assignments,
    submitAssignment,
    certificates,
  } = useSda();

  const course = courses.find((c) => c.slug === slug) ?? courses[0];
  const unlocked = course ? hasCourseAccess(course.id) : false;

  const allLessons = useMemo(
    () => (course ? course.modules.flatMap((m) => m.lessons) : []),
    [course]
  );

  const [selectedLessonId, setSelectedLessonId] = useState<string>(
    () => allLessons[0]?.id ?? ''
  );
  const [assignmentText, setAssignmentText] = useState('');

  const activeLesson = allLessons.find((l) => l.id === selectedLessonId) ?? allLessons[0];

  if (!course || !activeLesson) {
    return null;
  }

  const activeModIdx = course.modules.findIndex((m) => m.id === activeLesson.moduleId);
  const activeMod = activeModIdx >= 0 ? course.modules[activeModIdx] : course.modules[0];
  const prevMod = activeModIdx > 0 ? course.modules[activeModIdx - 1] : undefined;
  const courseEnrollment = enrollments.find((en) => en.courseId === course.id);
  const dripDecision = activeMod
    ? resolveLessonDrip({
        lesson: activeLesson,
        module: activeMod,
        previousModule: prevMod,
        progress,
        dripAnchorAt: courseEnrollment?.dripAnchorAt,
        userRole: user.role,
      })
    : { released: true, reasonCode: 'IMMEDIATE' as const };
  const isDripLocked = !dripDecision.released;
  const canWatch = (unlocked || activeLesson.isPreview) && !isDripLocked;
  const currentIdx = allLessons.findIndex((l) => l.id === activeLesson.id);
  const nextLesson = currentIdx >= 0 ? allLessons[currentIdx + 1] : undefined;
  const isCompleted = Boolean(progress[activeLesson.id]?.completed);
  const courseProg = getCourseProgress(course.id);
  const existingAssignment = assignments[activeLesson.id];
  const courseCert = certificates.find((c) => c.courseId === course.id);

  const handleMarkCompleteAndNext = () => {
    if (!isCompleted) {
      toggleLessonComplete(activeLesson.id);
    }
    if (nextLesson) {
      setSelectedLessonId(nextLesson.id);
    }
  };

  const handleAssignmentSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!assignmentText.trim()) return;
    submitAssignment(activeLesson.id, assignmentText);
    setAssignmentText('');
  };

  return (
    <div className="min-h-screen bg-[#f5f5f7]">
      <SdaHeader sectionLabel={course.title} />

      <div className="mx-auto grid max-w-[1360px] gap-6 px-4 py-6 lg:grid-cols-[230px_1fr_300px] lg:px-6">
        {/* Left Sidebar: Circle-Style Spaces */}
        <aside className="rounded-[24px] border border-[#e5e5ea] bg-white p-4 lg:self-start">
          <p className="px-2.5 text-[11px] font-semibold uppercase tracking-wider text-[#6e6e73]">
            Spaces
          </p>
          <nav className="mt-2.5 space-y-1 text-xs font-medium">
            <Link
              to="/"
              className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-[#6e6e73] hover:bg-[#f5f5f7] hover:text-[#1d1d1f]"
            >
              <Compass className="h-3.5 w-3.5" />
              <span># My Journeys</span>
            </Link>
            {courses.map((c) => {
              const active = c.id === course.id;
              return (
                <Link
                  key={c.id}
                  to={`/learn/${c.slug}`}
                  className={`flex items-center justify-between rounded-xl px-2.5 py-2 transition ${
                    active
                      ? 'bg-[#f5f5f7] font-semibold text-[#1d1d1f] shadow-2xs'
                      : 'text-[#6e6e73] hover:bg-[#f5f5f7] hover:text-[#1d1d1f]'
                  }`}
                >
                  <span className="truncate"># {c.title}</span>
                  {!hasCourseAccess(c.id) && <Lock className="h-3 w-3 shrink-0 text-zinc-400" />}
                </Link>
              );
            })}
            <Link
              to={`/resources?course=${course.id}`}
              className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-[#6e6e73] hover:bg-[#f5f5f7] hover:text-[#1d1d1f]"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span># Resources (Flipbooks)</span>
            </Link>
            <Link
              to="/community"
              className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-[#6e6e73] hover:bg-[#f5f5f7] hover:text-[#1d1d1f]"
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span># Community &amp; Events</span>
            </Link>
            <Link
              to="/affiliates"
              className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-[#6e6e73] hover:bg-[#f5f5f7] hover:text-[#1d1d1f]"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span># Family Mirror</span>
            </Link>
            <Link
              to="/leaderboard"
              className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-[#6e6e73] hover:bg-[#f5f5f7] hover:text-[#1d1d1f]"
            >
              <Trophy className="h-3.5 w-3.5" />
              <span># Leaderboard</span>
            </Link>
            <Link
              to="/account"
              className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-[#6e6e73] hover:bg-[#f5f5f7] hover:text-[#1d1d1f]"
            >
              <UserIcon className="h-3.5 w-3.5" />
              <span># Account</span>
            </Link>
          </nav>

          <div className="mt-8 rounded-2xl bg-[#f5f5f7] p-3">
            <p className="text-xs font-semibold text-[#1d1d1f]">{user.fullName}</p>
            <p className="text-[11px] text-[#6e6e73]">{user.points} pts · {user.streakDays}d streak</p>
          </div>
        </aside>

        {/* Center: Protected Vimeo Player + Lesson Controls */}
        <section className="space-y-5">
          {courseCert && (
            <div
              className={`flex flex-wrap items-center justify-between gap-3 rounded-[22px] border p-4 text-xs ${
                courseCert.status === 'revoked'
                  ? 'border-rose-200 bg-rose-50 text-rose-950'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-950'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Award
                  className={`h-5 w-5 ${
                    courseCert.status === 'revoked' ? 'text-rose-600' : 'text-emerald-700'
                  }`}
                />
                <div>
                  <p className="font-semibold">
                    {courseCert.status === 'revoked'
                      ? `Certificate Revoked: ${courseCert.courseTitle}`
                      : `Certificate Earned: ${courseCert.courseTitle}`}
                  </p>
                  <p className="font-mono text-[11px]">
                    ID: {courseCert.certificateCode} · Issued to {courseCert.recipientName}
                    {courseCert.status === 'revoked' && courseCert.revokedReason
                      ? ` · Reason: ${courseCert.revokedReason}`
                      : ''}
                  </p>
                </div>
              </div>
            </div>
          )}

          {canWatch ? (
            activeLesson.mediaType === 'audio' ? (
              <ProtectedAudioPlayer
                title={activeLesson.title}
                s3AudioKey={activeLesson.s3AudioKey ?? activeLesson.mediaUrl ?? 'audio/lesson.mp3'}
                durationSeconds={activeLesson.durationSeconds}
                watermarkEmail={user.email}
                watermarkUserId={user.id}
              />
            ) : activeLesson.mediaType === 'youtube' ? (
              <div className="aspect-video w-full overflow-hidden rounded-[22px] border border-[#e5e5ea] bg-black">
                <iframe
                  title={activeLesson.title}
                  src={`https://www.youtube.com/embed/${extractYouTubeId(activeLesson.mediaUrl)}?rel=0`}
                  className="h-full w-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              </div>
            ) : activeLesson.mediaType === 'aws_video' ? (
              <div
                onContextMenu={(e) => e.preventDefault()}
                className="aspect-video w-full overflow-hidden rounded-[22px] border border-[#e5e5ea] bg-black"
              >
                <video
                  controls
                  controlsList="nodownload"
                  src={activeLesson.mediaUrl}
                  onEnded={handleMarkCompleteAndNext}
                  className="h-full w-full"
                />
              </div>
            ) : activeLesson.mediaType === 'embed' ? (
              <div className="aspect-video w-full overflow-hidden rounded-[22px] border border-[#e5e5ea] bg-white">
                <iframe
                  title={activeLesson.title}
                  src={activeLesson.mediaUrl}
                  className="h-full w-full"
                  allowFullScreen
                />
              </div>
            ) : activeLesson.mediaType === 'image' ? (
              <div
                onContextMenu={(e) => e.preventDefault()}
                className="overflow-hidden rounded-[22px] border border-[#e5e5ea] bg-white p-3"
              >
                <img
                  src={activeLesson.mediaUrl}
                  alt={activeLesson.title}
                  className="max-h-[540px] w-full rounded-2xl object-contain bg-slate-50"
                />
              </div>
            ) : activeLesson.mediaType === 'pdf' ? (
              <div
                onContextMenu={(e) => e.preventDefault()}
                className="h-[600px] w-full overflow-hidden rounded-[22px] border border-[#e5e5ea] bg-white"
              >
                <iframe
                  title={activeLesson.title}
                  src={`${activeLesson.mediaUrl ?? ''}#toolbar=0&navpanes=0`}
                  className="h-full w-full"
                />
              </div>
            ) : activeLesson.mediaType === 'article' ? (
              <article className="rounded-[22px] border border-[#e5e5ea] bg-white p-7 sm:p-9">
                <div className="prose prose-sm max-w-none whitespace-pre-wrap text-[#1d1d1f] leading-relaxed">
                  {activeLesson.articleContent || activeLesson.summary || 'Article content coming soon.'}
                </div>
              </article>
            ) : activeLesson.mediaType === 'assignment' ? (
              <div className="rounded-[22px] border border-amber-200 bg-amber-50/60 p-7">
                <h2 className="text-base font-semibold text-[#1d1d1f]">Chapter Assignment</h2>
                <p className="mt-2 text-xs leading-relaxed text-[#6e6e73]">
                  {activeLesson.assignmentPrompt || activeLesson.summary}
                </p>
                {activeLesson.mediaUrl && (
                  <a
                    href={activeLesson.mediaUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#1d1d1f] border border-[#e5e5ea] hover:bg-slate-50"
                  >
                    <FileText className="h-3.5 w-3.5 text-blue-600" />
                    Open Assignment Worksheet
                  </a>
                )}
              </div>
            ) : (
              <ProtectedVimeoPlayer
                vimeoVideoId={activeLesson.vimeoVideoId}
                title={activeLesson.title}
                watermarkEmail={user.email}
                watermarkUserId={user.id}
                durationSeconds={activeLesson.durationSeconds}
                onEnded={handleMarkCompleteAndNext}
              />
            )
          ) : isDripLocked ? (
            <div className="flex aspect-video flex-col items-center justify-center rounded-[22px] border border-[#e5e5ea] bg-white p-8 text-center">
              <Clock className="h-8 w-8 text-amber-600" />
              <h2 className="mt-3 text-xl font-semibold text-[#1d1d1f]">
                Section / Chapter Locked by Drip Schedule
              </h2>
              <p className="mt-1.5 max-w-md text-xs text-[#6e6e73]">
                {dripDecision.message ||
                  `This mission unlocks automatically according to your cohort schedule.`}
              </p>
            </div>
          ) : (
            <div className="flex aspect-video flex-col items-center justify-center rounded-[22px] border border-[#e5e5ea] bg-white p-8 text-center">
              <Lock className="h-8 w-8 text-blue-600" />
              <h2 className="mt-3 text-xl font-semibold text-[#1d1d1f]">
                Lesson Locked — Offer Required
              </h2>
              <p className="mt-1.5 max-w-md text-xs text-[#6e6e73]">
                Unlock {course.title} through an active Offer to watch all modules and read the
                flipbook field manuals.
              </p>
              <Link
                to={
                  course.id === 'course-present-father' ? '/c/free-starter' : '/c/alliance-gold'
                }
                className="mt-5 inline-flex items-center gap-2 rounded-full bg-blue-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <span>Unlock Access</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}

          <div className="flex flex-col justify-between gap-4 rounded-[22px] border border-[#e5e5ea] bg-white p-6 sm:flex-row sm:items-center">
            <div>
              <h1 className="text-xl font-semibold text-[#1d1d1f]">{activeLesson.title}</h1>
              <p className="mt-1 text-xs leading-relaxed text-[#6e6e73]">
                {activeLesson.summary}
              </p>
            </div>

            {unlocked && !isDripLocked && (
              <button
                type="button"
                onClick={handleMarkCompleteAndNext}
                className="inline-flex shrink-0 items-center gap-2 rounded-full bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
              >
                <span>
                  {isCompleted
                    ? nextLesson
                      ? 'Completed · Next →'
                      : 'Completed'
                    : nextLesson
                    ? 'Mark Complete & Next →'
                    : 'Mark Complete'}
                </span>
              </button>
            )}
          </div>

          <div className="rounded-[22px] border border-[#e5e5ea] bg-white p-6">
            <h2 className="text-sm font-semibold text-[#1d1d1f]">Key Takeaways</h2>
            <ul className="mt-3 space-y-2">
              {activeLesson.keyTakeaways.map((point) => (
                <li key={point} className="flex items-start gap-2.5 text-xs text-[#6e6e73]">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>

          {unlocked && (activeLesson.resources?.length ?? 0) > 0 && (
            <div className="rounded-[22px] border border-[#e5e5ea] bg-white p-6">
              <div className="flex items-center gap-2">
                <Paperclip className="h-4 w-4 text-blue-600" />
                <h2 className="text-sm font-semibold text-[#1d1d1f]">
                  Chapter Resources ({activeLesson.resources?.length})
                </h2>
              </div>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                {activeLesson.resources?.map((res) => (
                  <a
                    key={res.id}
                    href={res.urlOrKey}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-4 py-3 text-xs transition hover:border-blue-300 hover:bg-blue-50/40"
                  >
                    <div className="min-w-0">
                      <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-bold uppercase text-[#6e6e73]">
                        {res.sourceType}
                      </span>
                      <p className="mt-1 truncate font-semibold text-[#1d1d1f]">{res.title}</p>
                    </div>
                    <ExternalLink className="h-4 w-4 shrink-0 text-blue-600" />
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Phase 2: Lesson Assignment Box */}
          {unlocked && activeLesson.assignmentPrompt && (
            <div className="rounded-[22px] border border-[#e5e5ea] bg-white p-6">
              <h2 className="text-sm font-semibold text-[#1d1d1f]">
                Mission Assignment (+75 pts)
              </h2>
              <p className="mt-1 text-xs text-[#6e6e73]">{activeLesson.assignmentPrompt}</p>
              {existingAssignment ? (
                <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900">
                  <p className="font-semibold">Submitted ({existingAssignment.status})</p>
                  <p className="mt-1">{existingAssignment.responseText}</p>
                </div>
              ) : (
                <form onSubmit={handleAssignmentSubmit} className="mt-4 space-y-3">
                  <textarea
                    required
                    rows={2}
                    placeholder="Write your reflection or action plan..."
                    value={assignmentText}
                    onChange={(e) => setAssignmentText(e.target.value)}
                    className="w-full rounded-xl border border-[#e5e5ea] bg-[#f5f5f7] px-3.5 py-2.5 text-xs outline-none focus:border-blue-600"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#1d1d1f] px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Submit Assignment</span>
                  </button>
                </form>
              )}
            </div>
          )}
        </section>

        {/* Right Sidebar: Curriculum */}
        <aside className="rounded-[24px] border border-[#e5e5ea] bg-white p-5 lg:self-start">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#1d1d1f]">Curriculum</h2>
            <span className="text-xs text-[#6e6e73]">
              {courseProg.completed} of {courseProg.total} · {courseProg.percent}%
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#f5f5f7]">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all"
              style={{ width: `${courseProg.percent}%` }}
            />
          </div>

          <div className="mt-5 space-y-5">
            {course.modules.map((mod) => (
              <div key={mod.id}>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6e6e73]">
                  {mod.title}
                </p>
                <div className="mt-2 space-y-1">
                  {mod.lessons.map((lesson) => {
                    const current = lesson.id === activeLesson.id;
                    const done = Boolean(progress[lesson.id]?.completed);
                    const dripLocked = Boolean(lesson.dripDay && lesson.dripDay > 0);
                    const locked = (!unlocked && !lesson.isPreview) || dripLocked;

                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        onClick={() => setSelectedLessonId(lesson.id)}
                        className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition ${
                          current
                            ? 'bg-indigo-50 font-semibold text-indigo-950'
                            : 'text-[#1d1d1f] hover:bg-[#f5f5f7]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 truncate">
                          {dripLocked ? (
                            <Clock className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                          ) : locked ? (
                            <Lock className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                          ) : done ? (
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                          ) : (
                            <Circle className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                          )}
                          <span className="truncate">{lesson.title}</span>
                        </div>
                        <span className="shrink-0 text-[11px] text-[#6e6e73]">
                          {dripLocked ? `Day ${lesson.dripDay}` : `${Math.round(lesson.durationSeconds / 60)}m`}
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
    </div>
  );
}
