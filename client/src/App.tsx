import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Home as HomeIcon, Search, Clock, ImageIcon, Code2, Wand2, Zap } from "lucide-react";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import SearchResults from "@/pages/search-results";
import History from "@/pages/history";
import ImageGen from "@/pages/image-gen";
import CodeGen from "@/pages/code-gen";
import CreativeGen from "@/pages/creative-gen";
import Ultra from "@/pages/ultra";

function BottomNav() {
  const [location, navigate] = useLocation();

  const tabs = [
    { path: "/", label: "Home", icon: HomeIcon, match: (l: string) => l === "/" },
    { path: "/ultra", label: "Ultra", icon: Zap, match: (l: string) => l.startsWith("/ultra") },
    { path: "/search", label: "Search", icon: Search, match: (l: string) => l.startsWith("/search") },
    { path: "/image", label: "Image", icon: ImageIcon, match: (l: string) => l === "/image" },
    { path: "/code", label: "Code", icon: Code2, match: (l: string) => l === "/code" },
    { path: "/creative", label: "Creative", icon: Wand2, match: (l: string) => l === "/creative" },
    { path: "/history", label: "History", icon: Clock, match: (l: string) => l === "/history" },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-lg border-t border-border" data-testid="nav-bottom">
      <div className="max-w-lg mx-auto flex items-center justify-around h-14">
        {tabs.map((tab) => {
          const active = tab.match(location);
          return (
            <button
              key={tab.path}
              onClick={() => navigate(tab.path)}
              className={`flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
                active
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              data-testid={`tab-${tab.label.toLowerCase()}`}
            >
              <tab.icon className={`w-5 h-5 ${active ? "stroke-[2.5]" : ""}`} />
              <span className="text-[10px] font-medium">{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/ultra" component={Ultra} />
      <Route path="/search" component={SearchResults} />
      <Route path="/image" component={ImageGen} />
      <Route path="/code" component={CodeGen} />
      <Route path="/creative" component={CreativeGen} />
      <Route path="/history" component={History} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <div className="pb-14">
          <Router />
        </div>
        <BottomNav />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
