import type { Entitlement } from '../types/sda';

export interface AccessResolution {
  allowed: boolean;
  reasonCode: 'ADMIN_ROLE' | 'ACTIVE_GRANT' | 'NO_ACTIVE_GRANT' | 'FREE_PREVIEW';
  activeGrantCount: number;
}

/**
 * Resolves whether a user has access to a course from one or more independent grants.
 * - Admin role always has access.
 * - Multiple grants can unlock the same course; revoking or expiring one source
 *   preserves access as long as at least one other grant is active and within [startsAt, expiresAt).
 * - Hiding an offering from discovery does not affect existing grants.
 */
export function resolveCourseAccess(
  params: {
    userId: string;
    userRole: string;
    courseId: string;
    entitlements: Entitlement[];
    now?: Date;
  }
): AccessResolution {
  const { userId, userRole, courseId, entitlements, now = new Date() } = params;

  if (userRole === 'admin') {
    return { allowed: true, reasonCode: 'ADMIN_ROLE', activeGrantCount: 1 };
  }

  const activeGrants = entitlements.filter((e) => {
    if (e.userId !== userId || e.courseId !== courseId) return false;
    if (e.status !== 'active' || e.revokedAt) return false;
    if (e.startsAt && new Date(e.startsAt) > now) return false;
    if (e.expiresAt && new Date(e.expiresAt) <= now) return false;
    return true;
  });

  if (activeGrants.length > 0) {
    return {
      allowed: true,
      reasonCode: 'ACTIVE_GRANT',
      activeGrantCount: activeGrants.length,
    };
  }

  return {
    allowed: false,
    reasonCode: 'NO_ACTIVE_GRANT',
    activeGrantCount: 0,
  };
}

export function resolveLessonAccess(params: {
  userId: string;
  userRole: string;
  courseId: string;
  isPreview: boolean;
  entitlements: Entitlement[];
  now?: Date;
}): AccessResolution {
  const courseRes = resolveCourseAccess(params);
  if (courseRes.allowed) return courseRes;
  if (params.isPreview) {
    return { allowed: true, reasonCode: 'FREE_PREVIEW', activeGrantCount: 0 };
  }
  return courseRes;
}
