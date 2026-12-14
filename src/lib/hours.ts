import type { DayKey, OpeningHours } from '@/lib/schema';

const DAY_KEYS: readonly DayKey[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const DAY_NAMES_ID: Record<DayKey, string> = {
  sun: 'Minggu',
  mon: 'Senin',
  tue: 'Selasa',
  wed: 'Rabu',
  thu: 'Kamis',
  fri: 'Jumat',
  sat: 'Sabtu',
};

const WEEKDAY_EN_TO_INDEX: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function getWibParts(now: Date): { dayIndex: number; minutes: number } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Jakarta',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);

  const weekday = parts.find((p) => p.type === 'weekday')?.value ?? 'Mon';
  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? '0');
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');

  return {
    dayIndex: WEEKDAY_EN_TO_INDEX[weekday] ?? 1,
    minutes: hour * 60 + minute,
  };
}

export interface StoreStatus {
  isOpen: boolean;
  todayKey: DayKey;
  todayName: string;
  closesAt: string | null;
  nextOpenLabel: string | null;
}

export function getStoreStatus(openingHours: OpeningHours, now = new Date()): StoreStatus {
  const { dayIndex, minutes } = getWibParts(now);
  const todayKey = DAY_KEYS[dayIndex];
  const prevKey = DAY_KEYS[(dayIndex + 6) % 7];

  // Check if still inside yesterday's overnight shift (close <= open)
  const prevSchedule = openingHours.days[prevKey];
  if (!prevSchedule.closed) {
    const prevOpen = toMinutes(prevSchedule.open);
    const prevClose = toMinutes(prevSchedule.close);
    if (prevClose <= prevOpen && minutes < prevClose) {
      return {
        isOpen: true,
        todayKey,
        todayName: DAY_NAMES_ID[todayKey],
        closesAt: prevSchedule.close,
        nextOpenLabel: null,
      };
    }
  }

  // Check today's schedule
  const todaySchedule = openingHours.days[todayKey];
  if (!todaySchedule.closed) {
    const openMin = toMinutes(todaySchedule.open);
    const closeMin = toMinutes(todaySchedule.close);
    const isOvernight = closeMin <= openMin;
    const isCurrentlyOpen = isOvernight
      ? minutes >= openMin
      : minutes >= openMin && minutes < closeMin;

    if (isCurrentlyOpen) {
      return {
        isOpen: true,
        todayKey,
        todayName: DAY_NAMES_ID[todayKey],
        closesAt: todaySchedule.close,
        nextOpenLabel: null,
      };
    }

    if (minutes < openMin) {
      return {
        isOpen: false,
        todayKey,
        todayName: DAY_NAMES_ID[todayKey],
        closesAt: null,
        nextOpenLabel: `Buka hari ini pukul ${todaySchedule.open} WIB`,
      };
    }
  }

  // Find next open day (1..7 days ahead)
  for (let offset = 1; offset <= 7; offset += 1) {
    const nextKey = DAY_KEYS[(dayIndex + offset) % 7];
    const nextSchedule = openingHours.days[nextKey];
    if (!nextSchedule.closed) {
      const prefix = offset === 1 ? `Besok (${DAY_NAMES_ID[nextKey]})` : DAY_NAMES_ID[nextKey];
      return {
        isOpen: false,
        todayKey,
        todayName: DAY_NAMES_ID[todayKey],
        closesAt: null,
        nextOpenLabel: `Buka ${prefix} pukul ${nextSchedule.open} WIB`,
      };
    }
  }

  return {
    isOpen: false,
    todayKey,
    todayName: DAY_NAMES_ID[todayKey],
    closesAt: null,
    nextOpenLabel: 'Tutup sementara',
  };
}

export function getDayLabelId(key: DayKey): string {
  return DAY_NAMES_ID[key];
}
