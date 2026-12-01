export type StaffMeal = "Breakfast" | "Lunch" | "Evening tea" | "Dinner";
export type StaffRecipeIngredient = { name: string; amount: number; unit: string; note?: string };
export type StaffRecipe = { name: string; description: string; ingredients: StaffRecipeIngredient[]; steps: string[]; meal?: StaffMeal };
export type StaffMenu = Record<StaffMeal, string[]>;

export const defaultStaffMenu: StaffMenu = {
  Breakfast: ["Idli", "Sambar", "Tea"],
  Lunch: ["Rice", "Pullisery", "Beans and cabbage thoran", "Mixed vegetable curry"],
  "Evening tea": ["Coffee", "Onion vada"],
  Dinner: ["Rice", "Carrot thoran", "Fish fry", "Rasam", "Vegetarian option: Potato curry"],
};

const MENU_KEY = "messmate-staff-menu-v1";
const RECIPES_KEY = "messmate-staff-recipes-v1";

export function getStaffMenu(): StaffMenu {
  if (typeof window === "undefined") return defaultStaffMenu;
  try { return { ...defaultStaffMenu, ...JSON.parse(localStorage.getItem(MENU_KEY) || "{}") }; } catch { return defaultStaffMenu; }
}
export function saveStaffMenu(menu: StaffMenu) { localStorage.setItem(MENU_KEY, JSON.stringify(menu)); }
export function getStaffRecipes(): Record<string, StaffRecipe> {
  if (typeof window === "undefined") return {};
  try { return JSON.parse(localStorage.getItem(RECIPES_KEY) || "{}"); } catch { return {}; }
}
export function saveStaffRecipe(recipe: StaffRecipe) {
  const recipes = getStaffRecipes(); recipes[recipe.name] = recipe; localStorage.setItem(RECIPES_KEY, JSON.stringify(recipes));
}
export function getCustomRecipe(name: string): StaffRecipe | undefined { return getStaffRecipes()[name]; }
export function clearStaffSettings() { localStorage.removeItem(MENU_KEY); localStorage.removeItem(RECIPES_KEY); }
