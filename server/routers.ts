import { COOKIE_NAME } from "@shared/const";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router } from "./_core/trpc";
import { getHostelDateKey, getWeekRange } from "./date";
import {
  clearKitchenSession,
  createKitchenSession,
  verifyKitchenCredentials,
} from "./kitchenAuth";
import {
  getMenuByDate,
  getMenusByDateRange,
  getRecipeByName,
  listRecipes,
  upsertMenuPlan,
  upsertRecipe,
} from "./db";

const kitchenProcedure = publicProcedure.use(({ ctx, next }) => {
  if (!ctx.kitchenStaff) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: "Kitchen staff login required" });
  }
  return next({ ctx });
});

const mealInput = z.object({
  mealType: z.enum(["Breakfast", "Lunch", "Evening tea", "Dinner"]),
  label: z.string().min(1).max(80),
  timeStart: z.string().min(1).max(16),
  timeEnd: z.string().min(1).max(16),
  dishes: z.array(z.object({ displayName: z.string().trim().min(1).max(220), sortOrder: z.number().int().nonnegative() })),
});

const recipeInput = z.object({
  name: z.string().trim().min(1).max(180),
  description: z.string().max(5000),
  basePer: z.number().int().positive().max(1000),
  ingredients: z.array(z.object({
    name: z.string().trim().min(1).max(180),
    amount: z.number().finite().nonnegative(),
    unit: z.string().max(40),
    note: z.string().max(180).optional(),
    optional: z.boolean().optional(),
    sortOrder: z.number().int().nonnegative(),
  })),
  steps: z.array(z.object({ stepText: z.string().trim().min(1).max(5000), sortOrder: z.number().int().nonnegative() })),
});

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(({ ctx }) => ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  menu: router({
    today: publicProcedure.query(() => getMenuByDate(getHostelDateKey())),
    byDate: publicProcedure.input(z.object({ dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) })).query(({ input }) => getMenuByDate(input.dateKey)),
    week: publicProcedure.query(() => {
      const range = getWeekRange();
      return getMenusByDateRange(range.start, range.end);
    }),
    range: publicProcedure.input(z.object({ startDateKey: z.string(), endDateKey: z.string() })).query(({ input }) => getMenusByDateRange(input.startDateKey, input.endDateKey)),
  }),
  kitchen: router({
    login: publicProcedure
      .input(z.object({ username: z.string().trim().min(1).max(100), password: z.string().min(1).max(200) }))
      .mutation(async ({ ctx, input }) => {
        if (!verifyKitchenCredentials(input.username, input.password, ctx.req)) {
          throw new TRPCError({ code: "UNAUTHORIZED", message: "That kitchen username or password is not correct." });
        }
        await createKitchenSession(ctx.res, ctx.req);
        return { success: true } as const;
      }),
    me: publicProcedure.query(({ ctx }) => ({ authenticated: ctx.kitchenStaff })),
    logout: publicProcedure.mutation(({ ctx }) => {
      clearKitchenSession(ctx.res, ctx.req);
      return { success: true } as const;
    }),
    menu: kitchenProcedure.query(() => getMenuByDate(getHostelDateKey())),
    recipe: kitchenProcedure.input(z.object({ name: z.string().min(1).max(220) })).query(({ input }) => getRecipeByName(input.name)),
    recipes: kitchenProcedure.query(() => listRecipes()),
    saveMenu: kitchenProcedure
      .input(z.object({ dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), meals: z.array(mealInput).min(1).max(4) }))
      .mutation(({ input }) => upsertMenuPlan(input.dateKey, input.meals)),
    saveRecipe: kitchenProcedure.input(recipeInput).mutation(({ input }) => upsertRecipe(input)),
  }),
});

export type AppRouter = typeof appRouter;
