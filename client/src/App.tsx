import { useState } from "react";
import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Home as HomeIcon, Search, Clock, ImageIcon, Code2, Wand2, Zap, Lightbulb, MessageSquare, Menu, X, LogOut, User } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import logoImg from "@assets/Screenshot_2026-02-23_193011_1771893685799.png";
import NotFound from "@/pages/not-found";
import Home from "@/pages/home";
import SearchResults from "@/pages/search-results";
import History from "@/pages/history";
import ImageGen from "@/pages/image-gen";
import CodeGen from "@/pages/code-gen";
import CreativeGen from "@/pages/creative-gen";
import Ultra from "@/pages/ultra";
import IdeaGen from "@/pages/idea-gen";
import XChat from "@/pages/xchat";

const navItems = [
  { path: "/", label: "Home", icon: HomeIcon, match: (l: string) => l === "/" },
  { path: "/ultra", label: "Ultra", icon: Zap, match: (l: string) => l.startsWith("/ultra"), gradient: true },
  { path: "/search", label: "Search", icon: Search, match: (l: string) => l.startsWith("/search") },
  { path: "/xchat", label: "XChat", icon: MessageSquare, match: (l: string) => l.startsWith("/xchat") },
  { path: "/image", label: "ImageX", icon: ImageIcon, match: (l: string) => l.startsWith("/image") },
  { path: "/code", label: "InCode", icon: Code2, match: (l: string) => l.startsWith("/code") },
  { path: "/creative", label: "Creative", icon: Wand2, match: (l: string) => l.startsWith("/creative") },
  { path: "/ideas", label: "Ideas", icon: Lightbulb, match: (l: string) => l.startsWith("/ideas") },
  { path: "/history", label: "History", icon: Clock, match: (l: string) => l === "/history" },
];

