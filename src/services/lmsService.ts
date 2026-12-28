import { MOCK_COURSES } from '../data/mockCourses';
import type {
  CartItem,
  CheckoutInput,
  Course,
  Enrollment,
  EnrollmentTier,
  UserProfile,
} from '../types/lms';

/**
 * Clean service layer for Atelier Academy LMS.
 *
 * Currently backed by localStorage + mock data so the entire catalog,
 * checkout, and lesson player work offline. When migrating to Lovable Cloud
 * / Supabase, swap the implementations below with `supabase.from(...)` calls
 * and edge functions without touching UI components.
 */

const STORAGE_KEYS = {
  enrollments: 'atelier_lms_enrollments_v1',
  cart: 'atelier_lms_cart_v1',
  profile: 'atelier_lms_profile_v1',
} as const;

const DEFAULT_PROFILE: UserProfile = {
  name: 'Aarav Mehta',
  email: 'aarav@example.com',
};

const SEED_ENROLLMENTS: Enrollment[] = [
  {
    id: 'enr-seed-1',
    courseId: 'course-2',
    tier: 'self_paced',
    enrolledAt: '2026-12-15T10:00:00.000Z',
    amountPaid: 129,
    completedLessonIds: ['l-2-1-1'],
    lastAccessedLessonId: 'l-2-1-2',
  },
];

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

export const lmsService = {
  getCourses(): Course[] {
    return MOCK_COURSES;
  },

  getCourseBySlug(slug: string): Course | undefined {
    return MOCK_COURSES.find((c) => c.slug === slug);
  },

  getCourseById(id: string): Course | undefined {
    return MOCK_COURSES.find((c) => c.id === id);
  },

  getProfile(): UserProfile {
    return readJson<UserProfile>(STORAGE_KEYS.profile, DEFAULT_PROFILE);
  },

  saveProfile(profile: UserProfile): void {
    writeJson(STORAGE_KEYS.profile, profile);
  },

  getCart(): CartItem[] {
    return readJson<CartItem[]>(STORAGE_KEYS.cart, []);
  },

  saveCart(cart: CartItem[]): void {
    writeJson(STORAGE_KEYS.cart, cart);
  },

  getEnrollments(): Enrollment[] {
    const existing = localStorage.getItem(STORAGE_KEYS.enrollments);
    if (!existing) {
      writeJson(STORAGE_KEYS.enrollments, SEED_ENROLLMENTS);
      return SEED_ENROLLMENTS;
    }
    return readJson<Enrollment[]>(STORAGE_KEYS.enrollments, SEED_ENROLLMENTS);
  },

  saveEnrollments(enrollments: Enrollment[]): void {
    writeJson(STORAGE_KEYS.enrollments, enrollments);
  },

  calculateItemPrice(course: Course, tier: EnrollmentTier): number {
    return tier === 'cohort' ? course.cohortPrice : course.selfPacedPrice;
  },

  validatePromoCode(code: string): { valid: boolean; discountRate: number; label: string } {
    const normalized = code.trim().toUpperCase();
    if (normalized === 'COHORT20') {
      return { valid: true, discountRate: 0.2, label: '20% Cohort Early-Bird' };
    }
    if (normalized === 'WELCOME10') {
      return { valid: true, discountRate: 0.1, label: '10% Welcome Credit' };
    }
    return { valid: false, discountRate: 0, label: '' };
  },

  completeCheckout(
    cart: CartItem[],
    input: CheckoutInput
  ): { createdEnrollments: Enrollment[]; totalPaid: number } {
    const current = this.getEnrollments();
    const promo = input.promoCode ? this.validatePromoCode(input.promoCode) : null;
    const multiplier = promo?.valid ? 1 - promo.discountRate : 1;

    let totalPaid = 0;
    const newEnrollments: Enrollment[] = [];

    for (const item of cart) {
      const course = this.getCourseById(item.courseId);
      if (!course) continue;
      if (current.some((e) => e.courseId === item.courseId)) continue;

      const base = this.calculateItemPrice(course, item.tier);
      const finalPrice = Math.round(base * multiplier);
      totalPaid += finalPrice;

      const firstLesson = course.modules[0]?.lessons[0]?.id;
      newEnrollments.push({
        id: `enr-${Date.now()}-${item.courseId}`,
        courseId: item.courseId,
        tier: item.tier,
        enrolledAt: new Date().toISOString(),
        cohortLabel: item.tier === 'cohort' ? `Cohort starting ${course.nextCohortDate}` : undefined,
        amountPaid: finalPrice,
        completedLessonIds: [],
        lastAccessedLessonId: firstLesson,
      });
    }

    const updated = [...current, ...newEnrollments];
    this.saveEnrollments(updated);
    this.saveCart([]);
    this.saveProfile({ name: input.fullName, email: input.email });

    return { createdEnrollments: newEnrollments, totalPaid };
  },
};
