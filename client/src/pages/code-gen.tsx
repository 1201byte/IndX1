import { useState, useCallback, useRef, useEffect } from "react";
import { useLocation } from "wouter";
import { Code2, Sparkles, Copy, Check, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/hooks/use-toast";

const languages = [
  "JavaScript",
  "TypeScript",
  "Python",
  "HTML/CSS",
  "SQL",
  "React",
  "Node.js",
  "Go",
  "Rust",
  "Java",
];

const suggestions = [
  "A REST API with Express and CRUD endpoints",
  "A React hook for debounced search",
  "A Python script to parse CSV files",
  "A SQL query to find duplicate records",
];

interface GenState {
  loading: boolean;
  code: string;
  streaming: boolean;
  error: string | null;
}

export default function CodeGen() {
  const [, navigate] = useLocation();
  const [prompt, setPrompt] = useState("");
  const [language, setLanguage] = useState("JavaScript");
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();
  const codeRef = useRef<HTMLPreElement>(null);

  const [state, setState] = useState<GenState>({
    loading: false,
    code: "",
    streaming: false,
    error: null,
  });

  useEffect(() => {
    if (codeRef.current && state.streaming) {
      codeRef.current.scrollTop = codeRef.current.scrollHeight;
    }
  }, [state.code, state.streaming]);

  const handleGenerate = useCallback(async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!prompt.trim() || state.loading) return;

    setState({ loading: true, code: "", streaming: false, error: null });

    try {
      const response = await fetch("/api/generate-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: prompt.trim(), language: language.toLowerCase() }),
      });

      if (!response.ok) throw new Error("Code generation failed");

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
            if (event.type === "code") {
              setState((prev) => ({ ...prev, code: prev.code + event.data }));
            } else if (event.type === "done") {
              setState((prev) => ({ ...prev, streaming: false }));
            } else if (event.type === "error") {
              setState((prev) => ({ ...prev, error: event.data, streaming: false }));
            }
          } catch {}
        }
      }
    } catch {
      setState((prev) => ({
        ...prev,
        loading: false,
        streaming: false,
        error: "Something went wrong. Please try again.",
      }));
    }
  }, [prompt, language, state.loading]);

  const handleCopy = async () => {
    if (state.code) {
      await navigator.clipboard.writeText(state.code);
      setCopied(true);
      toast({ title: "Code copied to clipboard" });
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-lg border-b border-border">
        <div className="max-w-4xl mx-auto flex items-center gap-3 px-4 py-3">
          <button
            onClick={() => navigate("/")}
            className="flex items-center gap-1.5 cursor-pointer"
            data-testid="link-home-from-code"
          >
            <Sparkles className="w-4 h-4 text-primary" />
            <span className="font-serif font-bold text-lg">
              Ind<span className="text-primary">X</span>
            </span>
          </button>
        </div>
      </header>

      <main className="flex-1 max-w-4xl mx-auto w-full px-4 py-6">
        <div className="flex items-center gap-2 mb-6">
          <Code2 className="w-4 h-4 text-muted-foreground" />
          <h1 className="text-lg font-semibold" data-testid="text-code-title">InCode</h1>
        </div>

        <form onSubmit={handleGenerate} className="space-y-4 mb-6">
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe the code you want to generate..."
            rows={3}
            className="w-full rounded-xl bg-card border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all text-sm p-4 resize-none"
            data-testid="input-code-prompt"
          />

          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex gap-1.5 flex-wrap">
              {languages.map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLanguage(lang)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    language === lang
                      ? "bg-primary text-primary-foreground"
                      : "bg-card border border-border text-muted-foreground hover:text-foreground"
                  }`}
                  data-testid={`button-lang-${lang.toLowerCase().replace(/[^a-z]/g, '')}`}
                >
                  {lang}
                </button>
              ))}
            </div>

            <Button
              type="submit"
              disabled={!prompt.trim() || state.loading}
              className="ml-auto"
              data-testid="button-generate-code"
            >
              {state.loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Code2 className="w-4 h-4 mr-1.5" />
                  Generate
                </>
              )}
            </Button>
          </div>
        </form>

        {!state.code && !state.loading && !state.error && (
          <div className="mb-6">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3 block">Try these</span>
            <div className="flex flex-wrap gap-2">
              {suggestions.map((s) => (
                <button
                  key={s}
                  onClick={() => setPrompt(s)}
                  className="px-3 py-1.5 rounded-lg bg-card border border-border text-sm text-muted-foreground hover-elevate active-elevate-2 transition-colors cursor-pointer"
                  data-testid={`button-code-suggestion-${s.slice(0, 15).replace(/\s+/g, '-').toLowerCase()}`}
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
              <p className="text-sm text-muted-foreground">Generating code...</p>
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
              <p className="text-destructive text-sm" data-testid="text-code-error">{state.error}</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleGenerate()}
                className="mt-3"
                data-testid="button-retry-code"
              >
                <RefreshCw className="w-3.5 h-3.5 mr-1.5" />
                Try again
              </Button>
            </motion.div>
          )}

          {(state.code || state.streaming) && (
            <motion.div
              key="result"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
            >
              <div className="rounded-xl bg-card border border-border overflow-hidden">
                <div className="flex items-center justify-between px-4 py-2.5 border-b border-border bg-muted/30">
                  <div className="flex items-center gap-2">
                    <Code2 className="w-3.5 h-3.5 text-muted-foreground" />
                    <span className="text-xs font-medium text-muted-foreground">{language}</span>
                    {state.streaming && (
                      <span className="inline-flex items-center gap-1 text-xs text-primary">
                        <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                        Generating
                      </span>
                    )}
                  </div>
                  {state.code && !state.streaming && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleCopy}
                      data-testid="button-copy-code"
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
                <pre
                  ref={codeRef}
                  className="p-4 overflow-x-auto text-sm font-mono leading-relaxed text-foreground/90 max-h-[500px] overflow-y-auto"
                  data-testid="text-generated-code"
                >
                  <code>{state.code}{state.streaming && <span className="inline-block w-2 h-4 bg-primary/60 animate-pulse ml-0.5" />}</code>
                </pre>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
