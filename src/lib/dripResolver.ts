import type { Lesson, LessonProgress, Module } from '../types/sda';

export type SectionDripMode = 'none' | 'previous_section' | 'enrollment_offset' | 'specific_date';

export interface DripResolution {
  released: boolean;
  reasonCode:
    | 'IMMEDIATE'
    | 'ADMIN_BYPASS'
    | 'PREVIOUS_SECTION_INCOMPLETE'
    | 'ENROLLMENT_OFFSET_LOCKED'
    | 'SPECIFIC_DATE_LOCKED'
    | 'LESSON_DAY_LOCKED';
  unlockAt?: string;
  message?: string;
}

/**
 * Computes the UTC instant corresponding to N days after `anchorIso`
 * normalized to midnight in `timeZone` (default Asia/Kolkata, UTC+05:30).
 */
export function computeOffsetUnlockInstant(
  anchorIso: string,
  offsetDays: number,
  timeZone = 'Asia/Kolkata'
): Date {
  const anchor = new Date(anchorIso);
  if (offsetDays <= 0) return anchor;

  // Format anchor date in org timezone as YYYY-MM-DD
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(anchor);

  const y = Number(parts.find((p) => p.type === 'year')?.value ?? anchor.getUTCFullYear());
  const m = Number(parts.find((p) => p.type === 'month')?.value ?? anchor.getUTCMonth() + 1);
  const d = Number(parts.find((p) => p.type === 'day')?.value ?? anchor.getUTCDate());

  // Compute UTC midnight for (y, m, d + offsetDays), then shift by timezone offset
  const targetUtcMidnight = Date.UTC(y, m - 1, d + offsetDays, 0, 0, 0, 0);
  // Determine timezone offset in ms at target date
  const tzString = new Date(targetUtcMidnight).toLocaleString('en-US', {
    timeZone,
    timeZoneName: 'shortOffset',
  });
  const match = tzString.match(/GMT([+-])(\d{1,2})(?::(\d{2}))?/);
  let offsetMs = 0;
  if (match) {
    const sign = match[1] === '+' ? 1 : -1;
    const hrs = Number(match[2]);
    const mins = Number(match[3] ?? 0);
    offsetMs = sign * (hrs * 60 + mins) * 60 * 1000;
  }
  return new Date(targetUtcMidnight - offsetMs);
}

export function resolveSectionRelease(params: {
  module: Module;
  previousModule?: Module;
  progress: Record<string, LessonProgress>;
  dripAnchorAt?: string;
  userRole?: string;
  timeZone?: string;
  now?: Date;
}): DripResolution {
  const {
    module,
    previousModule,
    progress,
    dripAnchorAt,
    userRole,
    timeZone = 'Asia/Kolkata',
    now = new Date(),
  } = params;

  if (userRole === 'admin') {
    return { released: true, reasonCode: 'ADMIN_BYPASS' };
  }

  const mode: SectionDripMode = module.dripMode ?? 'none';

  if (mode === 'none') {
    return { released: true, reasonCode: 'IMMEDIATE' };
  }

  if (mode === 'previous_section') {
    if (!previousModule || previousModule.lessons.length === 0) {
      return { released: true, reasonCode: 'IMMEDIATE' };
    }
    const allComplete = previousModule.lessons.every((l) => Boolean(progress[l.id]?.completed));
    if (!allComplete) {
      return {
        released: false,
        reasonCode: 'PREVIOUS_SECTION_INCOMPLETE',
        message: `Complete all lessons in "${previousModule.title}" to unlock this section.`,
      };
    }
    return { released: true, reasonCode: 'IMMEDIATE' };
  }

  if (mode === 'enrollment_offset') {
    const offsetDays = module.dripOffsetDays ?? 0;
    if (offsetDays <= 0) return { released: true, reasonCode: 'IMMEDIATE' };
    const anchor = dripAnchorAt ?? now.toISOString();
    const unlockDate = computeOffsetUnlockInstant(anchor, offsetDays, timeZone);
    if (now < unlockDate) {
      return {
        released: false,
        reasonCode: 'ENROLLMENT_OFFSET_LOCKED',
        unlockAt: unlockDate.toISOString(),
        message: `Unlocks ${offsetDays} day(s) after enrollment (${unlockDate.toLocaleDateString()}).`,
      };
    }
    return { released: true, reasonCode: 'IMMEDIATE' };
  }

  if (mode === 'specific_date') {
    if (!module.dripReleaseAt) return { released: true, reasonCode: 'IMMEDIATE' };
    const releaseDate = new Date(module.dripReleaseAt);
    if (now < releaseDate) {
      return {
        released: false,
        reasonCode: 'SPECIFIC_DATE_LOCKED',
        unlockAt: releaseDate.toISOString(),
        message: `Scheduled to unlock on ${releaseDate.toLocaleString()}.`,
      };
    }
    return { released: true, reasonCode: 'IMMEDIATE' };
  }

  return { released: true, reasonCode: 'IMMEDIATE' };
}

export function resolveLessonDrip(params: {
  lesson: Lesson;
  module: Module;
  previousModule?: Module;
  progress: Record<string, LessonProgress>;
  dripAnchorAt?: string;
  userRole?: string;
  timeZone?: string;
  now?: Date;
}): DripResolution {
  const secRes = resolveSectionRelease(params);
  if (!secRes.released) return secRes;

  const { lesson, dripAnchorAt, userRole, timeZone = 'Asia/Kolkata', now = new Date() } = params;
  if (userRole === 'admin') return { released: true, reasonCode: 'ADMIN_BYPASS' };

  const dripDay = lesson.dripDay ?? 0;
  if (dripDay > 0) {
    const anchor = dripAnchorAt ?? now.toISOString();
    const unlockDate = computeOffsetUnlockInstant(anchor, dripDay, timeZone);
    if (now < unlockDate) {
      return {
        released: false,
        reasonCode: 'LESSON_DAY_LOCKED',
        unlockAt: unlockDate.toISOString(),
        message: `Drip Schedule: Unlocks on Day ${dripDay} (${unlockDate.toLocaleDateString()}).`,
      };
    }
  }

  return { released: true, reasonCode: 'IMMEDIATE' };
}
