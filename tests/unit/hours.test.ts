import { describe, expect, it } from 'vitest';
import { getStoreStatus } from '@/lib/hours';
import type { OpeningHours } from '@/lib/schema';

const hours: OpeningHours = {
  timezone: 'Asia/Jakarta',
  disableOrderingWhenClosed: true,
  days: {
    mon: { open: '09:00', close: '21:00', closed: false },
    tue: { open: '09:00', close: '21:00', closed: false },
    wed: { open: '09:00', close: '21:00', closed: true },
    thu: { open: '09:00', close: '21:00', closed: false },
    fri: { open: '18:00', close: '02:00', closed: false }, // overnight into Saturday WIB
    sat: { open: '10:00', close: '22:00', closed: false },
    sun: { open: '10:00', close: '20:00', closed: false },
  },
};

describe('hours (Asia/Jakarta WIB)', () => {
  it('returns open during WIB opening hours regardless of UTC offset', () => {
    // Mon 2026-12-14 12:00 WIB = 05:00 UTC
    const res = getStoreStatus(hours, new Date('2026-12-14T05:00:00Z'));
    expect(res.isOpen).toBe(true);
    expect(res.closesAt).toBe('21:00');
  });

  it('returns closed on closed day and finds next open day', () => {
    // Wed 2026-12-16 12:00 WIB = 05:00 UTC
    const res = getStoreStatus(hours, new Date('2026-12-16T05:00:00Z'));
    expect(res.isOpen).toBe(false);
    expect(res.nextOpenLabel).toContain('Kamis');
    expect(res.nextOpenLabel).toContain('09:00');
  });

  it('handles overnight hours past midnight WIB', () => {
    // Sat 2026-12-19 01:30 WIB = Fri 2026-12-18 18:30 UTC (still open from Friday 18:00-02:00)
    const openPastMidnight = getStoreStatus(hours, new Date('2026-12-18T18:30:00Z'));
    expect(openPastMidnight.isOpen).toBe(true);
    expect(openPastMidnight.closesAt).toBe('02:00');

    // Sat 2026-12-19 02:30 WIB = Fri 2026-12-18 19:30 UTC (closed until Saturday 10:00)
    const closedAfterOvernight = getStoreStatus(hours, new Date('2026-12-18T19:30:00Z'));
    expect(closedAfterOvernight.isOpen).toBe(false);
    expect(closedAfterOvernight.nextOpenLabel).toContain('10:00');
  });
});
