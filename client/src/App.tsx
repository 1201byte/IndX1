import { useState, useEffect } from "react";
import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Home as HomeIcon, Search, Clock, ImageIcon, Code2, Wand2, Zap, Menu, X, Sparkles } from "lucide-react";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import SearchResults from "@/pages/search-results";
import History from "@/pages/history";
import ImageGen from "@/pages/image-gen";
import CodeGen from "@/pages/code-gen";
import CreativeGen from "@/pages/creative-gen";
import Ultra from "@/pages/ultra";

const navItems = [
  { path: "/", label: "Home", icon: HomeIcon, match: (l: string) => l === "/" },
  { path: "/ultra", label: "Ultra", icon: Zap, match: (l: string) => l.startsWith("/ultra"), gradient: true },
  { path: "/search", label: "Search", icon: Search, match: (l: string) => l.startsWith("/search") },
  { path: "/image", label: "ImageX", icon: ImageIcon, match: (l: string) => l.startsWith("/image") },
  { path: "/code", label: "InCode", icon: Code2, match: (l: string) => l.startsWith("/code") },
  { path: "/creative", label: "Creative", icon: Wand2, match: (l: string) => l.startsWith("/creative") },
  { path: "/history", label: "History", icon: Clock, match: (l: string) => l === "/history" },
];

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const [location, navigate] = useLocation();

  const handleNav = (path: string) => {
    navigate(path);
    onNavigate?.();
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-2.5 px-5 h-16 border-b border-border shrink-0">
        <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
          <Sparkles className="w-4 h-4 text-primary" />
        </div>
        <span className="text-lg font-bold font-serif tracking-tight">
          Ind<span className="text-primary">X</span>
        </span>
      </div>

      <nav className="flex-1 py-3 px-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const active = item.match(location);
          return (
            <button
              key={item.path}
              onClick={() => handleNav(item.path)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                active
                  ? item.gradient
                    ? "bg-gradient-to-r from-purple-500/10 to-orange-500/10 text-purple-500"
                    : "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
              data-testid={`nav-${item.label.toLowerCase()}`}
            >
              <item.icon className={`w-5 h-5 shrink-0 ${active && item.gradient ? "text-purple-500" : ""}`} />
              <span className={item.gradient ? "bg-gradient-to-r from-purple-500 to-orange-500 bg-clip-text text-transparent" : ""}>
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      <div className="px-4 py-4 border-t border-border">
        <p className="text-[10px] text-muted-foreground text-center">Powered by AI</p>
      </div>
    </div>
  );
}

function DesktopSidebar() {
  return (
    <aside
      className="hidden md:flex fixed top-0 left-0 h-full z-50 bg-background border-r border-border flex-col w-56"
      data-testid="sidebar"
    >
      <SidebarContent />
    </aside>
  );
}

function MobileSidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null;

  return (
    <div className="md:hidden fixed inset-0 z-50">
      <div
        className="absolute inset-0 bg-black/30 backdrop-blur-sm"
        onClick={onClose}
        data-testid="sidebar-overlay"
      />
      <aside
        className="absolute top-0 left-0 h-full w-64 bg-background border-r border-border flex flex-col"
        data-testid="sidebar-mobile"
      >
        <div className="absolute top-4 right-4 z-10">
          <button
            onClick={onClose}
            className="text-muted-foreground cursor-pointer"
            data-testid="button-close-sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <SidebarContent onNavigate={onClose} />
      </aside>
    </div>
  );
}

function MobileHeader({ onMenuClick }: { onMenuClick: () => void }) {
  return (
    <header className="sticky top-0 z-30 bg-background/80 backdrop-blur-lg border-b border-border md:hidden">
      <div className="flex items-center gap-3 px-4 h-14">
        <button onClick={onMenuClick} className="text-foreground cursor-pointer" data-testid="button-open-sidebar">
          <Menu className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center">
            <Sparkles className="w-3.5 h-3.5 text-primary" />
          </div>
          <span className="text-base font-bold font-serif tracking-tight">
            Ind<span className="text-primary">X</span>
          </span>
        </div>
      </div>
    </header>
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
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <div className="flex min-h-screen">
          <DesktopSidebar />
          <MobileSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
          <div className="flex-1 md:ml-56">
            <MobileHeader onMenuClick={() => setSidebarOpen(true)} />
            <Router />
          </div>
        </div>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
