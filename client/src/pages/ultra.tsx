import { useState, useRef, useEffect, useCallback } from "react";
import { useLocation, useSearch } from "wouter";
import { Search, Zap, ArrowLeft, ExternalLink, Copy, Check, Code2, Wand2, ImageIcon, Globe, Loader2, Lightbulb, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/hooks/use-toast";

interface Source {
  title: string;
  url: string;
  snippet: string;
}

interface UltraState {
  loading: boolean;
  searchAnswer: string;
  searchSources: Source[];
  searchDone: boolean;
  code: string;
  codeDone: boolean;
  creative: string;
  creativeDone: boolean;
  imageUrl: string | null;
  imageDone: boolean;
  ideas: string;
  ideasDone: boolean;
  chat: string;
  chatDone: boolean;
  error: string | null;
}

export default function Ultra() {
  const searchParams = useSearch();
  const params = new URLSearchParams(searchParams);
  const initialQuery = params.get("q") || "";
  const [query, setQuery] = useState(initialQuery);
  const [searchInput, setSearchInput] = useState(initialQuery);
  const [, navigate] = useLocation();
  const [copiedSection, setCopiedSection] = useState<string | null>(null);
  const { toast } = useToast();

  const [state, setState] = useState<UltraState>({
    loading: false,
    searchAnswer: "",
    searchSources: [],
    searchDone: false,
    code: "",
    codeDone: false,
    creative: "",
    creativeDone: false,
    imageUrl: null,
    imageDone: false,
    error: null,
  });

  const performUltra = useCallback(async (q: string) => {
    if (!q.trim()) return;

    setState({
      loading: true, searchAnswer: "", searchSources: [], searchDone: false,
      code: "", codeDone: false, creative: "", creativeDone: false,
      imageUrl: null, imageDone: false, ideas: "", ideasDone: false,
      chat: "", chatDone: false, error: null,
    });

    try {
      const response = await fetch("/api/ultra", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: q }),
      });

      if (!response.ok) throw new Error("Ultra request failed");

      const reader = response.body?.getReader();
      if (!reader) throw new Error("No response stream");

      const decoder = new TextDecoder();
      let buffer = "";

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
            const { section, type, data } = event;

            setState((prev) => {
              const next = { ...prev };
              if (section === "search") {
                if (type === "sources") next.searchSources = data;
                else if (type === "content") next.searchAnswer += data;
                else if (type === "done") next.searchDone = true;
                else if (type === "error") next.error = data;
              } else if (section === "code") {
                if (type === "content") next.code += data;
                else if (type === "done") next.codeDone = true;
              } else if (section === "creative") {
                if (type === "content") next.creative += data;
                else if (type === "done") next.creativeDone = true;
              } else if (section === "image") {
                if (type === "done") { next.imageUrl = data; next.imageDone = true; }
                else if (type === "error") next.imageDone = true;
              } else if (section === "ideas") {
                if (type === "content") next.ideas += data;
                else if (type === "done") next.ideasDone = true;
              } else if (section === "chat") {
                if (type === "content") next.chat += data;
                else if (type === "done") next.chatDone = true;
              } else if (section === "all" && type === "done") {
                next.loading = false;
              }
              return next;
            });
          } catch {}
        }
      }

      setState((prev) => ({ ...prev, loading: false }));
    } catch (err) {
      setState((prev) => ({ ...prev, loading: false, error: "Something went wrong. Please try again." }));
    }
  }, []);

  useEffect(() => {
    if (initialQuery) performUltra(initialQuery);
  }, [initialQuery, performUltra]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchInput.trim() && searchInput.trim() !== query) {
      setQuery(searchInput.trim());
      navigate(`/ultra?q=${encodeURIComponent(searchInput.trim())}`, { replace: true });
      performUltra(searchInput.trim());
    }
  };

  const handleCopy = (text: string, section: string) => {
    navigator.clipboard.writeText(text);
    setCopiedSection(section);
    toast({ title: "Copied to clipboard" });
    setTimeout(() => setCopiedSection(null), 2000);
  };

  const allDone = state.searchDone && state.codeDone && state.creativeDone && state.imageDone && state.ideasDone && state.chatDone;
  const hasContent = state.searchAnswer || state.code || state.creative || state.imageUrl || state.ideas || state.chat;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-lg border-b border-border">
        <div className="max-w-6xl mx-auto flex items-center gap-3 px-4 h-14">
          <Button variant="ghost" size="icon" onClick={() => navigate("/")} data-testid="button-back">
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <form onSubmit={handleSearch} className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Ask anything in Ultra mode..."
              className="w-full h-10 pl-10 pr-4 rounded-lg bg-muted border border-border text-foreground text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              data-testid="input-ultra-search"
            />
          </form>
          <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-gradient-to-r from-purple-500/10 to-orange-500/10 border border-purple-500/20">
            <Zap className="w-3.5 h-3.5 text-purple-500" />
            <span className="text-xs font-semibold bg-gradient-to-r from-purple-500 to-orange-500 bg-clip-text text-transparent">Ultra</span>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl mx-auto w-full px-4 py-6">
        {!hasContent && !state.loading && (
          <div className="text-center py-20">
            <Zap className="w-12 h-12 text-purple-500 mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Ultra Mode</h2>
            <p className="text-muted-foreground text-sm">All six AI modes combined in one powerful search</p>
          </div>
        )}

        {state.loading && !hasContent && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {["Search", "Code", "Creative", "Ideas", "Chat", "Image"].map((label) => (
              <div key={label} className="rounded-xl border border-border p-5">
                <div className="flex items-center gap-2 mb-3">
                  <Skeleton className="w-5 h-5 rounded" />
                  <Skeleton className="w-20 h-4" />
                </div>
                <Skeleton className="w-full h-3 mb-2" />
                <Skeleton className="w-3/4 h-3 mb-2" />
                <Skeleton className="w-5/6 h-3" />
              </div>
            ))}
          </div>
        )}

        {(hasContent || state.loading) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-xl border border-border bg-card p-5 md:col-span-2"
              data-testid="section-search"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-blue-500/10 flex items-center justify-center">
                    <Search className="w-4 h-4 text-blue-500" />
                  </div>
                  <h3 className="font-semibold text-sm">Search Results</h3>
                  {!state.searchDone && state.loading && <Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground" />}
                  {state.searchDone && <span className="text-[10px] text-green-500 font-medium">Done</span>}
                </div>
                {state.searchAnswer && state.searchDone && (
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleCopy(state.searchAnswer, "search")} data-testid="button-copy-search">
                    {copiedSection === "search" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  </Button>
                )}
              </div>

              {state.searchSources.length > 0 && (
                <div className="flex gap-2 mb-3 overflow-x-auto pb-1">
                  {state.searchSources.slice(0, 4).map((s, i) => (
                    <a
                      key={i}
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-muted text-[11px] text-muted-foreground shrink-0"
                      data-testid={`link-source-${i}`}
                    >
                      <Globe className="w-3 h-3" />
                      <span className="truncate max-w-[120px]">{new URL(s.url).hostname.replace("www.", "")}</span>
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  ))}
                </div>
              )}

              {state.searchAnswer ? (
                <div className="text-sm text-foreground/90 leading-relaxed whitespace-pre-wrap" data-testid="text-search-answer">
                  {state.searchAnswer}
                </div>
              ) : state.loading ? (
                <div className="space-y-2">
                  <Skeleton className="w-full h-3" />
                  <Skeleton className="w-4/5 h-3" />
                  <Skeleton className="w-3/5 h-3" />
                </div>
              ) : null}
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="rounded-xl border border-border bg-card p-5"
              data-testid="section-code"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-emerald-500/10 flex items-center justify-center">
                    <Code2 className="w-4 h-4 text-emerald-500" />
                  </div>
                  <h3 className="font-semibold text-sm">Code</h3>
                  {!state.codeDone && state.loading && <Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground" />}
                  {state.codeDone && <span className="text-[10px] text-green-500 font-medium">Done</span>}
                </div>
                {state.code && state.codeDone && (
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleCopy(state.code, "code")} data-testid="button-copy-code">
                    {copiedSection === "code" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  </Button>
                )}
              </div>

              {state.code ? (
                <pre className="text-xs font-mono text-foreground/80 bg-muted rounded-lg p-3 overflow-x-auto max-h-64 overflow-y-auto" data-testid="text-code-output">
                  <code>{state.code}</code>
                </pre>
              ) : state.loading ? (
                <div className="space-y-2">
                  <Skeleton className="w-full h-3" />
                  <Skeleton className="w-3/4 h-3" />
                  <Skeleton className="w-5/6 h-3" />
                </div>
              ) : null}
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="rounded-xl border border-border bg-card p-5"
              data-testid="section-creative"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-purple-500/10 flex items-center justify-center">
                    <Wand2 className="w-4 h-4 text-purple-500" />
                  </div>
                  <h3 className="font-semibold text-sm">Creative</h3>
                  {!state.creativeDone && state.loading && <Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground" />}
                  {state.creativeDone && <span className="text-[10px] text-green-500 font-medium">Done</span>}
                </div>
                {state.creative && state.creativeDone && (
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleCopy(state.creative, "creative")} data-testid="button-copy-creative">
                    {copiedSection === "creative" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  </Button>
                )}
              </div>

              {state.creative ? (
                <div className="text-sm text-foreground/90 leading-relaxed whitespace-pre-wrap max-h-64 overflow-y-auto" data-testid="text-creative-output">
                  {state.creative}
                </div>
              ) : state.loading ? (
                <div className="space-y-2">
                  <Skeleton className="w-full h-3" />
                  <Skeleton className="w-4/5 h-3" />
                  <Skeleton className="w-2/3 h-3" />
                </div>
              ) : null}
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="rounded-xl border border-border bg-card p-5"
              data-testid="section-ideas"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-amber-500/10 flex items-center justify-center">
                    <Lightbulb className="w-4 h-4 text-amber-500" />
                  </div>
                  <h3 className="font-semibold text-sm">Ideas</h3>
                  {!state.ideasDone && state.loading && <Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground" />}
                  {state.ideasDone && <span className="text-[10px] text-green-500 font-medium">Done</span>}
                </div>
                {state.ideas && state.ideasDone && (
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleCopy(state.ideas, "ideas")} data-testid="button-copy-ideas">
                    {copiedSection === "ideas" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  </Button>
                )}
              </div>

              {state.ideas ? (
                <div className="text-sm text-foreground/90 leading-relaxed whitespace-pre-wrap max-h-64 overflow-y-auto" data-testid="text-ideas-output">
                  {state.ideas}
                </div>
              ) : state.loading ? (
                <div className="space-y-2">
                  <Skeleton className="w-full h-3" />
                  <Skeleton className="w-4/5 h-3" />
                  <Skeleton className="w-2/3 h-3" />
                </div>
              ) : null}
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.25 }}
              className="rounded-xl border border-border bg-card p-5"
              data-testid="section-chat"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-cyan-500/10 flex items-center justify-center">
                    <MessageSquare className="w-4 h-4 text-cyan-500" />
                  </div>
                  <h3 className="font-semibold text-sm">Chat</h3>
                  {!state.chatDone && state.loading && <Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground" />}
                  {state.chatDone && <span className="text-[10px] text-green-500 font-medium">Done</span>}
                </div>
                {state.chat && state.chatDone && (
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleCopy(state.chat, "chat")} data-testid="button-copy-chat">
                    {copiedSection === "chat" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  </Button>
                )}
              </div>

              {state.chat ? (
                <div className="text-sm text-foreground/90 leading-relaxed whitespace-pre-wrap max-h-64 overflow-y-auto" data-testid="text-chat-output">
                  {state.chat}
                </div>
              ) : state.loading ? (
                <div className="space-y-2">
                  <Skeleton className="w-full h-3" />
                  <Skeleton className="w-4/5 h-3" />
                  <Skeleton className="w-2/3 h-3" />
                </div>
              ) : null}
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="rounded-xl border border-border bg-card p-5 md:col-span-2"
              data-testid="section-image"
            >
              <div className="flex items-center gap-2 mb-3">
                <div className="w-7 h-7 rounded-lg bg-orange-500/10 flex items-center justify-center">
                  <ImageIcon className="w-4 h-4 text-orange-500" />
                </div>
                <h3 className="font-semibold text-sm">Image</h3>
                {!state.imageDone && state.loading && <Loader2 className="w-3.5 h-3.5 animate-spin text-muted-foreground" />}
                {state.imageDone && state.imageUrl && <span className="text-[10px] text-green-500 font-medium">Done</span>}
                {state.imageDone && !state.imageUrl && <span className="text-[10px] text-muted-foreground font-medium">Skipped</span>}
              </div>

              {state.imageUrl ? (
                <div className="flex justify-center">
                  <img
                    src={state.imageUrl}
                    alt={query}
                    className="rounded-lg max-h-72 object-contain"
                    data-testid="img-ultra-result"
                  />
                </div>
              ) : state.loading && !state.imageDone ? (
                <div className="flex items-center justify-center py-12">
                  <div className="text-center">
                    <Loader2 className="w-8 h-8 animate-spin text-orange-500/50 mx-auto mb-2" />
                    <p className="text-xs text-muted-foreground">Generating image...</p>
                  </div>
                </div>
              ) : state.imageDone && !state.imageUrl ? (
                <p className="text-xs text-muted-foreground text-center py-6">Image generation was skipped or failed</p>
              ) : null}
            </motion.div>
          </div>
        )}

        {allDone && hasContent && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center mt-6"
          >
            <p className="text-xs text-muted-foreground flex items-center justify-center gap-1.5">
              <Zap className="w-3 h-3 text-purple-500" />
              All 6 modes completed
            </p>
          </motion.div>
        )}
      </main>
    </div>
  );
}
