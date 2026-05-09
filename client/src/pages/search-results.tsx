import { useState, useRef, useEffect, useCallback } from "react";
import { useLocation, useSearch } from "wouter";
import { Search, Sparkles, ArrowLeft, ExternalLink, Copy, Check, RefreshCw, Globe, BookOpen, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/hooks/use-toast";

interface Source {
  title: string;
  url: string;
  snippet: string;
}

interface SearchState {
  loading: boolean;
  answer: string;
  sources: Source[];
  error: string | null;
  streaming: boolean;
}

export default function SearchResults() {
  const searchParams = useSearch();
  const params = new URLSearchParams(searchParams);
  const initialQuery = params.get("q") || "";
  const [query, setQuery] = useState(initialQuery);
  const [searchInput, setSearchInput] = useState(initialQuery);
  const [followUpInput, setFollowUpInput] = useState("");
  const [, navigate] = useLocation();
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();
  const answerRef = useRef<HTMLDivElement>(null);

  const [state, setState] = useState<SearchState>({
    loading: false,
    answer: "",
    sources: [],
    error: null,
    streaming: false,
  });

  const streamSearch = useCallback(async (body: object) => {
    const response = await fetch("/api/search", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!response.ok) throw new Error("Search failed");

    const reader = response.body?.getReader();
    if (!reader) throw new Error("No response stream");

    const decoder = new TextDecoder();
    let buffer = "";

    setState((prev) => ({ ...prev, loading: false, streaming: true }));

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        if (!line.startsWith("data: ")) continue;
        try {
          const event = JSON.parse(line.slice(6));
          if (event.type === "sources") {
            setState((prev) => ({ ...prev, sources: event.data }));
          } else if (event.type === "answer") {
            setState((prev) => ({ ...prev, answer: prev.answer + event.data }));
          } else if (event.type === "done") {
            setState((prev) => ({ ...prev, streaming: false }));
          } else if (event.type === "error") {
            setState((prev) => ({ ...prev, error: event.data, streaming: false }));
          }
        } catch {}
      }
    }
  }, []);

  const performSearch = useCallback(async (q: string) => {
    if (!q.trim()) return;
    setState({ loading: true, answer: "", sources: [], error: null, streaming: false });
    setFollowUpInput("");
    try {
      await streamSearch({ query: q });
    } catch {
      setState((prev) => ({ ...prev, loading: false, streaming: false, error: "Something went wrong. Please try again." }));
    }
  }, [streamSearch]);

  const handleFollowUp = useCallback(async () => {
    if (!followUpInput.trim() || state.loading || !state.answer) return;
    const followUp = followUpInput.trim();
    const previousAnswer = state.answer;
    setFollowUpInput("");

    setState({ loading: true, answer: "", sources: [], error: null, streaming: false });

    try {
      await streamSearch({ query, previousAnswer, followUp });
    } catch {
      setState((prev) => ({ ...prev, loading: false, streaming: false, error: "Something went wrong. Please try again." }));
    }
  }, [followUpInput, state.answer, state.loading, query, streamSearch]);

  useEffect(() => {
    if (initialQuery) {
      performSearch(initialQuery);
    }
  }, [initialQuery, performSearch]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchInput.trim() && searchInput.trim() !== query) {
      setQuery(searchInput.trim());
      navigate(`/search?q=${encodeURIComponent(searchInput.trim())}`, { replace: true });
      performSearch(searchInput.trim());
    }
  };

  const handleCopy = async () => {
    if (state.answer) {
      await navigator.clipboard.writeText(state.answer);
      setCopied(true);
      toast({ title: "Copied to clipboard" });
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const formatAnswer = (text: string) => {
    const lines = text.split("\n");
    return lines.map((line, i) => {
      if (line.startsWith("## ")) {
        return (
          <h2 key={i} className="text-lg font-semibold mt-6 mb-2 text-foreground">
            {line.slice(3)}
          </h2>
        );
      }
      if (line.startsWith("### ")) {
        return (
          <h3 key={i} className="text-base font-semibold mt-4 mb-1.5 text-foreground">
            {line.slice(4)}
          </h3>
        );
      }
      if (line.startsWith("- ") || line.startsWith("* ")) {
        return (
          <li key={i} className="ml-4 mb-1 text-foreground/90 list-disc">
            {renderInlineFormatting(line.slice(2))}
          </li>
        );
      }
      if (line.match(/^\d+\.\s/)) {
        const content = line.replace(/^\d+\.\s/, "");
        return (
          <li key={i} className="ml-4 mb-1 text-foreground/90 list-decimal">
            {renderInlineFormatting(content)}
          </li>
        );
      }
      if (line.trim() === "") {
        return <div key={i} className="h-2" />;
      }
      return (
        <p key={i} className="mb-2 text-foreground/90 leading-relaxed">
          {renderInlineFormatting(line)}
        </p>
      );
    });
  };

  const renderInlineFormatting = (text: string) => {
    const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
    return parts.map((part, i) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return (
          <strong key={i} className="font-semibold text-foreground">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith("`") && part.endsWith("`")) {
        return (
          <code key={i} className="px-1.5 py-0.5 rounded bg-muted text-sm font-mono">
            {part.slice(1, -1)}
          </code>
        );
      }
      return part;
    });
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-lg border-b border-border">
        <div className="max-w-4xl mx-auto flex items-center gap-3 px-4 py-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => navigate("/")}
            data-testid="button-back"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>

          <button
            onClick={() => navigate("/")}
            className="flex items-center gap-1.5 mr-2 cursor-pointer"
            data-testid="link-home-logo"
          >
            <Sparkles className="w-4 h-4 text-primary" />
            <span className="font-serif font-bold text-lg">
              Ind<span className="text-primary">X</span>
            </span>
          </button>

          <form onSubmit={handleSearch} className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-full h-10 pl-10 pr-4 rounded-lg bg-card border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all text-sm"
              data-testid="input-search-results"
            />
          </form>
        </div>
      </header>

      <main className="flex-1 max-w-4xl mx-auto w-full px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <AnimatePresence mode="wait">
              {state.loading ? (
                <motion.div
                  key="loading"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="space-y-4"
                >
                  <div className="rounded-xl bg-card border border-border p-6">
                    <div className="flex items-center gap-2 mb-4">
                      <div className="w-5 h-5 rounded-full bg-primary/20 animate-pulse" />
                      <Skeleton className="h-4 w-32" />
                    </div>
                    <div className="space-y-3">
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-5/6" />
                      <Skeleton className="h-4 w-4/6" />
                      <Skeleton className="h-4 w-full" />
                      <Skeleton className="h-4 w-3/4" />
                    </div>
                  </div>
                </motion.div>
              ) : state.error ? (
                <motion.div
                  key="error"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="rounded-xl bg-destructive/5 border border-destructive/20 p-6 text-center"
                >
                  <p className="text-destructive mb-3">{state.error}</p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => performSearch(query)}
                    data-testid="button-retry"
                  >
                    <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                    Try again
                  </Button>
                </motion.div>
              ) : (
                <motion.div
                  key="answer"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                >
                  <div className="rounded-xl bg-card border border-border p-6">
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-lg bg-primary/10 flex items-center justify-center">
                          <Sparkles className="w-3.5 h-3.5 text-primary" />
                        </div>
                        <span className="text-sm font-medium text-muted-foreground">AI Answer</span>
                        {state.streaming && (
                          <span className="inline-flex items-center gap-1 text-xs text-primary">
                            <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                            Generating
                          </span>
                        )}
                      </div>
                      {state.answer && !state.streaming && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={handleCopy}
                          data-testid="button-copy"
                        >
                          {copied ? (
                            <Check className="w-3.5 h-3.5 text-green-500" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </Button>
                      )}
                    </div>
                    <div ref={answerRef} className="text-sm leading-relaxed" data-testid="text-answer">
                      {formatAnswer(state.answer)}
                      {state.streaming && (
                        <span className="inline-block w-2 h-4 bg-primary/60 animate-pulse ml-0.5" />
                      )}
                    </div>
                  </div>

                  {state.answer && !state.streaming && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-3 flex gap-2 items-center"
                    >
                      <div className="flex-1 relative">
                        <input
                          value={followUpInput}
                          onChange={(e) => setFollowUpInput(e.target.value)}
                          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleFollowUp(); } }}
                          placeholder="Ask a follow-up question..."
                          className="w-full rounded-xl bg-card border border-border px-4 py-2.5 pr-11 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all"
                          data-testid="input-follow-up"
                        />
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={handleFollowUp}
                          disabled={!followUpInput.trim()}
                          className="absolute right-1.5 top-1/2 -translate-y-1/2 h-7 w-7"
                          data-testid="button-follow-up"
                        >
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </motion.div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-2 mb-1">
              <BookOpen className="w-3.5 h-3.5 text-muted-foreground" />
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">Sources</span>
            </div>
            {state.loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="rounded-lg bg-card border border-border p-4">
                    <Skeleton className="h-3.5 w-3/4 mb-2" />
                    <Skeleton className="h-3 w-full mb-1" />
                    <Skeleton className="h-3 w-2/3" />
                  </div>
                ))}
              </div>
            ) : state.sources.length > 0 ? (
              <div className="space-y-2">
                {state.sources.map((source, i) => (
                  <motion.a
                    key={i}
                    href={source.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className="block rounded-lg bg-card border border-border p-3.5 hover-elevate active-elevate-2 transition-colors group"
                    data-testid={`link-source-${i}`}
                  >
                    <div className="flex items-start gap-2">
                      <div className="w-5 h-5 rounded bg-muted flex items-center justify-center flex-shrink-0 mt-0.5">
                        <Globe className="w-3 h-3 text-muted-foreground" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-sm font-medium text-foreground truncate">
                            {source.title}
                          </span>
                          <ExternalLink className="w-3 h-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                        </div>
                        <p className="text-xs text-muted-foreground mt-1 line-clamp-2 leading-relaxed">
                          {source.snippet}
                        </p>
                        <span className="text-xs text-primary/70 mt-1 block truncate">
                          {new URL(source.url).hostname}
                        </span>
                      </div>
                    </div>
                  </motion.a>
                ))}
              </div>
            ) : !state.loading && !state.error ? (
              <div className="text-sm text-muted-foreground text-center py-4">
                No sources found
              </div>
            ) : null}
          </div>
        </div>
      </main>
    </div>
  );
}
