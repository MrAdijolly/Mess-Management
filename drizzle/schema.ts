import {
  boolean,
  double,
  index,
  int,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export const menuPlans = mysqlTable(
  "menu_plans",
  {
    id: int("id").autoincrement().primaryKey(),
    dateKey: varchar("dateKey", { length: 10 }).notNull(),
    timezone: varchar("timezone", { length: 64 }).default("Asia/Kolkata").notNull(),
    status: mysqlEnum("status", ["draft", "published"]).default("published").notNull(),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => ({ dateKeyUnique: uniqueIndex("menu_plans_date_key_unique").on(table.dateKey) }),
);

export const meals = mysqlTable(
  "meals",
  {
    id: int("id").autoincrement().primaryKey(),
    menuPlanId: int("menuPlanId").notNull(),
    mealType: mysqlEnum("mealType", ["Breakfast", "Lunch", "Evening tea", "Dinner"]).notNull(),
    label: varchar("label", { length: 80 }).notNull(),
    timeStart: varchar("timeStart", { length: 16 }).notNull(),
    timeEnd: varchar("timeEnd", { length: 16 }).notNull(),
    sortOrder: int("sortOrder").notNull(),
  },
  table => ({ planMealUnique: uniqueIndex("meals_plan_meal_unique").on(table.menuPlanId, table.mealType) }),
);

export const dishes = mysqlTable(
  "dishes",
  {
    id: int("id").autoincrement().primaryKey(),
    slug: varchar("slug", { length: 180 }).notNull(),
    name: varchar("name", { length: 180 }).notNull(),
    description: text("description").notNull(),
    malayalamName: varchar("malayalamName", { length: 180 }),
    malayalamDescription: text("malayalamDescription"),
    imageUrl: varchar("imageUrl", { length: 500 }),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => ({ slugUnique: uniqueIndex("dishes_slug_unique").on(table.slug) }),
);

export const mealDishes = mysqlTable(
  "meal_dishes",
  {
    id: int("id").autoincrement().primaryKey(),
    mealId: int("mealId").notNull(),
    dishId: int("dishId").notNull(),
    displayName: varchar("displayName", { length: 220 }).notNull(),
    sortOrder: int("sortOrder").notNull(),
  },
  table => ({ mealDishIndex: index("meal_dishes_meal_index").on(table.mealId) }),
);

export const recipes = mysqlTable(
  "recipes",
  {
    id: int("id").autoincrement().primaryKey(),
    dishId: int("dishId").notNull(),
    basePer: int("basePer").default(1).notNull(),
    description: text("description").notNull(),
    malayalamDescription: text("malayalamDescription"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => ({ dishUnique: uniqueIndex("recipes_dish_unique").on(table.dishId) }),
);

export const recipeIngredients = mysqlTable(
  "recipe_ingredients",
  {
    id: int("id").autoincrement().primaryKey(),
    recipeId: int("recipeId").notNull(),
    name: varchar("name", { length: 180 }).notNull(),
    malayalamName: varchar("malayalamName", { length: 180 }),
    amount: double("amount").notNull(),
    unit: varchar("unit", { length: 40 }).notNull(),
    note: varchar("note", { length: 180 }),
    optional: boolean("optional").default(false).notNull(),
    sortOrder: int("sortOrder").notNull(),
  },
  table => ({ recipeIngredientIndex: index("recipe_ingredients_recipe_index").on(table.recipeId) }),
);

export const recipeSteps = mysqlTable(
  "recipe_steps",
  {
    id: int("id").autoincrement().primaryKey(),
    recipeId: int("recipeId").notNull(),
    stepText: text("stepText").notNull(),
    malayalamStep: text("malayalamStep"),
    sortOrder: int("sortOrder").notNull(),
  },
  table => ({ recipeStepIndex: index("recipe_steps_recipe_index").on(table.recipeId) }),
);

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type MenuPlan = typeof menuPlans.$inferSelect;
export type Meal = typeof meals.$inferSelect;
export type Dish = typeof dishes.$inferSelect;
export type Recipe = typeof recipes.$inferSelect;
export type RecipeIngredient = typeof recipeIngredients.$inferSelect;
export type RecipeStep = typeof recipeSteps.$inferSelect;
