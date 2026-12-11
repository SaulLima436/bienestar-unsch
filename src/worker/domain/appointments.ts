export const APPOINTMENT_DURATION_MS = 30 * 60 * 1000;

export interface Interval {
  start: number;
  end: number;
}

export function appointmentInterval(startsAt: string): Interval {
  const start = new Date(startsAt).getTime();
  return { start, end: start + APPOINTMENT_DURATION_MS };
}

export function intervalsOverlap(a: Interval, b: Interval): boolean {
  return a.start < b.end && b.start < a.end;
}

export function absoluteDiffMs(a: Interval, b: Interval): number {
  if (a.start <= b.start) return b.start - a.end;
  return a.start - b.end;
}
