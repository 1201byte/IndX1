import { useState, useRef, useEffect } from "react";
import { useLocation } from "wouter";
import { Search, Sparkles, ArrowRight, Clock, TrendingUp } from "lucide-react";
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

export default function Home() {
  const [query, setQuery] = useState("");
  const [, navigate] = useLocation();
  const inputRef = useRef<HTMLInputElement>(null);

  const { data: recentSearches } = useQuery<SearchType[]>({
    queryKey: ["/api/searches/recent"],
  });

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      navigate(`/search?q=${encodeURIComponent(query.trim())}`);
    }
  };

  const handleSuggestionClick = (suggestion: string) => {
    navigate(`/search?q=${encodeURIComponent(suggestion)}`);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="flex items-center justify-end gap-2 p-4">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate("/history")}
          data-testid="link-history"
        >
          <Clock className="w-4 h-4 mr-1.5" />
          History
        </Button>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-4 -mt-20">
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
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground group-focus-within:text-primary transition-colors" />
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Ask anything..."
                className="w-full h-14 pl-12 pr-14 rounded-xl bg-card border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all text-base"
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
