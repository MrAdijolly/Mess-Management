import { and, asc, eq, gte, lte } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import {
  dishes,
  mealDishes,
  meals,
  menuPlans,
  recipeIngredients,
  recipes,
  recipeSteps,
  type InsertUser,
  users,
} from "../drizzle/schema";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) throw new Error("Database is not available");

  const values: InsertUser = { openId: user.openId };
  const updateSet: Record<string, unknown> = {};
  const textFields = ["name", "email", "loginMethod"] as const;
  for (const field of textFields) {
    if (user[field] !== undefined) {
      values[field] = user[field] ?? null;
      updateSet[field] = user[field] ?? null;
    }
  }
  if (user.lastSignedIn !== undefined) {
    values.lastSignedIn = user.lastSignedIn;
    updateSet.lastSignedIn = user.lastSignedIn;
  } else {
    values.lastSignedIn = new Date();
    updateSet.lastSignedIn = values.lastSignedIn;
  }
  if (user.role !== undefined) {
    values.role = user.role;
    updateSet.role = user.role;
  } else if (user.openId === ENV.ownerOpenId) {
    values.role = "admin";
    updateSet.role = "admin";
  }
  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result[0];
}

export type MenuWriteMeal = {
  mealType: "Breakfast" | "Lunch" | "Evening tea" | "Dinner";
  label: string;
  timeStart: string;
  timeEnd: string;
  dishes: Array<{ displayName: string; sortOrder: number }>;
};

export type RecipeWrite = {
  name: string;
  description: string;
  basePer: number;
  ingredients: Array<{ name: string; amount: number; unit: string; note?: string; optional?: boolean; sortOrder: number }>;
  steps: Array<{ stepText: string; sortOrder: number }>;
};

async function getPlanGraph(planId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const mealRows = await db.select().from(meals).where(eq(meals.menuPlanId, planId)).orderBy(asc(meals.sortOrder));
  const result = [];
  for (const meal of mealRows) {
    const rows = await db
      .select({ mealDish: mealDishes, dish: dishes })
      .from(mealDishes)
      .innerJoin(dishes, eq(mealDishes.dishId, dishes.id))
      .where(eq(mealDishes.mealId, meal.id))
      .orderBy(asc(mealDishes.sortOrder));
    result.push({ ...meal, dishes: rows.map(row => ({ ...row.dish, displayName: row.mealDish.displayName, sortOrder: row.mealDish.sortOrder })) });
  }
  return result;
}

export async function getMenuByDate(dateKey: string) {
  const db = await getDb();
  if (!db) return null;
  const plans = await db.select().from(menuPlans).where(and(eq(menuPlans.dateKey, dateKey), eq(menuPlans.status, "published"))).limit(1);
  const plan = plans[0];
  if (!plan) return null;
  return { ...plan, meals: await getPlanGraph(plan.id) };
}

export async function getMenusByDateRange(startDateKey: string, endDateKey: string) {
  const db = await getDb();
  if (!db) return [];
  const plans = await db
    .select()
    .from(menuPlans)
    .where(and(gte(menuPlans.dateKey, startDateKey), lte(menuPlans.dateKey, endDateKey), eq(menuPlans.status, "published")))
    .orderBy(asc(menuPlans.dateKey));
  return Promise.all(plans.map(async plan => ({ ...plan, meals: await getPlanGraph(plan.id) })));
}

