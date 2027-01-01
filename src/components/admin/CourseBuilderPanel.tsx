import { useState, type ChangeEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  ChevronLeft,
  ClipboardList,
  Clock,
  Code2,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  Film,
  FolderPlus,
  Headphones,
  Image as ImageIcon,
  Link2,
  Paperclip,
  PlayCircle,
  Plus,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import { useSda } from '../../context/SdaContext';
import type {
  Course,
  FlipbookPage,
  FlipbookResource,
  Lesson,
  LessonMediaType,
  LessonResourceItem,
  Module,
} from '../../types/sda';

interface CourseBuilderPanelProps {
  onNotify: (msg: string) => void;
}

type EditorSubTab = 'details' | 'curriculum' | 'flipbooks';

const MEDIA_TYPE_OPTIONS: Array<{ value: LessonMediaType; label: string }> = [
  { value: 'video', label: 'Vimeo Video (Link or ID)' },
  { value: 'youtube', label: 'YouTube Video (Link or ID)' },
  { value: 'aws_video', label: 'AWS S3 / Direct Video Link' },
  { value: 'audio', label: 'Audio / Voice (AWS S3 or Audio Link)' },
  { value: 'embed', label: 'Embed Link (iFrame / Loom / Typeform)' },
  { value: 'image', label: 'Image (Upload or URL)' },
  { value: 'pdf', label: 'PDF Document (Upload or AWS S3 Link)' },
  { value: 'article', label: 'Article / Written Chapter' },
  { value: 'assignment', label: 'Assignment / Worksheet' },
  { value: 'flipbook', label: 'Flipbook Reading' },
];

function LessonTypeIcon({ type }: { type?: LessonMediaType }) {
  switch (type) {
    case 'audio':
      return <Headphones className="h-4 w-4 text-purple-600" />;
    case 'youtube':
      return <PlayCircle className="h-4 w-4 text-red-600" />;
    case 'embed':
      return <Code2 className="h-4 w-4 text-indigo-600" />;
    case 'image':
      return <ImageIcon className="h-4 w-4 text-emerald-600" />;
    case 'pdf':
      return <FileText className="h-4 w-4 text-rose-600" />;
    case 'article':
      return <BookOpen className="h-4 w-4 text-sky-600" />;
    case 'assignment':
      return <ClipboardList className="h-4 w-4 text-amber-600" />;
    case 'flipbook':
      return <BookOpen className="h-4 w-4 text-amber-600" />;
    default:
      return <Film className="h-4 w-4 text-blue-600" />;
  }
}

export function CourseBuilderPanel({ onNotify }: CourseBuilderPanelProps) {
  const {
    courses,
    flipbooks,
    user,
    uploadPublicAsset,
    saveCourse,
    deleteCourse,
    saveModule,
    deleteModule,
    saveLesson,
    deleteLesson,
    saveFlipbook,
    deleteFlipbook,
  } = useSda();

  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [subTab, setSubTab] = useState<EditorSubTab>('curriculum');
  const [saving, setSaving] = useState(false);
  const [uploadingThumb, setUploadingThumb] = useState(false);
  const [uploadingLessonFile, setUploadingLessonFile] = useState(false);
  const [uploadingResourceFile, setUploadingResourceFile] = useState(false);

  // Course form state
  const [cTitle, setCTitle] = useState('');
  const [cSlug, setCSlug] = useState('');
  const [cSubtitle, setCSubtitle] = useState('');
  const [cDescription, setCDescription] = useState('');
  const [cInstructor, setCInstructor] = useState(user.fullName);
  const [cThumbnailUrl, setCThumbnailUrl] = useState('/images/course-arch.jpg');
  const [cPublished, setCPublished] = useState(true);

  // Module inline add/rename
  const [newModuleTitle, setNewModuleTitle] = useState('');
  const [editingModuleId, setEditingModuleId] = useState<string | null>(null);
  const [editingModuleTitle, setEditingModuleTitle] = useState('');

  // Lesson editor state
  const [lessonModalOpen, setLessonModalOpen] = useState(false);
  const [editingLessonId, setEditingLessonId] = useState<string | null>(null);
  const [lessonModuleId, setLessonModuleId] = useState<string>('');
  const [lTitle, setLTitle] = useState('');
  const [lSummary, setLSummary] = useState('');
  const [lMediaType, setLMediaType] = useState<LessonMediaType>('video');
  const [lVimeoId, setLVimeoId] = useState('76979871');
  const [lS3AudioKey, setLS3AudioKey] = useState('');
  const [lMediaUrl, setLMediaUrl] = useState('');
  const [lArticleContent, setLArticleContent] = useState('');
  const [lResources, setLResources] = useState<LessonResourceItem[]>([]);
  const [lDurationMins, setLDurationMins] = useState('10');
  const [lPosition, setLPosition] = useState(1);
  const [lIsPreview, setLIsPreview] = useState(false);
  const [lDripDay, setLDripDay] = useState('0');
  const [lAssignmentPrompt, setLAssignmentPrompt] = useState('');
  const [lTakeawaysText, setLTakeawaysText] = useState('');

  // Add resource inline form inside lesson modal
  const [resTitle, setResTitle] = useState('');
  const [resSourceType, setResSourceType] = useState<'upload' | 'aws' | 'embed'>('upload');
  const [resUrlOrKey, setResUrlOrKey] = useState('');

  // Flipbook editor state
  const [editingFlipbookId, setEditingFlipbookId] = useState<string | null>(null);
  const [fbEditorOpen, setFbEditorOpen] = useState(false);
  const [fbTitle, setFbTitle] = useState('');
  const [fbDescription, setFbDescription] = useState('');
  const [fbS3PdfKey, setFbS3PdfKey] = useState('');
  const [fbPages, setFbPages] = useState<FlipbookPage[]>([
    { pageNumber: 1, heading: 'Introduction', body: '', callout: '' },
  ]);

  const activeCourse: Course | undefined = courses.find((c) => c.id === selectedCourseId);
  const courseFlipbooks: FlipbookResource[] = activeCourse
    ? flipbooks.filter((f) => f.courseId === activeCourse.id)
    : [];

  const openNewCourse = () => {
    setIsCreatingNew(true);
    setSelectedCourseId(null);
    setSubTab('details');
    setCTitle('');
    setCSlug('');
    setCSubtitle('');
    setCDescription('');
    setCInstructor(user.fullName);
    setCThumbnailUrl('/images/course-arch.jpg');
    setCPublished(true);
  };

  const openEditCourse = (course: Course, tab: EditorSubTab = 'curriculum') => {
    setIsCreatingNew(false);
    setSelectedCourseId(course.id);
    setSubTab(tab);
    setCTitle(course.title);
    setCSlug(course.slug);
    setCSubtitle(course.subtitle);
    setCDescription(course.description);
    setCInstructor(course.instructorName);
    setCThumbnailUrl(course.thumbnailUrl);
    setCPublished(course.isPublished);
  };

  const handleDuplicateCourse = async (course: Course) => {
    setSaving(true);
    try {
      const newId = await saveCourse({
        title: `${course.title} (Copy)`,
        slug: `${course.slug}-copy-${Date.now().toString().slice(-4)}`,
        subtitle: course.subtitle,
        description: course.description,
        thumbnailUrl: course.thumbnailUrl,
        instructorName: course.instructorName,
        isPublished: false,
      });
      onNotify(`Duplicated "${course.title}" as a draft.`);
      setSelectedCourseId(newId);
      setIsCreatingNew(false);
      setSubTab('details');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to duplicate course');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteCourse = async (course: Course) => {
    if (!window.confirm(`Delete "${course.title}" and all its sections and lessons?`)) return;
    setSaving(true);
    try {
      await deleteCourse(course.id);
      if (selectedCourseId === course.id) {
        setSelectedCourseId(null);
      }
      onNotify(`Deleted course "${course.title}".`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to delete course');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCourseDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cTitle.trim()) return;
    setSaving(true);
    try {
      const slugVal =
        cSlug.trim() ||
        cTitle
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '');
      const id = await saveCourse({
        id: isCreatingNew ? undefined : selectedCourseId ?? undefined,
        slug: slugVal,
        title: cTitle,
        subtitle: cSubtitle,
        description: cDescription,
        thumbnailUrl: cThumbnailUrl,
        instructorName: cInstructor,
        isPublished: cPublished,
      });
      setSelectedCourseId(id);
      setIsCreatingNew(false);
      onNotify('Course details saved.');
      if (isCreatingNew) setSubTab('curriculum');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save course');
    } finally {
      setSaving(false);
    }
  };

  const handleThumbnailUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingThumb(true);
    try {
      const url = await uploadPublicAsset(file, 'course-thumbnails');
      setCThumbnailUrl(url);
      onNotify('Course thumbnail uploaded.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploadingThumb(false);
    }
  };

  const handleLessonFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLessonFile(true);
    try {
      const url = await uploadPublicAsset(file, 'lesson-assets');
      setLMediaUrl(url);
      onNotify(`Uploaded "${file.name}".`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploadingLessonFile(false);
    }
  };

  const handleResourceFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingResourceFile(true);
    try {
      const url = await uploadPublicAsset(file, 'lesson-resources');
      const title = resTitle.trim() || file.name;
      setLResources((prev) => [
        ...prev,
        {
          id: `lres-${Date.now()}`,
          title,
          sourceType: 'upload',
          urlOrKey: url,
          fileType: file.type || file.name.split('.').pop(),
        },
      ]);
      setResTitle('');
      setResUrlOrKey('');
      onNotify(`Attached resource "${title}".`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Resource upload failed');
    } finally {
      setUploadingResourceFile(false);
    }
  };

  const handleAddManualResource = () => {
    if (!resTitle.trim() || !resUrlOrKey.trim()) return;
    setLResources((prev) => [
      ...prev,
      {
        id: `lres-${Date.now()}`,
        title: resTitle.trim(),
        sourceType: resSourceType,
        urlOrKey: resUrlOrKey.trim(),
      },
    ]);
    setResTitle('');
    setResUrlOrKey('');
  };

  // Module actions
  const handleAddModule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCourse || !newModuleTitle.trim()) return;
    setSaving(true);
    try {
      await saveModule({
        courseId: activeCourse.id,
        title: newModuleTitle.trim(),
        position: activeCourse.modules.length + 1,
      });
      setNewModuleTitle('');
      onNotify('Section added.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to add section');
    } finally {
      setSaving(false);
    }
  };

  const handleRenameModule = async (mod: Module) => {
    if (!editingModuleTitle.trim()) return;
    setSaving(true);
    try {
      await saveModule({
        id: mod.id,
        courseId: mod.courseId,
        title: editingModuleTitle.trim(),
        position: mod.position,
      });
      setEditingModuleId(null);
      onNotify('Section renamed.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to rename section');
    } finally {
      setSaving(false);
    }
  };

  const handleMoveModule = async (mods: Module[], index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= mods.length) return;
    const a = mods[index];
    const b = mods[targetIdx];
    setSaving(true);
    try {
      await saveModule({ id: a.id, courseId: a.courseId, title: a.title, position: b.position });
      await saveModule({ id: b.id, courseId: b.courseId, title: b.title, position: a.position });
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to reorder section');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteModule = async (mod: Module) => {
    if (!window.confirm(`Delete section "${mod.title}" and its ${mod.lessons.length} lessons?`)) return;
    setSaving(true);
    try {
      await deleteModule(mod.id);
      onNotify(`Deleted section "${mod.title}".`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to delete section');
    } finally {
      setSaving(false);
    }
  };

  // Lesson actions
  const openAddLesson = (mod: Module) => {
    setEditingLessonId(null);
    setLessonModuleId(mod.id);
    setLTitle('');
    setLSummary('');
    setLMediaType('video');
    setLVimeoId('76979871');
    setLS3AudioKey('');
    setLMediaUrl('');
    setLArticleContent('');
    setLResources([]);
    setLDurationMins('10');
    setLPosition(mod.lessons.length + 1);
    setLIsPreview(false);
    setLDripDay('0');
    setLAssignmentPrompt('');
    setLTakeawaysText('');
    setResTitle('');
    setResSourceType('upload');
    setResUrlOrKey('');
    setLessonModalOpen(true);
  };

  const openEditLesson = (lesson: Lesson) => {
    setEditingLessonId(lesson.id);
    setLessonModuleId(lesson.moduleId);
    setLTitle(lesson.title);
    setLSummary(lesson.summary);
    setLMediaType(lesson.mediaType ?? 'video');
    setLVimeoId(lesson.vimeoVideoId ?? '');
    setLS3AudioKey(lesson.s3AudioKey ?? '');
    setLMediaUrl(lesson.mediaUrl ?? '');
    setLArticleContent(lesson.articleContent ?? '');
    setLResources(lesson.resources ?? []);
    setLDurationMins(String(Math.max(1, Math.round((lesson.durationSeconds || 600) / 60))));
    setLPosition(lesson.position);
    setLIsPreview(lesson.isPreview);
    setLDripDay(String(lesson.dripDay ?? 0));
    setLAssignmentPrompt(lesson.assignmentPrompt ?? '');
    setLTakeawaysText((lesson.keyTakeaways ?? []).join('\n'));
    setResTitle('');
    setResSourceType('upload');
    setResUrlOrKey('');
    setLessonModalOpen(true);
  };

  const handleSaveLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCourse || !lessonModuleId || !lTitle.trim()) return;
    setSaving(true);
    try {
      const takeaways = lTakeawaysText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      await saveLesson({
        id: editingLessonId ?? undefined,
        moduleId: lessonModuleId,
        courseId: activeCourse.id,
        title: lTitle.trim(),
        summary: lSummary.trim(),
        mediaType: lMediaType,
        vimeoVideoId: lMediaType === 'video' ? lVimeoId.trim() || '76979871' : '',
        s3AudioKey: lMediaType === 'audio' ? lS3AudioKey.trim() || undefined : undefined,
        mediaUrl: lMediaUrl.trim() || undefined,
        articleContent: lMediaType === 'article' ? lArticleContent.trim() || undefined : undefined,
        resources: lResources,
        durationSeconds: Math.max(60, (Number(lDurationMins) || 10) * 60),
        position: lPosition,
        isPreview: lIsPreview,
        dripDay: Math.max(0, Number(lDripDay) || 0),
        assignmentPrompt: lAssignmentPrompt.trim() || undefined,
        keyTakeaways: takeaways,
      });
      setLessonModalOpen(false);
      onNotify(editingLessonId ? 'Chapter updated.' : 'Chapter added.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save chapter');
    } finally {
      setSaving(false);
    }
  };

  const handleMoveLesson = async (lessons: Lesson[], index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= lessons.length) return;
    const a = lessons[index];
    const b = lessons[targetIdx];
    setSaving(true);
    try {
      await saveLesson({
        ...a,
        mediaType: a.mediaType ?? 'video',
        position: b.position,
      });
      await saveLesson({
        ...b,
        mediaType: b.mediaType ?? 'video',
        position: a.position,
      });
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to reorder chapter');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteLesson = async (lesson: Lesson) => {
    if (!window.confirm(`Delete chapter "${lesson.title}"?`)) return;
    setSaving(true);
    try {
      await deleteLesson(lesson.id);
      onNotify(`Deleted chapter "${lesson.title}".`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to delete chapter');
    } finally {
      setSaving(false);
    }
  };

  // Flipbook actions
  const openNewFlipbook = () => {
    setEditingFlipbookId(null);
    setFbTitle('');
    setFbDescription('');
    setFbS3PdfKey('');
    setFbPages([{ pageNumber: 1, heading: 'Chapter 1', body: '', callout: '' }]);
    setFbEditorOpen(true);
  };

  const openEditFlipbook = (fb: FlipbookResource) => {
    setEditingFlipbookId(fb.id);
    setFbTitle(fb.title);
    setFbDescription(fb.description);
    setFbS3PdfKey(fb.s3PdfKey ?? '');
    setFbPages(
      fb.pages.length > 0
        ? fb.pages
        : [{ pageNumber: 1, heading: 'Page 1', body: '', callout: '' }]
    );
    setFbEditorOpen(true);
  };

  const handleSaveFlipbook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCourse || !fbTitle.trim()) return;
    setSaving(true);
    try {
      const normalizedPages = fbPages.map((p, idx) => ({
        ...p,
        pageNumber: idx + 1,
      }));
      await saveFlipbook({
        id: editingFlipbookId ?? undefined,
        courseId: activeCourse.id,
        title: fbTitle.trim(),
        description: fbDescription.trim(),
        s3PdfKey: fbS3PdfKey.trim() || undefined,
        pages: normalizedPages,
      });
      setFbEditorOpen(false);
      onNotify(editingFlipbookId ? 'Flipbook updated.' : 'Flipbook created.');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to save flipbook');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteFlipbook = async (fb: FlipbookResource) => {
    if (!window.confirm(`Delete flipbook "${fb.title}"?`)) return;
    setSaving(true);
    try {
      await deleteFlipbook(fb.id);
      onNotify(`Deleted flipbook "${fb.title}".`);
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Failed to delete flipbook');
    } finally {
      setSaving(false);
    }
  };

  // COURSE LIST VIEW
  if (!isCreatingNew && !activeCourse) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Courses & Curriculum Builder</h2>
            <p className="mt-0.5 text-sm text-slate-500">
              Create courses, organize sections & chapters (Vimeo, YouTube, AWS S3, Audio, Embed, Image, PDF, Article, Assignment) with per-chapter resources.
            </p>
          </div>
          <button
            type="button"
            onClick={openNewCourse}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            New Course
          </button>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {courses.map((course) => {
            const lessonCount = course.modules.reduce((acc, m) => acc + m.lessons.length, 0);
            const fbCount = flipbooks.filter((f) => f.courseId === course.id).length;
            return (
              <div
                key={course.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-slate-300"
              >
                <div className="flex gap-4">
                  <img
                    src={course.thumbnailUrl || '/images/course-arch.jpg'}
                    alt={course.title}
                    className="h-20 w-28 shrink-0 rounded-xl border border-slate-200 object-cover bg-slate-100"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          course.isPublished
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {course.isPublished ? (
                          <>
                            <Eye className="h-3 w-3" /> Published
                          </>
                        ) : (
                          <>
                            <EyeOff className="h-3 w-3" /> Draft
                          </>
                        )}
                      </span>
                      <span className="truncate text-xs text-slate-400">/{course.slug}</span>
                    </div>
                    <h3 className="mt-1 truncate text-base font-bold text-slate-900">
                      {course.title}
                    </h3>
                    <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">
                      {course.subtitle || course.description || 'No subtitle set'}
                    </p>
                    <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-500">
                      <span>{course.modules.length} sections</span>
                      <span>{lessonCount} chapters</span>
                      <span>{fbCount} flipbooks</span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => openEditCourse(course, 'curriculum')}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit Curriculum
                  </button>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditCourse(course, 'details')}
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Details
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDuplicateCourse(course)}
                      disabled={saving}
                      title="Duplicate course"
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50"
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCourse(course)}
                      disabled={saving}
                      title="Delete course"
                      className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // COURSE EDITOR VIEW
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setSelectedCourseId(null);
              setIsCreatingNew(false);
            }}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ChevronLeft className="h-4 w-4" />
            All Courses
          </button>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {isCreatingNew ? 'Create New Course' : activeCourse?.title}
            </h2>
            {!isCreatingNew && activeCourse && (
              <p className="text-xs text-slate-500">
                {activeCourse.modules.length} sections ·{' '}
                {activeCourse.modules.reduce((acc, m) => acc + m.lessons.length, 0)} chapters ·{' '}
                {courseFlipbooks.length} flipbooks
              </p>
            )}
          </div>
        </div>

        {!isCreatingNew && (
          <div className="flex rounded-xl border border-slate-200 bg-slate-50 p-1">
            {(
              [
                { id: 'curriculum', label: 'Curriculum' },
                { id: 'details', label: 'Course Details' },
                { id: 'flipbooks', label: `Flipbooks (${courseFlipbooks.length})` },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  subTab === t.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* SUB-TAB: COURSE DETAILS */}
      {(isCreatingNew || subTab === 'details') && (
        <form
          onSubmit={handleSaveCourseDetails}
          className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6"
        >
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Course Title</label>
              <input
                required
                value={cTitle}
                onChange={(e) => setCTitle(e.target.value)}
                placeholder="e.g., SuperDads Initiation"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">URL Slug</label>
              <input
                value={cSlug}
                onChange={(e) => setCSlug(e.target.value)}
                placeholder="superdads-initiation"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Subtitle</label>
              <input
                value={cSubtitle}
                onChange={(e) => setCSubtitle(e.target.value)}
                placeholder="Short one-line promise"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Instructor Name</label>
              <input
                value={cInstructor}
                onChange={(e) => setCInstructor(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">Full Description</label>
            <textarea
              rows={3}
              value={cDescription}
              onChange={(e) => setCDescription(e.target.value)}
              placeholder="What fathers will master inside this program..."
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="grid gap-4 md:grid-cols-2 items-center">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Course Thumbnail (Upload or URL)
              </label>
              <div className="flex gap-2">
                <input
                  value={cThumbnailUrl}
                  onChange={(e) => setCThumbnailUrl(e.target.value)}
                  className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                  <Upload className="h-3.5 w-3.5" />
                  {uploadingThumb ? 'Uploading...' : 'Upload'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleThumbnailUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div>
                <p className="text-xs font-semibold text-slate-900">Published Status</p>
                <p className="text-[11px] text-slate-500">
                  Published courses appear in the student catalog.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCPublished((v) => !v)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  cPublished ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-700'
                }`}
              >
                {cPublished ? 'Published' : 'Draft'}
              </button>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {isCreatingNew ? 'Create Course & Open Curriculum' : 'Save Course Details'}
            </button>
          </div>
        </form>
      )}

      {/* SUB-TAB: CURRICULUM */}
      {!isCreatingNew && activeCourse && subTab === 'curriculum' && (
        <div className="space-y-4">
          <form
            onSubmit={handleAddModule}
            className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4"
          >
            <FolderPlus className="h-5 w-5 text-blue-600" />
            <input
              value={newModuleTitle}
              onChange={(e) => setNewModuleTitle(e.target.value)}
              placeholder="New section title (e.g., Week 1: Presence & Rhythm)"
              className="flex-1 min-w-[220px] rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={saving || !newModuleTitle.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              Add Section
            </button>
          </form>

          {activeCourse.modules.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
              <p className="text-sm font-semibold text-slate-700">No sections yet</p>
              <p className="mt-1 text-xs text-slate-500">
                Add your first section above, then add chapters inside it.
              </p>
            </div>
          ) : (
            activeCourse.modules.map((mod, mIdx) => (
              <div
                key={mod.id}
                className="rounded-2xl border border-slate-200 bg-white overflow-hidden"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/70 px-5 py-3.5">
                  <div className="flex items-center gap-2.5">
                    <span className="rounded-md bg-slate-200 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                      S{mIdx + 1}
                    </span>
                    {editingModuleId === mod.id ? (
                      <div className="flex items-center gap-2">
                        <input
                          value={editingModuleTitle}
                          onChange={(e) => setEditingModuleTitle(e.target.value)}
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-sm font-semibold"
                        />
                        <button
                          type="button"
                          onClick={() => handleRenameModule(mod)}
                          className="rounded-lg bg-blue-600 px-2.5 py-1 text-xs font-semibold text-white"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingModuleId(null)}
                          className="text-xs text-slate-500"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <h3 className="text-sm font-bold text-slate-900">{mod.title}</h3>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleMoveModule(activeCourse.modules, mIdx, -1)}
                      disabled={mIdx === 0 || saving}
                      className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-30"
                      title="Move section up"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveModule(activeCourse.modules, mIdx, 1)}
                      disabled={mIdx === activeCourse.modules.length - 1 || saving}
                      className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 disabled:opacity-30"
                      title="Move section down"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingModuleId(mod.id);
                        setEditingModuleTitle(mod.title);
                      }}
                      className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50"
                      title="Rename section"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteModule(mod)}
                      className="rounded-lg border border-red-200 bg-white p-1.5 text-red-600 hover:bg-red-50"
                      title="Delete section"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => openAddLesson(mod)}
                      className="ml-1 inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add Chapter
                    </button>
                  </div>
                </div>

                {/* Section 4-Mode Drip Bar */}
                <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 bg-white px-5 py-2 text-xs">
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-600">
                    <Clock className="h-3.5 w-3.5 text-amber-600" />
                    Section Release:
                  </span>
                  <select
                    value={mod.dripMode ?? 'none'}
                    onChange={async (e) => {
                      const nextMode = e.target.value as
                        | 'none'
                        | 'previous_section'
                        | 'enrollment_offset'
                        | 'specific_date';
                      await saveModule({
                        id: mod.id,
                        courseId: mod.courseId,
                        title: mod.title,
                        position: mod.position,
                        dripMode: nextMode,
                        dripOffsetDays: mod.dripOffsetDays ?? 0,
                        dripReleaseAt: mod.dripReleaseAt,
                      });
                      onNotify(`Updated drip policy for "${mod.title}".`);
                    }}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-800"
                  >
                    <option value="none">Immediate (No Drip)</option>
                    <option value="previous_section">After Previous Section Completed</option>
                    <option value="enrollment_offset">Days After Enrollment</option>
                    <option value="specific_date">On Specific Date</option>
                  </select>

                  {mod.dripMode === 'enrollment_offset' && (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={0}
                        defaultValue={mod.dripOffsetDays ?? 0}
                        onBlur={async (e) => {
                          const days = Math.max(0, Number(e.target.value) || 0);
                          await saveModule({
                            id: mod.id,
                            courseId: mod.courseId,
                            title: mod.title,
                            position: mod.position,
                            dripMode: 'enrollment_offset',
                            dripOffsetDays: days,
                          });
                          onNotify(`Section unlocks ${days} day(s) after enrollment.`);
                        }}
                        className="w-16 rounded-lg border border-slate-200 px-2 py-1 text-xs"
                      />
                      <span className="text-slate-500">days after enrollment</span>
                    </div>
                  )}

                  {mod.dripMode === 'specific_date' && (
                    <input
                      type="datetime-local"
                      defaultValue={mod.dripReleaseAt ? mod.dripReleaseAt.slice(0, 16) : ''}
                      onBlur={async (e) => {
                        if (!e.target.value) return;
                        await saveModule({
                          id: mod.id,
                          courseId: mod.courseId,
                          title: mod.title,
                          position: mod.position,
                          dripMode: 'specific_date',
                          dripReleaseAt: new Date(e.target.value).toISOString(),
                        });
                        onNotify('Section release date updated.');
                      }}
                      className="rounded-lg border border-slate-200 px-2 py-1 text-xs"
                    />
                  )}
                </div>

                <div className="divide-y divide-slate-100">
                  {mod.lessons.length === 0 ? (
                    <div className="px-5 py-4 text-xs text-slate-400">
                      No chapters in this section yet. Click "Add Chapter" to add video, YouTube, AWS S3, audio, embed, image, PDF, article, or assignment content.
                    </div>
                  ) : (
                    mod.lessons.map((les, lIdx) => (
                      <div
                        key={les.id}
                        className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 hover:bg-slate-50/60"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                            <LessonTypeIcon type={les.mediaType} />
                          </span>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="truncate text-sm font-semibold text-slate-900">
                                {lIdx + 1}. {les.title}
                              </p>
                              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                                {les.mediaType ?? 'video'}
                              </span>
                              {les.isPreview && (
                                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                                  Free Preview
                                </span>
                              )}
                              {(les.dripDay ?? 0) > 0 && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                                  <Clock className="h-2.5 w-2.5" /> Day {les.dripDay}
                                </span>
                              )}
                              {(les.resources?.length ?? 0) > 0 && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700">
                                  <Paperclip className="h-2.5 w-2.5" /> {les.resources?.length} resources
                                </span>
                              )}
                            </div>
                            <p className="truncate text-xs text-slate-500">
                              {les.mediaType === 'audio'
                                ? `Audio: ${les.s3AudioKey || les.mediaUrl || 'Not set'}`
                                : les.mediaType === 'video'
                                  ? `Vimeo: ${les.vimeoVideoId || 'Not set'}`
                                  : les.mediaUrl
                                    ? les.mediaUrl
                                    : les.summary || 'Chapter content'}
                              {' · '}
                              {Math.round((les.durationSeconds || 600) / 60)} min
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleMoveLesson(mod.lessons, lIdx, -1)}
                            disabled={lIdx === 0 || saving}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveLesson(mod.lessons, lIdx, 1)}
                            disabled={lIdx === mod.lessons.length - 1 || saving}
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditLesson(les)}
                            className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteLesson(les)}
                            className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* SUB-TAB: FLIPBOOKS (Course-scoped, not shown in /resources) */}
      {!isCreatingNew && activeCourse && subTab === 'flipbooks' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Course Flipbook eBooks (Wolki-style)
              </h3>
              <p className="text-xs text-slate-500">
                Non-downloadable, in-course flipbooks attached exclusively to this course.
              </p>
            </div>
            <button
              type="button"
              onClick={openNewFlipbook}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" />
              New Flipbook
            </button>
          </div>

          {courseFlipbooks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-xs text-slate-500">
              No flipbooks attached to this course yet.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {courseFlipbooks.map((fb) => (
                <div
                  key={fb.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5"
                >
                  <div>
                    <div className="flex items-center gap-2 text-amber-600">
                      <FileText className="h-4 w-4" />
                      <span className="text-xs font-semibold">{fb.pages.length} Pages</span>
                    </div>
                    <h4 className="mt-1.5 text-sm font-bold text-slate-900">{fb.title}</h4>
                    <p className="mt-1 text-xs text-slate-500">{fb.description}</p>
                    {fb.s3PdfKey && (
                      <p className="mt-2 truncate text-[11px] font-mono text-slate-400">
                        S3 Key: {fb.s3PdfKey}
                      </p>
                    )}
                  </div>
                  <div className="mt-4 flex justify-end gap-2 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => openEditFlipbook(fb)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Edit3 className="h-3.5 w-3.5" /> Edit Pages
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteFlipbook(fb)}
                      className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* CHAPTER / LESSON EDITOR MODAL */}
      {lessonModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveLesson}
            className="w-full max-w-3xl rounded-2xl bg-white p-6 shadow-2xl space-y-4 my-8 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                {editingLessonId ? 'Edit Chapter' : 'Add New Chapter'}
              </h3>
              <button
                type="button"
                onClick={() => setLessonModalOpen(false)}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Chapter Title</label>
                <input
                  required
                  value={lTitle}
                  onChange={(e) => setLTitle(e.target.value)}
                  placeholder="e.g., The 15-Minute Evening Ritual"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Chapter Content / Media Type
                </label>
                <select
                  value={lMediaType}
                  onChange={(e) => setLMediaType(e.target.value as LessonMediaType)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
                >
                  {MEDIA_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* DYNAMIC MEDIA INPUTS BY TYPE */}
            {lMediaType === 'video' && (
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Vimeo Video Link or ID
                  </label>
                  <input
                    value={lVimeoId}
                    onChange={(e) => setLVimeoId(e.target.value)}
                    placeholder="76979871 or https://vimeo.com/76979871"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Duration (Minutes)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={lDurationMins}
                    onChange={(e) => setLDurationMins(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>
            )}

            {lMediaType === 'youtube' && (
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    YouTube Video Link or ID
                  </label>
                  <input
                    value={lMediaUrl}
                    onChange={(e) => setLMediaUrl(e.target.value)}
                    placeholder="https://www.youtube.com/watch?v=... or youtu.be/..."
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Duration (Minutes)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={lDurationMins}
                    onChange={(e) => setLDurationMins(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>
            )}

            {lMediaType === 'aws_video' && (
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    AWS S3 Video Key or Direct MP4 Link
                  </label>
                  <input
                    value={lMediaUrl}
                    onChange={(e) => setLMediaUrl(e.target.value)}
                    placeholder="https://cdn.example.com/videos/ch1.mp4 or s3://..."
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Duration (Minutes)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={lDurationMins}
                    onChange={(e) => setLDurationMins(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>
            )}

            {lMediaType === 'audio' && (
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    AWS S3 Audio Key
                  </label>
                  <input
                    value={lS3AudioKey}
                    onChange={(e) => setLS3AudioKey(e.target.value)}
                    placeholder="audio/morning-reset.mp3"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Or External Audio URL
                  </label>
                  <input
                    value={lMediaUrl}
                    onChange={(e) => setLMediaUrl(e.target.value)}
                    placeholder="https://cdn.example.com/audio/ep1.mp3"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>
            )}

            {lMediaType === 'embed' && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Embed URL (Loom, Miro, Gamma, Typeform, etc.)
                </label>
                <input
                  value={lMediaUrl}
                  onChange={(e) => setLMediaUrl(e.target.value)}
                  placeholder="https://www.loom.com/embed/..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            )}

            {lMediaType === 'image' && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Chapter Image (Upload from Computer or Paste URL)
                </label>
                <div className="flex gap-2">
                  <input
                    value={lMediaUrl}
                    onChange={(e) => setLMediaUrl(e.target.value)}
                    placeholder="https://... or upload image"
                    className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                    <Upload className="h-3.5 w-3.5" />
                    {uploadingLessonFile ? 'Uploading...' : 'Upload Image'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleLessonFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            )}

            {lMediaType === 'pdf' && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Chapter PDF (Upload from Computer or Paste AWS S3 / PDF URL)
                </label>
                <div className="flex gap-2">
                  <input
                    value={lMediaUrl}
                    onChange={(e) => setLMediaUrl(e.target.value)}
                    placeholder="https://... or s3://bucket/file.pdf"
                    className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                    <Upload className="h-3.5 w-3.5" />
                    {uploadingLessonFile ? 'Uploading...' : 'Upload PDF'}
                    <input
                      type="file"
                      accept="application/pdf"
                      onChange={handleLessonFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            )}

            {lMediaType === 'article' && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Article Content
                </label>
                <textarea
                  rows={5}
                  value={lArticleContent}
                  onChange={(e) => setLArticleContent(e.target.value)}
                  placeholder="Write or paste the full chapter article here..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            )}

            {lMediaType === 'assignment' && (
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Assignment Brief / Reference File (Optional Upload or URL)
                </label>
                <div className="flex gap-2">
                  <input
                    value={lMediaUrl}
                    onChange={(e) => setLMediaUrl(e.target.value)}
                    placeholder="Optional worksheet PDF/doc URL"
                    className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                    <Upload className="h-3.5 w-3.5" />
                    {uploadingLessonFile ? 'Uploading...' : 'Upload File'}
                    <input type="file" onChange={handleLessonFileUpload} className="hidden" />
                  </label>
                </div>
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Chapter Summary</label>
              <textarea
                rows={2}
                value={lSummary}
                onChange={(e) => setLSummary(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            {/* PER-CHAPTER RESOURCES SECTION */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Paperclip className="h-4 w-4 text-blue-600" />
                  <span className="text-xs font-bold text-slate-900">
                    Chapter Resources ({lResources.length})
                  </span>
                </div>
                <span className="text-[11px] text-slate-500">
                  Upload from computer, AWS S3 link, or Embed/External link
                </span>
              </div>

              {lResources.length > 0 && (
                <div className="space-y-2">
                  {lResources.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold uppercase text-slate-600">
                            {r.sourceType}
                          </span>
                          <span className="font-semibold text-slate-900 truncate">{r.title}</span>
                        </div>
                        <p className="truncate text-[11px] text-slate-400">{r.urlOrKey}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setLResources((prev) => prev.filter((item) => item.id !== r.id))
                        }
                        className="rounded p-1 text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div className="grid gap-2 sm:grid-cols-[1fr_140px]">
                <input
                  value={resTitle}
                  onChange={(e) => setResTitle(e.target.value)}
                  placeholder="Resource Title (e.g., Reflection Sheet)"
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                />
                <select
                  value={resSourceType}
                  onChange={(e) =>
                    setResSourceType(e.target.value as 'upload' | 'aws' | 'embed')
                  }
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                >
                  <option value="upload">Upload File</option>
                  <option value="aws">AWS S3 Link</option>
                  <option value="embed">Embed / URL</option>
                </select>
              </div>

              {resSourceType === 'upload' ? (
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-white py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                  <Upload className="h-3.5 w-3.5 text-blue-600" />
                  {uploadingResourceFile ? 'Uploading resource...' : 'Choose file from computer to attach'}
                  <input type="file" onChange={handleResourceFileUpload} className="hidden" />
                </label>
              ) : (
                <div className="flex gap-2">
                  <input
                    value={resUrlOrKey}
                    onChange={(e) => setResUrlOrKey(e.target.value)}
                    placeholder={
                      resSourceType === 'aws'
                        ? 'AWS S3 key or CloudFront URL'
                        : 'https://... embed or external link'
                    }
                    className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleAddManualResource}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    <Link2 className="h-3.5 w-3.5" /> Add
                  </button>
                </div>
              )}
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Drip Unlock Day (0 = Immediate)
                </label>
                <input
                  type="number"
                  min={0}
                  value={lDripDay}
                  onChange={(e) => setLDripDay(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2">
                <div>
                  <p className="text-xs font-semibold text-slate-900">Free Preview Chapter</p>
                  <p className="text-[11px] text-slate-500">Allow non-enrolled visitors to view</p>
                </div>
                <input
                  type="checkbox"
                  checked={lIsPreview}
                  onChange={(e) => setLIsPreview(e.target.checked)}
                  className="h-4 w-4 accent-blue-600"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Assignment Prompt (Optional)
              </label>
              <input
                value={lAssignmentPrompt}
                onChange={(e) => setLAssignmentPrompt(e.target.value)}
                placeholder="e.g., Share your 15-minute ritual plan in the reflection box..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Key Takeaways (One per line)
              </label>
              <textarea
                rows={2}
                value={lTakeawaysText}
                onChange={(e) => setLTakeawaysText(e.target.value)}
                placeholder="Put your phone in another room&#10;Ask one open-ended question"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setLessonModalOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Chapter'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* FLIPBOOK EDITOR MODAL */}
      {fbEditorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveFlipbook}
            className="w-full max-w-3xl rounded-2xl bg-white p-6 shadow-2xl space-y-4 my-8"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                {editingFlipbookId ? 'Edit Flipbook eBook' : 'Create Flipbook eBook'}
              </h3>
              <button
                type="button"
                onClick={() => setFbEditorOpen(false)}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                Close
              </button>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Flipbook Title
                </label>
                <input
                  required
                  value={fbTitle}
                  onChange={(e) => setFbTitle(e.target.value)}
                  placeholder="e.g., The Fatherhood Playbook"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  AWS S3 PDF Key (Optional)
                </label>
                <input
                  value={fbS3PdfKey}
                  onChange={(e) => setFbS3PdfKey(e.target.value)}
                  placeholder="ebooks/fatherhood-playbook.pdf"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Description</label>
              <input
                value={fbDescription}
                onChange={(e) => setFbDescription(e.target.value)}
                placeholder="Short summary for students"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>

            <div className="space-y-3 max-h-[45vh] overflow-y-auto pr-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">
                  Flipbook Pages ({fbPages.length})
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setFbPages((prev) => [
                      ...prev,
                      {
                        pageNumber: prev.length + 1,
                        heading: `Page ${prev.length + 1}`,
                        body: '',
                        callout: '',
                      },
                    ])
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1 text-xs font-semibold text-white"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Page
                </button>
              </div>

              {fbPages.map((pg, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700">Page {idx + 1}</span>
                    {fbPages.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setFbPages((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-xs font-semibold text-red-600"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <input
                    value={pg.heading}
                    onChange={(e) =>
                      setFbPages((prev) =>
                        prev.map((p, i) => (i === idx ? { ...p, heading: e.target.value } : p))
                      )
                    }
                    placeholder="Page Heading"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold"
                  />
                  <textarea
                    rows={3}
                    value={pg.body}
                    onChange={(e) =>
                      setFbPages((prev) =>
                        prev.map((p, i) => (i === idx ? { ...p, body: e.target.value } : p))
                      )
                    }
                    placeholder="Page content..."
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                  />
                  <input
                    value={pg.callout ?? ''}
                    onChange={(e) =>
                      setFbPages((prev) =>
                        prev.map((p, i) => (i === idx ? { ...p, callout: e.target.value } : p))
                      )
                    }
                    placeholder="Optional reflection callout box"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs"
                  />
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setFbEditorOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Flipbook'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
