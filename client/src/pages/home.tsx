import { useState, useRef, useEffect } from "react";
import { useLocation } from "wouter";
import { Search, Sparkles, ArrowRight, TrendingUp, Clock, ImageIcon, Code2, Wand2, Zap, Lightbulb, MessageSquare, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import type { Search as SearchType } from "@shared/schema";

const trendingTopics = [
  "Latest AI breakthroughs",
  "Climate change solutions 2026",
  "Quantum computing applications",
  "Space exploration updates",
  "Renewable energy trends",
];

const modes = [
  { id: "ultra", label: "Ultra", icon: Zap, placeholder: "Ask anything — all modes at once...", route: "/ultra", param: "q", gradient: true },
  { id: "search", label: "Search", icon: Search, placeholder: "Ask anything...", route: "/search", param: "q" },
  { id: "image", label: "ImageX", icon: ImageIcon, placeholder: "Describe an image to generate...", route: "/image", param: "prompt" },
  { id: "code", label: "InCode", icon: Code2, placeholder: "Describe code to generate...", route: "/code", param: "prompt" },
  { id: "creative", label: "Creative", icon: Wand2, placeholder: "Describe what to create...", route: "/creative", param: "prompt" },
  { id: "ideas", label: "Ideas", icon: Lightbulb, placeholder: "What do you need ideas for?", route: "/ideas", param: "prompt" },
  { id: "xchat", label: "XChat", icon: MessageSquare, placeholder: "Start a conversation...", route: "/xchat", param: "q" },
];

export default function Home() {
  const [query, setQuery] = useState("");
  const [selectedMode, setSelectedMode] = useState("search");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [, navigate] = useLocation();
  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const { data: recentSearches } = useQuery<SearchType[]>({
    queryKey: ["/api/searches/recent"],
  });

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const currentMode = modes.find((m) => m.id === selectedMode)!;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      navigate(`${currentMode.route}?${currentMode.param}=${encodeURIComponent(query.trim())}`);
    }
  };

  const handleSuggestionClick = (suggestion: string) => {
    navigate(`/search?q=${encodeURIComponent(suggestion)}`);
  };

  const handleModeSelect = (modeId: string) => {
    setSelectedMode(modeId);
    setDropdownOpen(false);
    inputRef.current?.focus();
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <main className="flex-1 flex flex-col items-center justify-center px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="w-full max-w-2xl flex flex-col items-center"
        >
          <div className="flex items-center gap-3 mb-8">
            <div className="relative">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-primary" />
              </div>
              <div className="absolute -inset-1 bg-primary/5 rounded-xl blur-md -z-10" />
            </div>
            <h1 className="text-4xl font-bold font-serif tracking-tight">
              Ind<span className="text-primary">X</span>
            </h1>
          </div>

          <p className="text-muted-foreground text-center mb-8 max-w-md text-sm leading-relaxed">
            Search the web and get AI-powered answers with cited sources. Fast, accurate, and intelligent.
          </p>

          <form onSubmit={handleSearch} className="w-full relative group mb-10">
            <div className="relative flex items-center">
              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  className="absolute left-2 top-1/2 -translate-y-1/2 z-10 flex items-center gap-1.5 pl-2 pr-1.5 py-1.5 rounded-lg bg-muted/60 border border-border/50 text-sm font-medium text-foreground transition-colors cursor-pointer"
                  data-testid="button-mode-dropdown"
                >
                  <currentMode.icon className={`w-4 h-4 ${(currentMode as any).gradient ? "text-purple-500" : "text-primary"}`} />
                  <span className={`text-xs ${(currentMode as any).gradient ? "bg-gradient-to-r from-purple-500 to-orange-500 bg-clip-text text-transparent font-semibold" : ""}`}>{currentMode.label}</span>
                  <ChevronDown className={`w-3 h-3 text-muted-foreground transition-transform ${dropdownOpen ? "rotate-180" : ""}`} />
                </button>

                <AnimatePresence>
                  {dropdownOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: -4, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -4, scale: 0.95 }}
                      transition={{ duration: 0.15 }}
                      className="absolute left-2 top-[calc(50%+22px)] z-20 w-44 rounded-xl bg-card border border-border shadow-lg overflow-hidden"
                      data-testid="dropdown-modes"
                    >
                      {modes.map((mode) => (
                        <button
                          key={mode.id}
                          type="button"
                          onClick={() => handleModeSelect(mode.id)}
                          className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-sm transition-colors cursor-pointer ${
                            selectedMode === mode.id
                              ? (mode as any).gradient ? "bg-gradient-to-r from-purple-500/10 to-orange-500/10 text-purple-500" : "bg-primary/10 text-primary"
                              : "text-foreground hover:bg-muted/50"
                          }`}
                          data-testid={`button-mode-${mode.id}`}
                        >
                          <mode.icon className={`w-4 h-4 ${(mode as any).gradient ? "text-purple-500" : ""}`} />
                          <span className={`font-medium ${(mode as any).gradient ? "bg-gradient-to-r from-purple-500 to-orange-500 bg-clip-text text-transparent" : ""}`}>{mode.label}</span>
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={currentMode.placeholder}
                className="w-full h-14 pl-[130px] pr-14 rounded-xl bg-card border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all text-base"
                data-testid="input-search"
              />
              <AnimatePresence>
                {query.trim() && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    className="absolute right-2 top-1/2 -translate-y-1/2"
                  >
                    <Button
                      type="submit"
                      size="icon"
                      className="rounded-lg"
                      data-testid="button-search"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </form>

          <div className="w-full space-y-6">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <TrendingUp className="w-3.5 h-3.5 text-muted-foreground" />
                <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Trending</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {trendingTopics.map((topic) => (
                  <button
                    key={topic}
                    onClick={() => handleSuggestionClick(topic)}
                    className="px-3 py-1.5 rounded-lg bg-card border border-border text-sm text-foreground hover-elevate active-elevate-2 transition-colors cursor-pointer"
                    data-testid={`button-trending-${topic.replace(/\s+/g, '-').toLowerCase()}`}
                  >
                    {topic}
                  </button>
                ))}
              </div>
            </div>

            {recentSearches && recentSearches.length > 0 && (
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Clock className="w-3.5 h-3.5 text-muted-foreground" />
                  <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Recent</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {recentSearches.slice(0, 5).map((search) => (
                    <button
                      key={search.id}
                      onClick={() => handleSuggestionClick(search.query)}
                      className="px-3 py-1.5 rounded-lg bg-card border border-border text-sm text-muted-foreground hover-elevate active-elevate-2 transition-colors cursor-pointer"
                      data-testid={`button-recent-${search.id}`}
                    >
                      {search.query}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </main>

      <footer className="text-center py-4 text-xs text-muted-foreground">
        Powered by AI &middot; Results sourced from the web
      </footer>
    </div>
  );
}
