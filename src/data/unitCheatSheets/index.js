import { CHEAT_SHEETS_PART_A } from './partA';
import { CHEAT_SHEETS_PART_B } from './partB';
import { CHEAT_SHEETS_PART_C } from './partC';

export const UNIT_CHEAT_SHEETS = {
  ...CHEAT_SHEETS_PART_A,
  ...CHEAT_SHEETS_PART_B,
  ...CHEAT_SHEETS_PART_C
};

export function getUnitCheatSheet(unitNumber) {
  return UNIT_CHEAT_SHEETS[Number(unitNumber)] || null;
}
