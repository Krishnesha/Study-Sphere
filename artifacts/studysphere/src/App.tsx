import { Switch, Route, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@workspace/replit-auth-web";

import { Layout } from "./components/layout";
import Landing from "./pages/landing";
import NotFound from "./pages/not-found";
import Dashboard from "./pages/dashboard";
import Groups from "./pages/groups";
import GroupDetail from "./pages/group-detail";
import Planner from "./pages/planner";
import Pomodoro from "./pages/pomodoro";
import Analytics from "./pages/analytics";
import Leaderboard from "./pages/leaderboard";
import Achievements from "./pages/achievements";
import Profile from "./pages/profile";
import Admin from "./pages/admin";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
});

function ProtectedRoute({ component: Component, ...rest }: any) {
  const { isAuthenticated, isLoading } = useAuth();
  
  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }
  
  if (!isAuthenticated) {
    return <Redirect to="/" />;
  }
  
  return (
    <Route {...rest}>
      <Layout>
        <Component />
      </Layout>
    </Route>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Landing} />
      
      <ProtectedRoute path="/dashboard" component={Dashboard} />
      <ProtectedRoute path="/groups" component={Groups} />
      <ProtectedRoute path="/groups/:id" component={GroupDetail} />
      <ProtectedRoute path="/planner" component={Planner} />
      <ProtectedRoute path="/pomodoro" component={Pomodoro} />
      <ProtectedRoute path="/analytics" component={Analytics} />
      <ProtectedRoute path="/leaderboard" component={Leaderboard} />
      <ProtectedRoute path="/achievements" component={Achievements} />
      <ProtectedRoute path="/profile" component={Profile} />
      <ProtectedRoute path="/admin" component={Admin} />
      
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Router />
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
