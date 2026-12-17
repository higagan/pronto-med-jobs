/** Shift dates are calendar days in India, whatever the viewer's timezone. */
export function todayInIndia(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** True once the shift's date is behind us. Same-day shifts still count as upcoming. */
export function isPastShift(shiftDate: string | null | undefined): boolean {
  return !!shiftDate && shiftDate.slice(0, 10) < todayInIndia();
}