export async function upsertMenuPlan(dateKey: string, mealsToWrite: MenuWriteMeal[], timezone = "Asia/Kolkata") {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  return db.transaction(async tx => {
    await tx.insert(menuPlans).values({ dateKey, timezone, status: "published" }).onDuplicateKeyUpdate({ set: { timezone, status: "published", updatedAt: new Date() } });
    const [plan] = await tx.select().from(menuPlans).where(eq(menuPlans.dateKey, dateKey)).limit(1);
    if (!plan) throw new Error("Menu plan could not be created");
    const oldMeals = await tx.select().from(meals).where(eq(meals.menuPlanId, plan.id));
    for (const oldMeal of oldMeals) await tx.delete(mealDishes).where(eq(mealDishes.mealId, oldMeal.id));
    await tx.delete(meals).where(eq(meals.menuPlanId, plan.id));

    for (let mealIndex = 0; mealIndex < mealsToWrite.length; mealIndex += 1) {
      const meal = mealsToWrite[mealIndex];
      const inserted = await tx.insert(meals).values({
        menuPlanId: plan.id,
        mealType: meal.mealType,
        label: meal.label,
        timeStart: meal.timeStart,
        timeEnd: meal.timeEnd,
        sortOrder: mealIndex,
      });
      const mealId = Number(inserted[0].insertId);
      for (const dish of meal.dishes) {
        const slug = slugify(dish.displayName);
        await tx.insert(dishes).values({ slug, name: dish.displayName, description: `Recipe information for ${dish.displayName}.` }).onDuplicateKeyUpdate({ set: { name: dish.displayName, updatedAt: new Date() } });
        const [dishRow] = await tx.select().from(dishes).where(eq(dishes.slug, slug)).limit(1);
        if (dishRow) await tx.insert(mealDishes).values({ mealId, dishId: dishRow.id, displayName: dish.displayName, sortOrder: dish.sortOrder });
      }
    }
    return getMenuByDate(dateKey);
  });
}

export async function getRecipeByName(name: string) {
  const db = await getDb();
  if (!db) return null;
  const slug = slugify(name);
  const dishRows = await db.select().from(dishes).where(eq(dishes.slug, slug)).limit(1);
  const dish = dishRows[0];
  if (!dish) return null;
  const recipeRows = await db.select().from(recipes).where(eq(recipes.dishId, dish.id)).limit(1);
  const recipe = recipeRows[0];
  if (!recipe) return { dish, recipe: null, ingredients: [], steps: [] };
  const ingredients = await db.select().from(recipeIngredients).where(eq(recipeIngredients.recipeId, recipe.id)).orderBy(asc(recipeIngredients.sortOrder));
  const steps = await db.select().from(recipeSteps).where(eq(recipeSteps.recipeId, recipe.id)).orderBy(asc(recipeSteps.sortOrder));
  return { dish, recipe, ingredients, steps };
}

export async function listRecipes() {
  const db = await getDb();
  if (!db) return [];
  const rows = await db.select({ dish: dishes, recipe: recipes }).from(recipes).innerJoin(dishes, eq(recipes.dishId, dishes.id)).orderBy(asc(dishes.name));
  return Promise.all(rows.map(async row => {
    const ingredients = await db.select().from(recipeIngredients).where(eq(recipeIngredients.recipeId, row.recipe.id)).orderBy(asc(recipeIngredients.sortOrder));
    const steps = await db.select().from(recipeSteps).where(eq(recipeSteps.recipeId, row.recipe.id)).orderBy(asc(recipeSteps.sortOrder));
    return { ...row, ingredients, steps };
  }));
}

export async function upsertRecipe(recipeInput: RecipeWrite) {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  const slug = slugify(recipeInput.name);
  return db.transaction(async tx => {
    await tx.insert(dishes).values({ slug, name: recipeInput.name, description: recipeInput.description }).onDuplicateKeyUpdate({ set: { name: recipeInput.name, description: recipeInput.description, updatedAt: new Date() } });
    const [dish] = await tx.select().from(dishes).where(eq(dishes.slug, slug)).limit(1);
    if (!dish) throw new Error("Dish could not be created");
    await tx.insert(recipes).values({ dishId: dish.id, basePer: recipeInput.basePer, description: recipeInput.description }).onDuplicateKeyUpdate({ set: { basePer: recipeInput.basePer, description: recipeInput.description, updatedAt: new Date() } });
    const [recipe] = await tx.select().from(recipes).where(eq(recipes.dishId, dish.id)).limit(1);
    if (!recipe) throw new Error("Recipe could not be created");
    await tx.delete(recipeIngredients).where(eq(recipeIngredients.recipeId, recipe.id));
    await tx.delete(recipeSteps).where(eq(recipeSteps.recipeId, recipe.id));
    if (recipeInput.ingredients.length) await tx.insert(recipeIngredients).values(recipeInput.ingredients.map(item => ({ ...item, recipeId: recipe.id, note: item.note ?? null, optional: item.optional ?? false })));
    if (recipeInput.steps.length) await tx.insert(recipeSteps).values(recipeInput.steps.map(item => ({ ...item, recipeId: recipe.id, malayalamStep: null })));
    return getRecipeByName(recipeInput.name);
  });
}

export function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
