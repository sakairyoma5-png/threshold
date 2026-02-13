import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { MobileBottomNav } from "@/components/mobile-bottom-nav";
import { useAuth } from "@/hooks/use-auth";
import Landing from "@/pages/landing";
import Home from "@/pages/home";
import Events from "@/pages/events";
import EventDetail from "@/pages/event-detail";
import Discover from "@/pages/discover";
import Wishes from "@/pages/wishes";
import Venue from "@/pages/venue";
import MyPage from "@/pages/mypage";
import Admin from "@/pages/admin";
import Notifications from "@/pages/notifications";
import VenueProfile from "@/pages/venue-profile";
import NotFound from "@/pages/not-found";

function HomePage() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <h1 className="font-display text-4xl font-bold tracking-[0.15em] text-foreground animate-pulse">
            THRESHOLD
          </h1>
          <p className="font-body text-sm text-muted-foreground">読み込み中...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Landing />;
  }

  return <Home />;
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={HomePage} />
      <Route path="/events" component={Events} />
      <Route path="/events/:id" component={EventDetail} />
      <Route path="/discover" component={Discover} />
      <Route path="/wishes" component={Wishes} />
      <Route path="/venue" component={Venue} />
      <Route path="/mypage" component={MyPage} />
      <Route path="/admin" component={Admin} />
      <Route path="/venues/:id" component={VenueProfile} />
      <Route path="/notifications" component={Notifications} />
      <Route component={NotFound} />
    </Switch>
  );
}

function AppContent() {
  const { isAuthenticated, isLoading } = useAuth();
  const showNavbar = isAuthenticated && !isLoading;

  return (
    <div className="flex flex-col min-h-screen">
      {showNavbar && <Navbar />}
      <div className="flex-1 pb-16 md:pb-0">
        <Router />
      </div>
      {showNavbar && <Footer className="hidden md:block" />}
      {showNavbar && <MobileBottomNav />}
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <ThemeProvider>
          <AppContent />
          <Toaster />
        </ThemeProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
