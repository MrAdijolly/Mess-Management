import { useEffect, type ReactNode } from "react";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { trpc } from "@/lib/trpc";
import NotFound from "@/pages/NotFound";
import { Route, Switch, useLocation } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import DishGuide from "./pages/DishGuide";
import Home from "./pages/Home";
import KitchenStaff from "./pages/KitchenStaff";
import Login from "./pages/Login";
import RecipeBook from "./pages/RecipeBook";
import RecipePage from "./pages/RecipePage";
import StaffSettings from "./pages/StaffSettings";
import WeekMenu from "./pages/WeekMenu";

function KitchenGate({ children }: { children: ReactNode }) {
  const [, navigate] = useLocation();
  const { data, isLoading } = trpc.kitchen.me.useQuery(undefined, { retry: false, refetchOnWindowFocus: false });
  useEffect(() => { if (!isLoading && !data?.authenticated) navigate("/login"); }, [data?.authenticated, isLoading, navigate]);
  if (isLoading || !data?.authenticated) return <div className="flex min-h-screen items-center justify-center bg-[#f8f6f0] text-sm font-semibold text-[#6b756d]">Checking kitchen access…</div>;
  return <>{children}</>;
}
function Router() { return <Switch><Route path="/" component={Home} /><Route path="/week" component={WeekMenu} /><Route path="/dishes" component={DishGuide} /><Route path="/login" component={Login} /><Route path="/kitchen/settings">{() => <KitchenGate><StaffSettings /></KitchenGate>}</Route><Route path="/kitchen/book">{() => <KitchenGate><RecipeBook /></KitchenGate>}</Route><Route path="/kitchen/recipe/:dish">{() => <KitchenGate><RecipePage /></KitchenGate>}</Route><Route path="/kitchen">{() => <KitchenGate><KitchenStaff /></KitchenGate>}</Route><Route path="/404" component={NotFound} /><Route component={NotFound} /></Switch>; }
function App() { return <ErrorBoundary><ThemeProvider defaultTheme="light"><TooltipProvider><Toaster /><Router /></TooltipProvider></ThemeProvider></ErrorBoundary>; }
export default App;
