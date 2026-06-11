import { describe, it, expect } from 'vitest';
import {
  HOURS,
  formatTime,
  formatRange,
  getStatus,
  salonClock,
  TIMEZONE,
} from '../js/hours.js';

/** Build a Date that lands on the given EST/EDT wall-clock time.
 *  June dates are EDT (UTC-4); January dates are EST (UTC-5). */
const edt = (iso) => new Date(`${iso}-04:00`);
const est = (iso) => new Date(`${iso}-05:00`);

describe('hours data', () => {
  it('matches the verified business hours', () => {
    expect(HOURS).toHaveLength(7);
    expect(HOURS[0]).toMatchObject({ day: 'Sunday', open: null }); // closed
    expect(HOURS[1]).toMatchObject({ day: 'Monday', open: null }); // closed
    expect(HOURS[2]).toMatchObject({ day: 'Tuesday', open: 600, close: 1140 }); // 10-7
    expect(HOURS[3]).toMatchObject({ day: 'Wednesday', open: 570, close: 1200 }); // 9:30-8
    expect(HOURS[4]).toMatchObject({ day: 'Thursday', open: 570, close: 1200 }); // 9:30-8
    expect(HOURS[5]).toMatchObject({ day: 'Friday', open: 570, close: 1140 }); // 9:30-7
    expect(HOURS[6]).toMatchObject({ day: 'Saturday', open: 480, close: 960 }); // 8-4
  });

  it('uses the salon timezone', () => {
    expect(TIMEZONE).toBe('America/New_York');
  });
});

describe('formatTime', () => {
  it('formats on-the-hour times without minutes', () => {
    expect(formatTime(600)).toBe('10 AM');
    expect(formatTime(1200)).toBe('8 PM');
    expect(formatTime(0)).toBe('12 AM');
    expect(formatTime(720)).toBe('12 PM');
  });

  it('formats half-hour times with minutes', () => {
    expect(formatTime(570)).toBe('9:30 AM');
    expect(formatTime(990)).toBe('4:30 PM');
  });
});

describe('formatRange', () => {
  it('renders closed days', () => {
    expect(formatRange(HOURS[1])).toBe('Closed');
  });
  it('renders open days', () => {
    expect(formatRange(HOURS[3])).toBe('9:30 AM – 8 PM');
    expect(formatRange(HOURS[6])).toBe('8 AM – 4 PM');
  });
});

describe('salonClock', () => {
  it('converts a UTC moment to salon-local weekday/minutes', () => {
    // Wed 2026-06-10 14:00 EDT
    const { weekday, minutes } = salonClock(edt('2026-06-10T14:00:00'));
    expect(weekday).toBe(3);
    expect(minutes).toBe(14 * 60);
  });

  it('handles EST (winter) correctly', () => {
    // Sat 2026-01-10 08:00 EST
    const { weekday, minutes } = salonClock(est('2026-01-10T08:00:00'));
    expect(weekday).toBe(6);
    expect(minutes).toBe(480);
  });
});

describe('getStatus', () => {
  it('is open mid-day Wednesday', () => {
    const s = getStatus(edt('2026-06-10T14:00:00')); // Wed 2 PM
    expect(s.isOpen).toBe(true);
    expect(s.detail).toContain('8 PM');
  });

  it('is open right at opening time', () => {
    const s = getStatus(edt('2026-06-10T09:30:00'));
    expect(s.isOpen).toBe(true);
  });

  it('is closed right at closing time', () => {
    const s = getStatus(edt('2026-06-10T20:00:00'));
    expect(s.isOpen).toBe(false);
  });

  it('is closed before opening with "opens today"', () => {
    const s = getStatus(edt('2026-06-10T08:00:00')); // Wed 8 AM
    expect(s.isOpen).toBe(false);
    expect(s.detail).toBe('opens today at 9:30 AM');
  });

  it('is closed Monday and points at Tuesday', () => {
    const s = getStatus(edt('2026-06-08T12:00:00')); // Mon noon
    expect(s.isOpen).toBe(false);
    expect(s.detail).toBe('opens tomorrow at 10 AM');
  });

  it('on Saturday evening points at Tuesday by name', () => {
    const s = getStatus(edt('2026-06-13T18:00:00')); // Sat 6 PM (closed at 4)
    expect(s.isOpen).toBe(false);
    expect(s.detail).toBe('opens Tuesday at 10 AM');
  });

  it('is open Saturday morning at 8', () => {
    const s = getStatus(edt('2026-06-13T08:30:00'));
    expect(s.isOpen).toBe(true);
    expect(s.detail).toContain('4 PM');
  });
});
