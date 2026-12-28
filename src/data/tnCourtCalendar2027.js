/**
 * Exact 2027 Attendance Register Calendar extracted from the user's Drive PDF:
 * https://drive.google.com/file/d/1nnEmhXWDztgBvlVEb9B3dxhV1Jzl63E3/view?usp=drivesdk
 *
 * Full-year 2027 verified breakdown (365 days):
 *  - 251 Working Days (includes 11 compensating Working Saturdays marked "(W)")
 *  - 29 Holidays (22 Public/Festival Holidays + 7 Court Holidays)
 *  - 85 Non-holiday Saturday/Sunday Week-Offs
 *  - 114 Total Full-Day Study Off Days
 */

export const TN_COURT_CALENDAR_META = {
  id: 'tn_court_2027_pdf',
  year: 2027,
  title: '2027 Court Holiday & Attendance Calendar',
  sourceFileId: '1nnEmhXWDztgBvlVEb9B3dxhV1Jzl63E3',
  sourceFileName: 'Attendance Register 2027 (Court Holidays & Working Saturdays).pdf',
  sourceFileUrl: 'https://drive.google.com/file/d/1nnEmhXWDztgBvlVEb9B3dxhV1Jzl63E3/view?usp=drivesdk',
  totalDays: 365,
  workingDays: 251,
  workingSaturdaysCount: 11,
  holidaysCount: 29,
  courtHolidaysCount: 7,
  weekOffDays: 85,
  totalOffDays: 114
};

export const TN_COURT_HOLIDAYS_2027 = [
  { date: '2027-01-01', weekday: 'Fri', label: "New Year's Day", kind: 'public' },
  { date: '2027-01-08', weekday: 'Fri', label: 'Court Holiday', kind: 'court' },
  { date: '2027-01-14', weekday: 'Thu', label: 'Court Holiday (Pongal Eve)', kind: 'court' },
  { date: '2027-01-15', weekday: 'Fri', label: 'Pongal', kind: 'public' },
  { date: '2027-01-16', weekday: 'Sat', label: 'Thiruvalluvar Day', kind: 'public' },
  { date: '2027-01-17', weekday: 'Sun', label: 'Uzhavar Thirunal', kind: 'public' },
  { date: '2027-01-18', weekday: 'Mon', label: 'Court Holiday (Post-Pongal)', kind: 'court' },
  { date: '2027-01-22', weekday: 'Fri', label: 'Thai Poosam', kind: 'public' },
  { date: '2027-01-26', weekday: 'Tue', label: 'Republic Day', kind: 'public' },
  { date: '2027-03-10', weekday: 'Wed', label: "Ramzan (Idu'l Fitr)", kind: 'public' },
  { date: '2027-03-26', weekday: 'Fri', label: 'Good Friday', kind: 'public' },
  { date: '2027-04-07', weekday: 'Wed', label: "Telugu New Year's Day", kind: 'public' },
  { date: '2027-04-14', weekday: 'Wed', label: 'Tamil New Year / Ambedkar Jayanti', kind: 'public' },
  { date: '2027-04-19', weekday: 'Mon', label: 'Mahaveer Jayanthi', kind: 'public' },
  { date: '2027-05-01', weekday: 'Sat', label: 'May Day', kind: 'public' },
  { date: '2027-05-17', weekday: 'Mon', label: 'Bakrid (Idul Zuha)', kind: 'public' },
  { date: '2027-06-14', weekday: 'Mon', label: 'Court Holiday', kind: 'court' },
  { date: '2027-06-15', weekday: 'Tue', label: 'Muharram', kind: 'public' },
  { date: '2027-08-15', weekday: 'Sun', label: 'Independence Day / Milad-un-Nabi', kind: 'public' },
  { date: '2027-08-25', weekday: 'Wed', label: 'Krishna Jayanthi', kind: 'public' },
  { date: '2027-09-03', weekday: 'Fri', label: 'Court Holiday', kind: 'court' },
  { date: '2027-09-04', weekday: 'Sat', label: 'Vinayakar Chathurthi', kind: 'public' },
  { date: '2027-10-02', weekday: 'Sat', label: 'Gandhi Jayanti', kind: 'public' },
  { date: '2027-10-08', weekday: 'Fri', label: 'Ayutha Pooja', kind: 'public' },
  { date: '2027-10-09', weekday: 'Sat', label: 'Vijaya Dasami', kind: 'public' },
  { date: '2027-10-27', weekday: 'Wed', label: 'Court Holiday (Deepavali Eve)', kind: 'court' },
  { date: '2027-10-28', weekday: 'Thu', label: 'Deepavali', kind: 'public' },
  { date: '2027-10-29', weekday: 'Fri', label: 'Court Holiday (Post-Deepavali)', kind: 'court' },
  { date: '2027-12-25', weekday: 'Sat', label: 'Christmas', kind: 'public' }
];

