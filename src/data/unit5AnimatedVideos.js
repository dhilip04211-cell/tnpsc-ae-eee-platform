import { UNIT5_VIDEOS_PART1 } from './unit5VideosPart1';
import { UNIT5_VIDEOS_PART2 } from './unit5VideosPart2';

export const UNIT5_VIDEO_LESSONS = [...UNIT5_VIDEOS_PART1, ...UNIT5_VIDEOS_PART2];

export const UNIT5_VIDEO_CATEGORIES = [
  'All',
  'DC Machines',
  'Transformers',
  'Induction Machines',
  'Synchronous & Special'
];

export const UNIT5_TOTAL_SCENES = UNIT5_VIDEO_LESSONS.reduce(
  (sum, lesson) => sum + lesson.scenes.length,
  0
);

export const UNIT5_TOTAL_MINUTES = UNIT5_VIDEO_LESSONS.reduce(
  (sum, lesson) => sum + lesson.durationMin,
  0
);

export function getUnit5VideoBySlug(slug) {
  return UNIT5_VIDEO_LESSONS.find(l => l.slug === slug) || null;
}
