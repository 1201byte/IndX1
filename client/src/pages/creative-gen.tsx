import { useState, useCallback, useRef, useEffect } from "react";
import { useLocation } from "wouter";
import { Sparkles, Wand2, Copy, Check, Loader2, RefreshCw, ArrowRight, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/hooks/use-toast";

const formats = [
  "Story",
  "Poem",
  "Blog Post",
  "Email",
  "Social Media",
  "Song Lyrics",
  "Script",
  "Essay",
];

const tones = [
  "Professional",
  "Casual",
  "Humorous",
  "Dramatic",
  "Inspiring",
  "Romantic",
  "Dark",
  "Whimsical",
];

const suggestions = [
  "A short story about a time traveler who can only go forward 5 minutes",
  "A poem about the beauty of a rainy afternoon",
  "A witty blog post about why cats rule the internet",
  "An inspiring speech for a graduation ceremony",
];

interface GenState {
  loading: boolean;
  content: string;
  streaming: boolean;
  error: string | null;
}

async function streamCreativeGen(
  body: object,
  onChunk: (chunk: string) => void,
  onDone: () => void,
  onError: (msg: string) => void
) {
  const response = await fetch("/api/generate-creative", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error("Creative generation failed");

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

export default function CreativeGen() {
  const [location, navigate] = useLocation();
  const urlPrompt = new URLSearchParams(window.location.search).get("prompt") || "";
  const [prompt, setPrompt] = useState(urlPrompt);
  const [format, setFormat] = useState("Story");
  const [tone, setTone] = useState("Professional");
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
    fetch(`/api/creative-generations/${id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        setPrompt(data.prompt || "");
        if (data.format) {
          const m = formats.find((f) => f.toLowerCase() === data.format.toLowerCase());
          if (m) setFormat(m);
        }
        if (data.tone) {
          const m = tones.find((t) => t.toLowerCase() === data.tone.toLowerCase());
          if (m) setTone(m);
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
      await streamCreativeGen(
        { prompt: prompt.trim(), format: format.toLowerCase(), tone: tone.toLowerCase() },
        (chunk) => setState((prev) => ({ ...prev, loading: false, streaming: true, content: prev.content + chunk })),
        () => setState((prev) => ({ ...prev, streaming: false })),
        (msg) => setState((prev) => ({ ...prev, error: msg, streaming: false }))
      );
    } catch {
      setState((prev) => ({ ...prev, loading: false, streaming: false, error: "Something went wrong. Please try again." }));
    }
  }, [prompt, format, tone, state.loading]);

  const handleRefine = useCallback(async () => {
    if (!refinementInput.trim() || state.loading || !state.content) return;
    const improvement = refinementInput.trim();
    const previousContent = state.content;
    setRefinementInput("");

    setState({ loading: true, content: "", streaming: false, error: null });

    try {
      await streamCreativeGen(
        { prompt: prompt.trim(), format: format.toLowerCase(), tone: tone.toLowerCase(), previousContent, improvement },
        (chunk) => setState((prev) => ({ ...prev, loading: false, streaming: true, content: prev.content + chunk })),
        () => setState((prev) => ({ ...prev, streaming: false })),
        (msg) => setState((prev) => ({ ...prev, error: msg, streaming: false }))
      );
    } catch {
      setState((prev) => ({ ...prev, loading: false, streaming: false, error: "Something went wrong. Please try again." }));
    }
  }, [refinementInput, state.content, state.loading, prompt, format, tone]);

  const handleCopy = async () => {
    if (state.content) {
      await navigator.clipboard.writeText(state.content);
      setCopied(true);
      toast({ title: "Content copied to clipboard" });
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-lg border-b border-border">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3 px-4 py-3">
          <button
            onClick={() => navigate("/")}
            className="flex items-center gap-1.5 cursor-pointer"
            data-testid="link-home-from-creative"
          >
            <Sparkles className="w-4 h-4 text-primary" />
            <span className="font-serif font-bold text-lg">
              Ind<span className="text-primary">X</span>
            </span>
          </button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/history?tab=creative")}
            data-testid="button-history-creative"
          >
            <Clock className="w-3.5 h-3.5 mr-1.5" />
            History
          </Button>
        </div>
      </header>

      <main className="flex-1 max-w-4xl mx-auto w-full px-4 py-6">
        <div className="flex items-center gap-2 mb-6">
          <Wand2 className="w-4 h-4 text-muted-foreground" />
          <h1 className="text-lg font-semibold" data-testid="text-creative-title">Creative Mode</h1>
        </div>

        <form onSubmit={handleGenerate} className="space-y-4 mb-6">
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder=""
            rows={3}
            className="w-full rounded-xl bg-card border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all text-sm p-4 resize-none"
            data-testid="input-creative-prompt"
          />

          <div className="space-y-3">
            <div>
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2 block">Format</span>
              <div className="flex gap-1.5 flex-wrap">
                {formats.map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setFormat(f)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      format === f
                        ? "bg-primary text-primary-foreground"
                        : "bg-card border border-border text-muted-foreground hover:text-foreground"
                    }`}
                    data-testid={`button-format-${f.toLowerCase().replace(/\s+/g, '-')}`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2 block">Tone</span>
              <div className="flex gap-1.5 flex-wrap">
                {tones.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTone(t)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      tone === t
                        ? "bg-primary text-primary-foreground"
                        : "bg-card border border-border text-muted-foreground hover:text-foreground"
                    }`}
                    data-testid={`button-tone-${t.toLowerCase()}`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <Button
              type="submit"
              disabled={!prompt.trim() || state.loading}
              data-testid="button-generate-creative"
            >
              {state.loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                  Creating...
                </>
              ) : (
                <>
                  <Wand2 className="w-4 h-4 mr-1.5" />
                  Create
                </>
              )}
            </Button>
          </div>
        </form>

        {!state.content && !state.loading && !state.error && (
          <div className="mb-6">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3 block">Try these</span>
            <div className="flex flex-col gap-2">
              {suggestions.map((s) => (
                <button
                  key={s}
                  onClick={() => setPrompt(s)}
                  className="px-3 py-2 rounded-lg bg-card border border-border text-sm text-muted-foreground hover:text-foreground text-left transition-colors cursor-pointer"
                  data-testid="button-creative-suggestion"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        <AnimatePresence mode="wait">
          {state.loading && (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center py-16"
            >
              <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
                <Loader2 className="w-8 h-8 text-primary animate-spin" />
              </div>
              <p className="text-sm text-muted-foreground">Creating your {format.toLowerCase()}...</p>
            </motion.div>
          )}

          {state.error && (
            <motion.div
              key="error"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="rounded-xl bg-destructive/5 border border-destructive/20 p-6 text-center"
            >
              <p className="text-destructive text-sm" data-testid="text-creative-error">{state.error}</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleGenerate()}
                className="mt-3"
                data-testid="button-retry-creative"
              >
                <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                Try again
              </Button>
            </motion.div>
          )}

          {(state.content || state.streaming) && (
            <motion.div
              key="result"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <div className="rounded-xl bg-card border border-border overflow-hidden">
                <div className="flex items-center justify-between px-4 py-2.5 border-b border-border bg-muted/30">
                  <div className="flex items-center gap-2">
                    <Wand2 className="w-3.5 h-3.5 text-muted-foreground" />
                    <span className="text-xs font-medium text-muted-foreground">{format}</span>
                    <span className="text-xs text-muted-foreground/60">·</span>
                    <span className="text-xs text-muted-foreground">{tone}</span>
                    {state.streaming && (
                      <span className="inline-flex items-center gap-1 text-xs text-primary">
                        <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                        Writing
                      </span>
                    )}
                  </div>
                  {state.content && !state.streaming && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleCopy}
                      data-testid="button-copy-creative"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3.5 h-3.5 mr-1 text-green-500" />
                          <span className="text-xs">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5 mr-1" />
                          <span className="text-xs">Copy</span>
                        </>
                      )}
                    </Button>
                  )}
                </div>
                <div
                  ref={contentRef}
                  className="p-5 text-sm leading-relaxed text-foreground/90 max-h-[500px] overflow-y-auto whitespace-pre-wrap"
                  data-testid="text-generated-creative"
                >
                  {state.content}
                  {state.streaming && <span className="inline-block w-2 h-4 bg-primary/60 animate-pulse ml-0.5" />}
                </div>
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
                      className="w-full rounded-xl bg-card border border-border px-4 py-2.5 pr-11 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all"
                      data-testid="input-creative-refinement"
                    />
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={handleRefine}
                      disabled={!refinementInput.trim()}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 h-7 w-7"
                      data-testid="button-refine-creative"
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
