import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

function createContext(): { ctx: TrpcContext; cookies: string[] } {
  const cookies: string[] = [];
  const ctx: TrpcContext = {
    kitchenStaff: false,
    user: null,
    req: {
      protocol: "https",
      ip: "kitchen-auth-test",
      headers: {},
    } as TrpcContext["req"],
    res: {
      cookie: (name: string, value: string) => cookies.push(`${name}=${value}`),
      clearCookie: () => undefined,
    } as TrpcContext["res"],
  };
  return { ctx, cookies };
}

describe("kitchen.login", () => {
  it("accepts the configured server secret and issues an HTTP-only session cookie", async () => {
    const username = process.env.KITCHEN_USERNAME;
    const password = process.env.KITCHEN_PASSWORD;
    expect(username).toBeTruthy();
    expect(password).toBeTruthy();

    const { ctx, cookies } = createContext();
    const caller = appRouter.createCaller(ctx);
    const result = await caller.kitchen.login({ username: username!, password: password! });

    expect(result).toEqual({ success: true });
    expect(cookies).toHaveLength(1);
    expect(cookies[0]).toMatch(/^messmate-kitchen=.+/);
  });
});
