import type { CommunityGroup } from '../types/sda';

export interface ScheduledPostRecord {
  id: string;
  spaceSlug: string;
  groupId?: string;
  title: string;
  body: string;
  scheduledFor: string;
  status: 'scheduled' | 'published' | 'canceled';
  publishedPostId?: string;
}

/**
 * CE-11: Announcement-only rooms reject posts from non-admin members.
 */
export function canMemberPostInGroup(
  userRole: string,
  group?: CommunityGroup
): { allowed: boolean; reason?: string } {
  if (userRole === 'admin') return { allowed: true };
  if (group?.isAnnouncementOnly) {
    return {
      allowed: false,
      reason: 'This space is announcement-only. Only admins can publish new posts here.',
    };
  }
  return { allowed: true };
}

/**
 * CE-12: Audience inclusion/exclusion for private groups (exclusion wins over inclusion).
 */
export function canAccessCommunityGroup(params: {
  userRole: string;
  userOfferIds: string[];
  group: CommunityGroup;
}): boolean {
  const { userRole, userOfferIds, group } = params;
  if (userRole === 'admin') return true;

  const excluded = group.excludedOfferIds ?? [];
  if (excluded.some((oid) => userOfferIds.includes(oid))) {
    return false; // exclusion wins
  }

  const allowed = group.allowedOfferIds ?? [];
  if (allowed.length > 0) {
    return allowed.some((oid) => userOfferIds.includes(oid));
  }

  return true;
}

/**
 * CE-10: Idempotently claims due scheduled posts without double-publishing on retries.
 */
export function claimDueScheduledPosts(
  posts: ScheduledPostRecord[],
  now = new Date()
): { toPublish: ScheduledPostRecord[]; nextPosts: ScheduledPostRecord[] } {
  const toPublish: ScheduledPostRecord[] = [];
  const nextPosts = posts.map((p) => {
    if (p.status === 'scheduled' && !p.publishedPostId && new Date(p.scheduledFor) <= now) {
      toPublish.push(p);
      return {
        ...p,
        status: 'published' as const,
        publishedPostId: `pub-${p.id}`,
      };
    }
    return p;
  });
  return { toPublish, nextPosts };
}
