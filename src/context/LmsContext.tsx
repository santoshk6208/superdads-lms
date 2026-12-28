import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { lmsService } from '../services/lmsService';
import type {
  CartItem,
  CheckoutInput,
  Course,
  Enrollment,
  EnrollmentTier,
  UserProfile,
} from '../types/lms';

interface LmsContextValue {
  courses: Course[];
  cart: CartItem[];
  enrollments: Enrollment[];
  profile: UserProfile;
  isEnrolled: (courseId: string) => boolean;
  getEnrollment: (courseId: string) => Enrollment | undefined;
  addToCart: (courseId: string, tier: EnrollmentTier) => void;
  updateCartTier: (courseId: string, tier: EnrollmentTier) => void;
  removeFromCart: (courseId: string) => void;
  completeCheckout: (input: CheckoutInput) => { createdEnrollments: Enrollment[]; totalPaid: number };
  toggleLessonComplete: (courseId: string, lessonId: string) => void;
  setLastAccessedLesson: (courseId: string, lessonId: string) => void;
  getCourseProgress: (courseId: string) => { completed: number; total: number; percent: number };
}

const LmsContext = createContext<LmsContextValue | null>(null);

export function LmsProvider({ children }: { children: ReactNode }) {
  const courses = useMemo(() => lmsService.getCourses(), []);
  const [cart, setCart] = useState<CartItem[]>(() => lmsService.getCart());
  const [enrollments, setEnrollments] = useState<Enrollment[]>(() => lmsService.getEnrollments());
  const [profile, setProfile] = useState<UserProfile>(() => lmsService.getProfile());

  const isEnrolled = (courseId: string) =>
    enrollments.some((enrollment) => enrollment.courseId === courseId);

  const getEnrollment = (courseId: string) =>
    enrollments.find((enrollment) => enrollment.courseId === courseId);

  const addToCart = (courseId: string, tier: EnrollmentTier) => {
    if (isEnrolled(courseId)) return;
    setCart((prev) => {
      const exists = prev.some((item) => item.courseId === courseId);
      const next = exists
        ? prev.map((item) => (item.courseId === courseId ? { ...item, tier } : item))
        : [...prev, { courseId, tier }];
      lmsService.saveCart(next);
      return next;
    });
  };

  const updateCartTier = (courseId: string, tier: EnrollmentTier) => {
    setCart((prev) => {
      const next = prev.map((item) => (item.courseId === courseId ? { ...item, tier } : item));
      lmsService.saveCart(next);
      return next;
    });
  };

  const removeFromCart = (courseId: string) => {
    setCart((prev) => {
      const next = prev.filter((item) => item.courseId !== courseId);
      lmsService.saveCart(next);
      return next;
    });
  };

  const completeCheckout = (input: CheckoutInput) => {
    const result = lmsService.completeCheckout(cart, input);
    setEnrollments(lmsService.getEnrollments());
    setCart([]);
    setProfile({ name: input.fullName, email: input.email });
    return result;
  };

  const toggleLessonComplete = (courseId: string, lessonId: string) => {
    setEnrollments((prev) => {
      const next = prev.map((enrollment) => {
        if (enrollment.courseId !== courseId) return enrollment;
        const alreadyDone = enrollment.completedLessonIds.includes(lessonId);
        const completedLessonIds = alreadyDone
          ? enrollment.completedLessonIds.filter((id) => id !== lessonId)
          : [...enrollment.completedLessonIds, lessonId];
        return { ...enrollment, completedLessonIds };
      });
      lmsService.saveEnrollments(next);
      return next;
    });
  };

  const setLastAccessedLesson = (courseId: string, lessonId: string) => {
    setEnrollments((prev) => {
      const next = prev.map((enrollment) =>
        enrollment.courseId === courseId
          ? { ...enrollment, lastAccessedLessonId: lessonId }
          : enrollment
      );
      lmsService.saveEnrollments(next);
      return next;
    });
  };

  const getCourseProgress = (courseId: string) => {
    const course = courses.find((c) => c.id === courseId);
    const enrollment = getEnrollment(courseId);
    if (!course) return { completed: 0, total: 0, percent: 0 };
    const total = course.modules.reduce((acc, mod) => acc + mod.lessons.length, 0);
    const completed = enrollment ? enrollment.completedLessonIds.length : 0;
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { completed, total, percent };
  };

  return (
    <LmsContext.Provider
      value={{
        courses,
        cart,
        enrollments,
        profile,
        isEnrolled,
        getEnrollment,
        addToCart,
        updateCartTier,
        removeFromCart,
        completeCheckout,
        toggleLessonComplete,
        setLastAccessedLesson,
        getCourseProgress,
      }}
    >
      {children}
    </LmsContext.Provider>
  );
}

export function useLms() {
  const ctx = useContext(LmsContext);
  if (!ctx) {
    throw new Error('useLms must be used within an LmsProvider');
  }
  return ctx;
}
