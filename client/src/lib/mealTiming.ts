export type MealTiming = {
  key: "Breakfast" | "Lunch" | "Evening tea" | "Dinner";
  start: number;
  end: number;
  startLabel: string;
  endLabel: string;
};

export const mealTimings: MealTiming[] = [
  { key: "Breakfast", start: 8 * 60, end: 9 * 60, startLabel: "8:00 AM", endLabel: "9:00 AM" },
  { key: "Lunch", start: 13 * 60, end: 14 * 60, startLabel: "1:00 PM", endLabel: "2:00 PM" },
  { key: "Evening tea", start: 16 * 60, end: 17 * 60, startLabel: "4:00 PM", endLabel: "5:00 PM" },
  { key: "Dinner", start: 20 * 60, end: 21 * 60, startLabel: "8:00 PM", endLabel: "9:00 PM" },
];

export function getIndiaMinutes(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const hour = Number(parts.find((part) => part.type === "hour")?.value ?? 0);
  const minute = Number(parts.find((part) => part.type === "minute")?.value ?? 0);
  return hour * 60 + minute;
}

export function getMealTimingStatus(date = new Date()) {
  const now = getIndiaMinutes(date);
  const current = mealTimings.find((meal) => now >= meal.start && now < meal.end);
  if (current) return { status: "now" as const, meal: current, next: current };
  const next = mealTimings.find((meal) => meal.start > now) ?? mealTimings[0];
  return { status: "next" as const, meal: next, next };
}

export function getMealWindow(key: MealTiming["key"]) {
  return mealTimings.find((meal) => meal.key === key) ?? mealTimings[0];
}
