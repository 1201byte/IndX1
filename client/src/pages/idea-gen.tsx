import { useState, useCallback, useRef, useEffect } from "react";
import { useLocation } from "wouter";
import { Lightbulb, Copy, Check, Loader2, RefreshCw, ArrowRight, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/hooks/use-toast";

const categories = [
  "Business",
  "Technology",
  "Marketing",
  "Product",
  "Design",
  "Content",
  "Side Project",
  "Education",
];

const suggestions = [
  "A mobile app that helps people reduce screen time",
  "Ways to monetize a newsletter with 10k subscribers",
  "Innovative features for a fitness tracking app",
  "Creative marketing strategies for a local bakery",
];

interface GenState {
  loading: boolean;
  content: string;
  streaming: boolean;
  error: string | null;
}

async function streamIdeaGen(
  body: object,
  onChunk: (chunk: string) => void,
  onDone: () => void,
  onError: (msg: string) => void
) {
  const response = await fetch("/api/generate-ideas", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error("Idea generation failed");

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
        if (event.type === "content") onChunk(event.data);
        else if (event.type === "done") onDone();
        else if (event.type === "error") onError(event.data);
      } catch {}
    }
  }
}

export default function IdeaGen() {
  const [location, navigate] = useLocation();
  const urlPrompt = new URLSearchParams(window.location.search).get("prompt") || "";
  const [prompt, setPrompt] = useState(urlPrompt);
  const [category, setCategory] = useState("Business");
  const [copied, setCopied] = useState(false);
  const [refinementInput, setRefinementInput] = useState("");
  const { toast } = useToast();
  const contentRef = useRef<HTMLDivElement>(null);

  const [state, setState] = useState<GenState>({
    loading: false,
    content: "",
    streaming: false,
    error: null,
  });

  useEffect(() => {
    if (contentRef.current && state.streaming) {
      contentRef.current.scrollTop = contentRef.current.scrollHeight;
    }
  }, [state.content, state.streaming]);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("id");
    if (!id) return;
    let cancelled = false;
    fetch(`/api/idea-generations/${id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        setPrompt(data.prompt || "");
        if (data.category) {
          const m = categories.find((c) => c.toLowerCase() === data.category.toLowerCase());
          if (m) setCategory(m);
        }
        if (data.content) setState({ loading: false, content: data.content, streaming: false, error: null });
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [location]);

  const handleGenerate = useCallback(async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!prompt.trim() || state.loading) return;

    setState({ loading: true, content: "", streaming: false, error: null });
    setRefinementInput("");

    try {
      await streamIdeaGen(
        { prompt: prompt.trim(), category: category.toLowerCase() },
        (chunk) => setState((prev) => ({ ...prev, loading: false, streaming: true, content: prev.content + chunk })),
        () => setState((prev) => ({ ...prev, streaming: false })),
        (msg) => setState((prev) => ({ ...prev, streaming: false, error: msg }))
      );
    } catch {
      setState((prev) => ({ ...prev, loading: false, streaming: false, error: "Something went wrong. Please try again." }));
    }
  }, [prompt, category, state.loading]);

  const handleRefine = useCallback(async () => {
    if (!refinementInput.trim() || state.loading || !state.content) return;
    const improvement = refinementInput.trim();
    const previousContent = state.content;
    setRefinementInput("");

    setState({ loading: true, content: "", streaming: false, error: null });

    try {
      await streamIdeaGen(
        { prompt: prompt.trim(), category: category.toLowerCase(), previousContent, improvement },
        (chunk) => setState((prev) => ({ ...prev, loading: false, streaming: true, content: prev.content + chunk })),
        () => setState((prev) => ({ ...prev, streaming: false })),
        (msg) => setState((prev) => ({ ...prev, streaming: false, error: msg }))
      );
    } catch {
      setState((prev) => ({ ...prev, loading: false, streaming: false, error: "Something went wrong. Please try again." }));
    }
  }, [refinementInput, state.content, state.loading, prompt, category]);

  const handleCopy = () => {
    navigator.clipboard.writeText(state.content);
    setCopied(true);
    toast({ title: "Copied to clipboard" });
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <main className="flex-1 max-w-3xl mx-auto w-full px-4 py-8">
        <div className="flex items-center justify-between gap-3 mb-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center">
              <Lightbulb className="w-5 h-5 text-amber-500" />
            </div>
            <div>
              <h1 className="text-xl font-bold" data-testid="text-ideas-title">Ideas</h1>
              <p className="text-xs text-muted-foreground">AI-powered brainstorming for any topic</p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/history?tab=ideas")}
            data-testid="button-history-ideas"
          >
            <Clock className="w-3.5 h-3.5 mr-1.5" />
            History
          </Button>
        </div>

        <form onSubmit={handleGenerate} className="space-y-5">
          <div>
            <label className="text-xs font-medium text-muted-foreground mb-2 block">What do you need ideas for?</label>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder=""
              rows={3}
              className="w-full rounded-xl bg-card border border-border px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 resize-none"
              data-testid="input-idea-prompt"
            />
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground mb-2 block">Category</label>
            <div className="flex flex-wrap gap-2">
              {categories.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCategory(c)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    category === c
                      ? "bg-amber-500 text-white"
                      : "bg-card border border-border text-muted-foreground hover:text-foreground"
                  }`}
                  data-testid={`button-category-${c.toLowerCase().replace(/\s+/g, '-')}`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {suggestions.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setPrompt(s)}
                className="px-3 py-1.5 rounded-lg bg-muted text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                data-testid={`button-suggestion-${s.slice(0, 20).replace(/\s+/g, '-').toLowerCase()}`}
              >
                {s}
              </button>
            ))}
          </div>

          <Button
            type="submit"
            disabled={!prompt.trim() || state.loading}
            className="w-full bg-amber-500 hover:bg-amber-600 text-white"
            data-testid="button-generate-ideas"
          >
            {state.loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
                Brainstorming...
              </>
            ) : (
              <>
                <Lightbulb className="w-4 h-4 mr-2" />
                Generate Ideas
              </>
            )}
          </Button>
        </form>

        <AnimatePresence>
          {state.error && (
            <motion.div
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="mt-6 p-4 rounded-xl bg-destructive/10 border border-destructive/20 text-destructive text-sm"
              data-testid="text-idea-error"
            >
              {state.error}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleGenerate()}
                className="ml-2"
              >
                <RefreshCw className="w-3 h-3 mr-1" /> Retry
              </Button>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {(state.content || state.streaming) && (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mt-6"
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Lightbulb className="w-4 h-4 text-amber-500" />
                  <span className="text-sm font-medium">Generated Ideas</span>
                  {state.streaming && <Loader2 className="w-3 h-3 animate-spin text-muted-foreground" />}
                </div>
                {state.content && !state.streaming && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleCopy}
                    data-testid="button-copy-ideas"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 mr-1" /> : <Copy className="w-3.5 h-3.5 mr-1" />}
                    {copied ? "Copied" : "Copy"}
                  </Button>
                )}
              </div>

              <div
                ref={contentRef}
                className="rounded-xl bg-card border border-border p-5 text-sm text-foreground/90 leading-relaxed whitespace-pre-wrap max-h-[500px] overflow-y-auto"
                data-testid="text-generated-ideas"
              >
                {state.content}
                {state.streaming && (
                  <span className="inline-block w-1.5 h-4 bg-amber-500 ml-0.5 animate-pulse rounded-full" />
                )}
              </div>

              {state.content && !state.streaming && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-3 flex gap-2 items-center"
                >
                  <div className="flex-1 relative">
                    <input
                      value={refinementInput}
                      onChange={(e) => setRefinementInput(e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleRefine(); } }}
                      placeholder=""
                      className="w-full rounded-xl bg-card border border-border px-4 py-2.5 pr-11 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500/50 transition-all"
                      data-testid="input-ideas-refinement"
                    />
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={handleRefine}
                      disabled={!refinementInput.trim()}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 h-7 w-7"
                      data-testid="button-refine-ideas"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