export const TN_COURT_WORKING_SATURDAYS_2027 = [
  { date: '2027-02-06', weekday: 'Sat', label: 'Working Saturday (W)' },
  { date: '2027-03-06', weekday: 'Sat', label: 'Working Saturday (W)' },
  { date: '2027-04-03', weekday: 'Sat', label: 'Working Saturday (W)' },
  { date: '2027-06-05', weekday: 'Sat', label: 'Working Saturday (W)' },
  { date: '2027-06-19', weekday: 'Sat', label: 'Working Saturday (W)' },
  { date: '2027-07-03', weekday: 'Sat', label: 'Working Saturday (W)' },
  { date: '2027-08-07', weekday: 'Sat', label: 'Working Saturday (W)' },
  { date: '2027-09-25', weekday: 'Sat', label: 'Working Saturday (W)' },
  { date: '2027-10-23', weekday: 'Sat', label: 'Working Saturday (W)' },
  { date: '2027-11-06', weekday: 'Sat', label: 'Working Saturday (W)' },
  { date: '2027-12-04', weekday: 'Sat', label: 'Working Saturday (W)' }
];

export const TN_COURT_LONG_WEEKENDS_2027 = [
  { start: '2027-01-01', end: '2027-01-03', days: 3, title: "New Year's Weekend" },
  { start: '2027-01-08', end: '2027-01-10', days: 3, title: 'Court Holiday Weekend' },
  { start: '2027-01-14', end: '2027-01-18', days: 5, title: 'Pongal Mega Study Block' },
  { start: '2027-01-22', end: '2027-01-24', days: 3, title: 'Thai Poosam Weekend' },
  { start: '2027-03-26', end: '2027-03-28', days: 3, title: 'Good Friday Weekend' },
  { start: '2027-04-17', end: '2027-04-19', days: 3, title: 'Mahaveer Jayanthi Weekend' },
  { start: '2027-05-15', end: '2027-05-17', days: 3, title: 'Bakrid Weekend' },
  { start: '2027-06-12', end: '2027-06-15', days: 4, title: 'Muharram 4-Day Block' },
  { start: '2027-09-03', end: '2027-09-05', days: 3, title: 'Vinayakar Chathurthi Weekend' },
  { start: '2027-10-08', end: '2027-10-10', days: 3, title: 'Ayutha Pooja / Vijaya Dasami' },
  { start: '2027-10-27', end: '2027-10-31', days: 5, title: 'Deepavali Mega Study Block' }
];

/**
 * Generates the complete 365-day status dictionary ('YYYY-MM-DD' -> { status, label, raw })
 * directly matching the uploaded 2027 Attendance Register PDF.
 */
export function buildTnCourt2027DaysMap() {
  const map = {};
  const holidayByDate = new Map(TN_COURT_HOLIDAYS_2027.map((h) => [h.date, h]));
  const workingSatSet = new Set(TN_COURT_WORKING_SATURDAYS_2027.map((w) => w.date));

  for (let d = new Date(2027, 0, 1); d.getFullYear() === 2027; d.setDate(d.getDate() + 1)) {
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const key = `2027-${mm}-${dd}`;
    const dow = d.getDay();

    const hol = holidayByDate.get(key);
    if (hol) {
      map[key] = {
        status: 'holiday',
        label: hol.label,
        raw: hol.kind === 'court' ? 'COURT HOLIDAY' : hol.label.toUpperCase()
      };
      continue;
    }

    if (workingSatSet.has(key)) {
      map[key] = {
        status: 'working',
        label: 'Working Sat (W)',
        raw: '(W) WORKING SATURDAY'
      };
      continue;
    }

    if (dow === 0 || dow === 6) {
      map[key] = {
        status: 'weekoff',
        label: dow === 0 ? 'Sunday' : 'Saturday',
        raw: dow === 0 ? 'SUNDAY' : 'SATURDAY'
      };
      continue;
    }

    map[key] = {
      status: 'working',
      label: 'Working',
      raw: 'WORKING'
    };
  }

  return map;
}
