import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import { getHostelDateKey, getWeekRange } from "./date";
import type { TrpcContext } from "./_core/context";

function unauthenticatedContext(): TrpcContext {
  return {
    kitchenStaff: false,
    user: null,
    req: { protocol: "https", ip: "date-kitchen-test", headers: {} } as TrpcContext["req"],
    res: { cookie: () => undefined, clearCookie: () => undefined } as TrpcContext["res"],
  };
}

describe("hostel date selection", () => {
  it("uses Asia/Kolkata when a UTC timestamp crosses midnight in India", () => {
    expect(getHostelDateKey(new Date("2026-11-29T18:30:00.000Z"))).toBe("2026-11-30");
  });

  it("returns a Sunday-through-Saturday range", () => {
    expect(getWeekRange("2026-11-29")).toEqual({ start: "2026-11-29", end: "2026-12-05" });
    expect(getWeekRange("2026-12-02")).toEqual({ start: "2026-11-29", end: "2026-12-05" });
  });
});

describe("protected kitchen procedures", () => {
  it("rejects menu publishing without a verified kitchen session", async () => {
    const caller = appRouter.createCaller(unauthenticatedContext());
    await expect(caller.kitchen.saveMenu({
      dateKey: "2026-11-29",
      meals: [{
        mealType: "Breakfast",
        label: "Breakfast",
        timeStart: "8:00 AM",
        timeEnd: "9:00 AM",
        dishes: [{ displayName: "Idli", sortOrder: 0 }],
      }],
    })).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("rejects recipe access without a verified kitchen session", async () => {
    const caller = appRouter.createCaller(unauthenticatedContext());
    await expect(caller.kitchen.recipes()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });
});
