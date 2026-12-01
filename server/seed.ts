import { hostelRecipes } from "../client/src/lib/hostelRecipes";
import { getDb, upsertMenuPlan, upsertRecipe } from "./db";

const schedule = [
  { dateKey: "2026-11-29", day: "Sunday", meals: { Breakfast: ["Appam", "White Chickpea Curry", "Tea"], Lunch: ["Tomato Rice", "Egg Roast", "Pickle", "Vegetarian option: Pappadam"], "Evening tea": ["Tea", "Samosa / Puffs"], Dinner: ["Rice", "Fish Curry (with coconut)", "Green Beans Stir-Fry", "Vegetarian option: Tomato Roast + Pappadam"] } },
  { dateKey: "2026-11-30", day: "Monday", meals: { Breakfast: ["Upma", "Banana", "Tea"], Lunch: ["Rice", "Dal Curry", "Tomato Curry", "Soybean Roast", "Pappadam"], "Evening tea": ["Tea", "Uzhunnu Vada"], Dinner: ["Ghee Rice", "Chicken Curry", "Pickle", "Vegetarian option: Cauliflower Curry"] } },
  { dateKey: "2026-12-01", day: "Tuesday", meals: { Breakfast: ["Idli", "Sambar", "Tea"], Lunch: ["Rice", "Pullisery", "Beans And Cabbage Thoran", "Mixed Vegetable Curry"], "Evening tea": ["Coffee", "Onion Vada"], Dinner: ["Rice", "Carrot Thoran", "Fish Fry", "Rasam", "Vegetarian option: Potato Curry"] } },
  { dateKey: "2026-12-02", day: "Wednesday", meals: { Breakfast: ["Puttu", "Chickpea Curry (Black Chickpeas)", "Tea"], Lunch: ["Rice", "Pacha Moore", "Aviyal", "Ginger Curry"], "Evening tea": ["Tea", "Parippu Vada (Lentil Fritters)"], Dinner: ["Rice", "Chicken Curry", "Beetroot Thoran", "Pickle", "Vegetarian option: Soybean Curry"] } },
  { dateKey: "2026-12-03", day: "Thursday", meals: { Breakfast: ["Appam", "Stew", "Tea"], Lunch: ["Rice", "Mixed Vegetable Thoran", "Sambar", "Pappadam"], "Evening tea": ["Tea", "Sukhiyan (Sweet Fried Snack)"], Dinner: ["Chapati", "Chicken Curry", "Vegetarian option: Cauliflower Curry"] } },
  { dateKey: "2026-12-04", day: "Friday", meals: { Breakfast: ["Upma", "Banana", "Tea"], Lunch: ["Rice", "Rasam", "Beans Thoran", "Beetroot Kichadi"], "Evening tea": ["Tea", "Pazhampori (Banana Fritters)"], Dinner: ["Tomato Rice", "Egg Roast", "Vegetarian option: Pappadam"] } },
  { dateKey: "2026-12-05", day: "Saturday", meals: { Breakfast: ["Idli", "Chammanthi Curry", "Tea", "Chilli Chammanthi"], Lunch: ["Rice", "Sambar", "Mixed Vegetable Thoran (Carrot, Cabbage and Beans)", "Kichadi"], "Evening tea": ["Black Coffee", "Parippu Vada (Lentil Fritters)"], Dinner: ["Rice", "Chicken Curry", "Long Beans And Raw Banana Thoran", "Pickle", "Vegetarian option: Potato Fry"] } },
] as const;

const mealTimes = {
  Breakfast: ["8:00 AM", "9:00 AM"],
  Lunch: ["1:00 PM", "2:00 PM"],
  "Evening tea": ["4:00 PM", "5:00 PM"],
  Dinner: ["8:00 PM", "9:00 PM"],
} as const;

const canonicalAliases: Record<string, string> = {
  "Fish Curry (with coconut)": "Fish Curry",
  "Fish Fry": "Fish Curry",
  "Soybean Roast": "Soybean Curry",
  "Chickpea Curry (Black Chickpeas)": "Chickpea Curry (Black Chickpeas)",
  "Mixed Vegetable Thoran (Carrot, Cabbage and Beans)": "Mixed Vegetable Thoran",
};

async function main() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required");
  if (!(await getDb())) throw new Error("Database connection is unavailable");

  const allDates = [...schedule, ...schedule.map(entry => ({ ...entry, dateKey: `2026-10-${String(18 + schedule.indexOf(entry)).padStart(2, "0")}` }))];
  for (const day of allDates) {
    const meals = (Object.keys(day.meals) as Array<keyof typeof day.meals>).map((mealType, mealIndex) => ({
      mealType,
      label: mealType === "Evening tea" ? "Tea and snack" : mealType,
      timeStart: mealTimes[mealType][0],
      timeEnd: mealTimes[mealType][1],
      dishes: day.meals[mealType].map((displayName, sortOrder) => ({ displayName, sortOrder })),
    }));
    await upsertMenuPlan(day.dateKey, meals);
  }

  const seededNames = new Set<string>();
  for (const day of schedule) {
    for (const meal of Object.values(day.meals)) {
      for (const displayName of meal) {
        const canonicalName = canonicalAliases[displayName] ?? displayName;
        if (seededNames.has(displayName)) continue;
        seededNames.add(displayName);
        const source = hostelRecipes[canonicalName];
        await upsertRecipe({
          name: displayName,
          description: source?.description ?? `Recipe information for ${displayName}. Kitchen staff can add the approved measurements and method from Staff settings.`,
          basePer: source?.basePer ?? 1,
          ingredients: (source?.ingredients ?? []).map((item, sortOrder) => ({ ...item, sortOrder })),
          steps: (source?.steps ?? ["Kitchen staff: add the approved cooking method in Staff settings."]).map((stepText, sortOrder) => ({ stepText, sortOrder })),
        });
      }
    }
  }
  console.log(`Seeded ${allDates.length} dated menu plans and ${seededNames.size} dish recipes.`);
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
