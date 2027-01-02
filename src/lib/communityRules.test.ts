import assert from 'node:assert/strict';
import test from 'node:test';
import type { CommunityGroup } from '../types/sda.ts';
import {
  canAccessCommunityGroup,
  canMemberPostInGroup,
  claimDueScheduledPosts,
  type ScheduledPostRecord,
} from './communityRules.ts';

test('CE-11: Member cannot post in announcement-only room; admin can', () => {
  const group: CommunityGroup = {
    id: 'g-ann',
    slug: 'announcements',
    name: 'Announcements',
    description: 'Official updates',
    isPrivate: false,
    isAnnouncementOnly: true,
  };

  assert.equal(canMemberPostInGroup('member', group).allowed, false);
  assert.equal(canMemberPostInGroup('admin', group).allowed, true);
});

test('CE-12: Excluded offering wins over included offering for private group access', () => {
  const group: CommunityGroup = {
    id: 'g-vip',
    slug: 'vip',
    name: 'VIP Council',
    description: 'VIPs only',
    isPrivate: true,
    allowedOfferIds: ['offer-gold'],
    excludedOfferIds: ['offer-refunded-block'],
  };

  assert.equal(
    canAccessCommunityGroup({
      userRole: 'member',
      userOfferIds: ['offer-gold'],
      group,
    }),
    true
  );

  // Exclusion wins even when member also holds included offer
  assert.equal(
    canAccessCommunityGroup({
      userRole: 'member',
      userOfferIds: ['offer-gold', 'offer-refunded-block'],
      group,
    }),
    false
  );
});

test('CE-10: Retrying due scheduled-post worker publishes each due post at most once', () => {
  const queue: ScheduledPostRecord[] = [
    {
      id: 'sp-1',
      spaceSlug: 'general',
      title: 'Monday Check-in',
      body: 'How was your weekend?',
      scheduledFor: '2027-01-01T08:00:00Z',
      status: 'scheduled',
    },
  ];

  const firstRun = claimDueScheduledPosts(queue, new Date('2027-01-01T09:00:00Z'));
  assert.equal(firstRun.toPublish.length, 1);

  const retryRun = claimDueScheduledPosts(firstRun.nextPosts, new Date('2027-01-01T09:05:00Z'));
  assert.equal(retryRun.toPublish.length, 0);
});