function SidebarContent({ onNavigate }: { onNavigate?: () => void }) {
  const [location, navigate] = useLocation();
  const { user } = useAuth();

  const handleNav = (path: string) => {
    navigate(path);
    onNavigate?.();
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center gap-2.5 px-5 h-16 border-b border-border shrink-0">
        <img src={logoImg} alt="IndX" className="w-8 h-8 rounded-lg" />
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

      <div className="px-3 py-3 border-t border-border space-y-2">
        {user && (
          <div className="flex items-center gap-2.5 px-2 py-2">
            {user.profileImageUrl ? (
              <img
                src={user.profileImageUrl}
                alt=""
                className="w-7 h-7 rounded-full object-cover"
                data-testid="img-user-avatar"
              />
            ) : (
              <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center">
                <User className="w-3.5 h-3.5 text-primary" />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium truncate" data-testid="text-user-name">
                {user.firstName ? `${user.firstName}${user.lastName ? ` ${user.lastName}` : ""}` : user.email || "User"}
              </p>
              {user.email && (
                <p className="text-[10px] text-muted-foreground truncate" data-testid="text-user-email">
                  {user.email}
                </p>
              )}
            </div>
          </div>
        )}
        <a
          href="/api/logout"
          className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground transition-colors cursor-pointer"
          data-testid="button-logout"
        >
          <LogOut className="w-4 h-4" />
          Log out
        </a>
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
          <img src={logoImg} alt="IndX" className="w-7 h-7 rounded-lg" />
          <span className="text-base font-bold font-serif tracking-tight">
            Ind<span className="text-primary">X</span>
          </span>
        </div>
      </div>
    </header>
  );
}

function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <nav className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-lg border-b border-border">
        <div className="max-w-6xl mx-auto flex items-center justify-between px-6 h-16">
          <div className="flex items-center gap-2.5">
            <img src={logoImg} alt="IndX" className="w-8 h-8 rounded-lg" />
            <span className="text-lg font-bold font-serif tracking-tight">
              Ind<span className="text-primary">X</span>
            </span>
          </div>
          <a href="/api/login" data-testid="button-login-nav">
            <Button size="sm">Log in</Button>
          </a>
        </div>
      </nav>

      <main className="pt-16">
        <section className="max-w-6xl mx-auto px-6 py-24 md:py-32">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold font-serif leading-tight" data-testid="text-hero-title">
                AI-Powered Search
                <br />
                <span className="text-primary">& Creation Engine</span>
              </h1>
              <p className="text-lg text-muted-foreground max-w-lg">
                Search the web with AI answers, generate images, write code, brainstorm ideas, and create content — all in one place.
              </p>
              <div className="flex flex-wrap gap-3">
                <a href="/api/login" data-testid="button-get-started">
                  <Button size="lg" className="text-base px-8">
                    Get Started
                  </Button>
                </a>
              </div>
              <div className="flex items-center gap-4 text-xs text-muted-foreground pt-2">
                <span className="flex items-center gap-1.5">
                  <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
                  Free to use
                </span>
                <span className="flex items-center gap-1.5">
                  <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
                  No credit card required
                </span>
              </div>
            </div>

            <div className="hidden lg:block">
              <div className="relative rounded-2xl bg-gradient-to-br from-primary/5 via-purple-500/5 to-orange-500/5 border border-border p-8">
                <div className="space-y-4">
                  {[
                    { icon: Search, label: "AI Search", desc: "Web search with cited AI answers", color: "text-blue-500" },
                    { icon: ImageIcon, label: "ImageX", desc: "Generate images from text", color: "text-pink-500" },
                    { icon: Code2, label: "InCode", desc: "Code generation with live preview", color: "text-green-500" },
                    { icon: Wand2, label: "Creative", desc: "Stories, poems, blog posts & more", color: "text-purple-500" },
                    { icon: Lightbulb, label: "Ideas", desc: "AI brainstorming for any topic", color: "text-amber-500" },
                    { icon: MessageSquare, label: "XChat", desc: "Multi-turn AI conversations", color: "text-cyan-500" },
                    { icon: Zap, label: "Ultra", desc: "All modes running in parallel", color: "text-orange-500" },
                  ].map((feature) => (
                    <div key={feature.label} className="flex items-center gap-3 p-3 rounded-xl bg-background/50 hover:bg-background transition-colors">
                      <div className={`w-9 h-9 rounded-lg bg-background flex items-center justify-center ${feature.color}`}>
                        <feature.icon className="w-4.5 h-4.5" />
                      </div>
                      <div>
                        <p className="text-sm font-medium">{feature.label}</p>
                        <p className="text-xs text-muted-foreground">{feature.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-6 py-16 md:hidden">
          <div className="grid grid-cols-2 gap-3">
            {[
              { icon: Search, label: "AI Search", color: "text-blue-500" },
              { icon: ImageIcon, label: "ImageX", color: "text-pink-500" },
              { icon: Code2, label: "InCode", color: "text-green-500" },
              { icon: Wand2, label: "Creative", color: "text-purple-500" },
              { icon: Lightbulb, label: "Ideas", color: "text-amber-500" },
              { icon: MessageSquare, label: "XChat", color: "text-cyan-500" },
              { icon: Zap, label: "Ultra", color: "text-orange-500" },
            ].map((f) => (
              <div key={f.label} className="flex items-center gap-2.5 p-3 rounded-xl bg-card border border-border">
                <f.icon className={`w-4 h-4 ${f.color}`} />
                <span className="text-sm font-medium">{f.label}</span>
              </div>
            ))}
          </div>
        </section>

        <footer className="border-t border-border py-8 text-center text-xs text-muted-foreground">
          <p>&copy; {new Date().getFullYear()} IndX. Powered by AI.</p>
        </footer>
      </main>
    </div>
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
      <Route path="/ideas" component={IdeaGen} />
      <Route path="/xchat" component={XChat} />
      <Route path="/history" component={History} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <img src={logoImg} alt="IndX" className="w-10 h-10 rounded-xl animate-pulse" />
          <Skeleton className="h-3 w-24" />
        </div>
      </div>
    );
  }

  if (!user) {
    return <LandingPage />;
  }

  return (
    <div className="flex min-h-screen">
      <DesktopSidebar />
      <MobileSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex-1 md:ml-56">
        <MobileHeader onMenuClick={() => setSidebarOpen(true)} />
        <Router />
      </div>
    </div>
  );
}

function AppWrapper() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <App />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default AppWrapper;
