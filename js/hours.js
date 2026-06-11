/**
 * Tryst Hair Salon & Boutique — business hours data + open/closed logic.
 * Hours verified June 2026 (Google Business Profile via BestProsInTown / Fresha).
 * All times are local to the salon (America/New_York).
 */

export const TIMEZONE = 'America/New_York';

/** 0 = Sunday … 6 = Saturday. Times are minutes since midnight. */
export const HOURS = [
  { day: 'Sunday',    open: null,         close: null },
  { day: 'Monday',    open: null,         close: null },
  { day: 'Tuesday',   open: 10 * 60,      close: 19 * 60 },
  { day: 'Wednesday', open: 9 * 60 + 30,  close: 20 * 60 },
  { day: 'Thursday',  open: 9 * 60 + 30,  close: 20 * 60 },
  { day: 'Friday',    open: 9 * 60 + 30,  close: 19 * 60 },
  { day: 'Saturday',  open: 8 * 60,       close: 16 * 60 },
];

/** Format minutes-since-midnight as "9:30 AM". */
export function formatTime(mins) {
  if (mins == null) return '';
  const h24 = Math.floor(mins / 60);
  const m = mins % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  let h = h24 % 12;
  if (h === 0) h = 12;
  return m === 0 ? `${h} ${period}` : `${h}:${String(m).padStart(2, '0')} ${period}`;
}

/** Human-readable range for a day entry, e.g. "9:30 AM – 8 PM" or "Closed". */
export function formatRange(entry) {
  if (entry.open == null) return 'Closed';
  return `${formatTime(entry.open)} – ${formatTime(entry.close)}`;
}

/** Get { weekday: 0-6, minutes: 0-1439 } for a Date in the salon's timezone. */
export function salonClock(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: TIMEZONE,
    weekday: 'short',
    hour: 'numeric',
    minute: 'numeric',
    hour12: false,
  }).formatToParts(date);
  const get = (type) => parts.find((p) => p.type === type)?.value;
  const dayMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  const weekday = dayMap[get('weekday')];
  let hour = Number(get('hour'));
  if (hour === 24) hour = 0; // some engines report midnight as 24
  const minutes = hour * 60 + Number(get('minute'));
  return { weekday, minutes };
}

/**
 * Open/closed status for a given moment.
 * Returns { isOpen, label, detail } where detail is e.g.
 * "Open today until 8 PM" / "Opens Tuesday at 10 AM".
 */
export function getStatus(date = new Date()) {
  const { weekday, minutes } = salonClock(date);
  const today = HOURS[weekday];

  if (today.open != null && minutes >= today.open && minutes < today.close) {
    return {
      isOpen: true,
      label: 'Open now',
      detail: `until ${formatTime(today.close)} today`,
    };
  }

  // Find the next opening (today later on, or upcoming days).
  for (let offset = 0; offset < 7; offset++) {
    const idx = (weekday + offset) % 7;
    const entry = HOURS[idx];
    if (entry.open == null) continue;
    if (offset === 0 && minutes >= entry.open) continue; // already past opening today
    const dayWord = offset === 0 ? 'today' : offset === 1 ? 'tomorrow' : entry.day;
    return {
      isOpen: false,
      label: 'Closed now',
      detail: `opens ${dayWord} at ${formatTime(entry.open)}`,
    };
  }

  return { isOpen: false, label: 'Closed now', detail: '' };
}
