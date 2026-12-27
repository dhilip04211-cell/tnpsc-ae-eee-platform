// Official YCT Capsule Notes (174 mapped pages) starting pages by Code 400 Unit
export const UNIT_DEFAULT_NOTE_PAGE = {
  1: 3,   // Electrical Circuits (Network Theory)
  2: 14,  // Electric and Magnetic Fields
  3: 31,  // Measurements and Instrumentation
  4: 136, // Control Systems
  5: 107, // Electrical Machines
  6: 48,  // Power Systems
  7: 154, // Analog and Digital Electronics
  8: 127, // Power Electronics and Drives
  9: 142, // Digital Processors and Communication
  10: 98  // Renewable Energy Sources and Storage Devices
};

export function getDefaultNotePage(unitNumber) {
  const n = Number(unitNumber || 1);
  return UNIT_DEFAULT_NOTE_PAGE[n] || 3;
}

export function getNoteDeepLink({ unitNumber = 1, page = null } = {}) {
  const u = Math.min(10, Math.max(1, Number(unitNumber || 1)));
  const p = Number(page || 0) > 0 && Number(page) <= 209 ? Number(page) : getDefaultNotePage(u);
  return `/unit/${u}?tab=notes&page=${p}`;
}
