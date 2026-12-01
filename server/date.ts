export const HOSTEL_TIMEZONE = "Asia/Kolkata";

export function getHostelDateKey(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: HOSTEL_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const year = parts.find(part => part.type === "year")?.value;
  const month = parts.find(part => part.type === "month")?.value;
  const day = parts.find(part => part.type === "day")?.value;
  if (!year || !month || !day) throw new Error("Could not determine hostel date");
  return `${year}-${month}-${day}`;
}

export function addDays(dateKey: string, days: number) {
  const date = new Date(`${dateKey}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function getWeekRange(dateKey = getHostelDateKey()) {
  const date = new Date(`${dateKey}T12:00:00Z`);
  const sundayOffset = date.getUTCDay();
  const start = addDays(dateKey, -sundayOffset);
  return { start, end: addDays(start, 6) };
}
