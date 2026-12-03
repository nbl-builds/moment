import { formatHour, getZonedParts, type DateInput } from '@moment/shared';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const LONG_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "Sat, 14 Dec" (Pakistan time). */
export function shortDay(input: DateInput): string {
  const p = getZonedParts(input);
  return `${DAYS[p.weekday]}, ${p.day} ${MONTHS[p.month - 1]}`;
}

/** "3 PM to 4 PM" (Pakistan time). */
export function hourRange(start: DateInput, end: DateInput): string {
  return `${formatHour(start)} to ${formatHour(end)}`;
}

/** "Tuesday, 24 Nov 2026, 3 PM to 4 PM" (Appointment Time on Confirm). */
export function appointmentLine(start: DateInput, end: DateInput): string {
  const p = getZonedParts(start);
  return `${LONG_DAYS[p.weekday]}, ${p.day} ${MONTHS[p.month - 1]} ${p.year}, ${hourRange(start, end)}`;
}

/** "3:00 PM" (Date and time boxes, "Choose 3:00 PM"; Pakistan time). */
export function clock(input: DateInput): string {
  const { hour, minute } = getZonedParts(input);
  return `${clockShort(hour, minute)} ${hour < 12 ? 'AM' : 'PM'}`;
}

/** "3:00" on the Pick a time buttons, grouped under Morning / Afternoon / Evening. */
export function clockShort(hour: number, minute: number): string {
  return `${hour % 12 === 0 ? 12 : hour % 12}:${String(minute).padStart(2, '0')}`;
}

/** "1 hr 45 min", "45 min", "2 hrs" (Pick a time subtitle). */
export function visitLength(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const hours = h ? `${h} hr${h === 1 ? '' : 's'}` : '';
  return [hours, m || !h ? `${m} min` : ''].filter(Boolean).join(' ');
}

/** "Saturday" (Booking confirmed: "will see you on Saturday"). */
export function weekdayName(input: DateInput): string {
  return LONG_DAYS[getZonedParts(input).weekday]!;
}
