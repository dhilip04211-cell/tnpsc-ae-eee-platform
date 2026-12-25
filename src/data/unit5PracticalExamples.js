import { UNIT5_EXAMPLES_PART1 } from './unit5ExamplesPart1';
import { UNIT5_EXAMPLES_PART2 } from './unit5ExamplesPart2';

export const UNIT5_PRACTICAL_EXAMPLES = {
  ...UNIT5_EXAMPLES_PART1,
  ...UNIT5_EXAMPLES_PART2
};

export function getPracticalExample(sceneId) {
  return UNIT5_PRACTICAL_EXAMPLES[sceneId] || null;
}
