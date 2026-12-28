export type CourseCategory = 'Engineering' | 'AI Systems' | 'Product Design';

export type EnrollmentTier = 'self_paced' | 'cohort';

export interface Lesson {
  id: string;
  title: string;
  durationMinutes: number;
  type: 'video' | 'reading' | 'workshop';
  isFreePreview?: boolean;
  summary: string;
  keyTakeaways: string[];
  transcript: string;
  /** Optional external video URL; falls back to interactive studio player */
  videoUrl?: string;
}

export interface Module {
  id: string;
  title: string;
  description: string;
  lessons: Lesson[];
}

export interface Instructor {
  name: string;
  role: string;
  bio: string;
  initials: string;
}

export interface Course {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  category: CourseCategory;
  level: 'Intermediate' | 'Advanced' | 'All Levels';
  coverImage: string;
  instructor: Instructor;
  selfPacedPrice: number;
  cohortPrice: number;
  nextCohortDate: string;
  cohortSeatsLeft: number;
  totalHours: number;
  rating: number;
  enrolledCount: number;
  highlights: string[];
  modules: Module[];
}

export interface CartItem {
  courseId: string;
  tier: EnrollmentTier;
}

export interface Enrollment {
  id: string;
  courseId: string;
  tier: EnrollmentTier;
  enrolledAt: string;
  cohortLabel?: string;
  amountPaid: number;
  completedLessonIds: string[];
  lastAccessedLessonId?: string;
}

export interface CheckoutInput {
  fullName: string;
  email: string;
  company?: string;
  paymentMethod: 'card' | 'upi' | 'invoice';
  promoCode?: string;
}

export interface UserProfile {
  name: string;
  email: string;
}
