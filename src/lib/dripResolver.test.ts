import assert from 'node:assert/strict';
import test from 'node:test';
import type { Module } from '../types/sda.ts';
import { resolveSectionRelease } from './dripResolver.ts';

function makeMod(id: string, title: string, overrides: Partial<Module> = {}): Module {
  return {
    id,
    courseId: 'c-1',
    title,
    position: 1,
    lessons: [
      {
        id: `${id}-l1`,
        moduleId: id,
        courseId: 'c-1',
        title: 'Lesson 1',
        summary: '',
        vimeoVideoId: '',
        durationSeconds: 300,
        position: 1,
        isPreview: false,
        keyTakeaways: [],
      },
    ],
    ...overrides,
  };
}

test('LM-04: Enrollment-based drip respects org timezone midnight boundary (Asia/Kolkata)', () => {
  // Enrolled on 2027-01-01 10:00 IST (04:30 UTC). Offset 1 day => unlocks 2027-01-02 00:00 IST (2027-01-01 18:30 UTC)
  const mod = makeMod('m2', 'Day 1 Section', {
    dripMode: 'enrollment_offset',
    dripOffsetDays: 1,
  });

  const beforeMidnightIst = new Date('2027-01-01T18:29:00Z'); // 23:59 IST
  const locked = resolveSectionRelease({
    module: mod,
    progress: {},
    dripAnchorAt: '2027-01-01T04:30:00Z',
    timeZone: 'Asia/Kolkata',
    now: beforeMidnightIst,
  });
  assert.equal(locked.released, false);
  assert.equal(locked.reasonCode, 'ENROLLMENT_OFFSET_LOCKED');

  const afterMidnightIst = new Date('2027-01-01T18:31:00Z'); // 00:01 IST on Jan 2
  const unlocked = resolveSectionRelease({
    module: mod,
    progress: {},
    dripAnchorAt: '2027-01-01T04:30:00Z',
    timeZone: 'Asia/Kolkata',
    now: afterMidnightIst,
  });
  assert.equal(unlocked.released, true);
});

test('LM-05: Completion-based drip blocks section when previous section is incomplete', () => {
  const prev = makeMod('m1', 'Week 1');
  const next = makeMod('m2', 'Week 2', { dripMode: 'previous_section' });

  const blocked = resolveSectionRelease({
    module: next,
    previousModule: prev,
    progress: {},
  });
  assert.equal(blocked.released, false);
  assert.equal(blocked.reasonCode, 'PREVIOUS_SECTION_INCOMPLETE');

  const allowed = resolveSectionRelease({
    module: next,
    previousModule: prev,
    progress: {
      'm1-l1': { lessonId: 'm1-l1', completed: true, watchedSeconds: 300 },
    },
  });
  assert.equal(allowed.released, true);
});

test('Specific-date drip blocks before release date and unlocks after', () => {
  const mod = makeMod('m3', 'Cohort Live', {
    dripMode: 'specific_date',
    dripReleaseAt: '2027-02-01T09:00:00Z',
  });

  const before = resolveSectionRelease({
    module: mod,
    progress: {},
    now: new Date('2027-01-31T23:59:59Z'),
  });
  assert.equal(before.released, false);
  assert.equal(before.reasonCode, 'SPECIFIC_DATE_LOCKED');

  const after = resolveSectionRelease({
    module: mod,
    progress: {},
    now: new Date('2027-02-01T09:00:01Z'),
  });
  assert.equal(after.released, true);
});
