// Clock times as minutes since midnight, opening hours, and visit lengths.

export const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

export function toMinutes(hhmm) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm).trim());
  if (!m || Number(m[1]) > 24 || Number(m[2]) > 59) throw new Error(`Bad time "${hhmm}", expected HH:MM`);
  return Number(m[1]) * 60 + Number(m[2]);
}

export function formatTime(minutes) {
  const m = Math.round(minutes);
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

/** Weekday key ('mon'...) for an ISO date like 2027-03-15, independent of time zone. */
export function weekdayOf(isoDate) {
  const [y, mo, d] = isoDate.split('-').map(Number);
  return WEEKDAYS[new Date(Date.UTC(y, mo - 1, d)).getUTCDay()];
}

export function addDays(isoDate, n) {
  const [y, mo, d] = isoDate.split('-').map(Number);
  return new Date(Date.UTC(y, mo - 1, d + n)).toISOString().slice(0, 10);
}

/**
 * Opening hours for one weekday, or null if closed. Places without hours are treated as always open.
 *
 * Format (kept simple on purpose; OpenStreetMap's opening_hours syntax can be converted into it):
 *   hours: { default: ["10:00", "17:00"], fri: ["10:00", "21:00"], wed: null }
 *
 * @returns {{open:number, close:number} | null}
 */
export function openingWindow(place, weekday) {
  if (!place.hours) return { open: 0, close: 24 * 60 };
  const day = weekday in place.hours ? place.hours[weekday] : place.hours.default;
  if (!day) return null;
  return { open: toMinutes(day[0]), close: toMinutes(day[1]) };
}

// Typical visit lengths by category (OpenStreetMap key/value, as exported by the import step).
const VISIT_MINUTES = [
  [/museum|gallery/, 150],
  [/zoo|aquarium/, 120],
  [/restaurant|food_court/, 60],
  [/fast_food|cafe|deli/, 40],
  [/bakery|ice_cream/, 20],
  [/park|garden/, 50],
  [/station|bridge|viewpoint|attraction|monument/, 30],
  [/mall|books|shop/, 40],
];
const DEFAULT_VISIT_MINUTES = 45;

export function visitMinutes(place) {
  if (Number.isFinite(place.visitMinutes)) return place.visitMinutes;
  const category = place.category ?? '';
  return VISIT_MINUTES.find(([re]) => re.test(category))?.[1] ?? DEFAULT_VISIT_MINUTES;
}

export function isMealStop(place) {
  return /restaurant|fast_food|food_court|deli/.test(place.category ?? '');
}
