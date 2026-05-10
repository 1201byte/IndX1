import { useState, useCallback, useRef, useEffect, useMemo } from "react";
import { useLocation } from "wouter";
import { Code2, Sparkles, Copy, Check, Loader2, RefreshCw, Eye, FileCode, ArrowRight, Clock } from "lucide-react";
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

const previewableLangs = ["html/css", "javascript", "react", "typescript"];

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

function stripCodeFences(code: string): string {
  let c = code.trim();
  const fence = c.match(/^```[a-zA-Z0-9_+-]*\n([\s\S]*?)\n?```$/);
  if (fence) return fence[1].trim();
  c = c.replace(/^```[a-zA-Z0-9_+-]*\n?/, "");
  c = c.replace(/\n?```\s*$/, "");
  return c.trim();
}

const baseStyles = `*, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: system-ui, -apple-system, sans-serif; padding: 16px; background: #fff; color: #1a1a1a; }
#root { min-height: 100px; }`;

const errorHandler = `<script>
window.addEventListener('error', function(e) {
  var root = document.getElementById('root') || document.body;
  root.innerHTML = '<pre style="color:#e53e3e;font-size:13px;padding:12px;background:#fff5f5;border-radius:8px;border:1px solid #fed7d7;white-space:pre-wrap">' + (e.message || e.error) + '</pre>';
});
</script>`;

function buildPreviewHtml(rawCode: string, language: string): string {
  const lang = language.toLowerCase();
  const code = stripCodeFences(rawCode);

  if (lang === "html/css") {
    if (code.toLowerCase().startsWith("<!doctype") || code.toLowerCase().startsWith("<html")) {
      return code;
    }
    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <style>${baseStyles}</style>
</head>
<body>
${code}
</body>
</html>`;
  }

  if (lang === "react" || lang === "typescript") {
    let cleaned = code
      .replace(/^\s*import\s+[^;]+;?\s*$/gm, "")
      .replace(/^\s*export\s+default\s+/gm, "")
      .replace(/^\s*export\s+/gm, "");
    const hasRender = /ReactDOM\.(render|createRoot)/.test(cleaned);
    const componentMatch = cleaned.match(/(?:function|const|class)\s+([A-Z][A-Za-z0-9_]*)/);
    const autoRender = !hasRender && componentMatch
      ? `\nReactDOM.createRoot(document.getElementById('root')).render(React.createElement(${componentMatch[1]}));`
      : "";
    const presetType = lang === "typescript" ? "typescript,react" : "react";
    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <style>${baseStyles}</style>
  <script crossorigin src="https://unpkg.com/react@18/umd/react.development.js"><\/script>
  <script crossorigin src="https://unpkg.com/react-dom@18/umd/react-dom.development.js"><\/script>
  <script src="https://unpkg.com/@babel/standalone/babel.min.js"><\/script>
</head>
<body>
  ${errorHandler}
  <div id="root"></div>
  <script type="text/babel" data-presets="${presetType}">
${cleaned}
${autoRender}
  <\/script>
</body>
</html>`;
  }

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <style>${baseStyles}
    #__console { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12.5px; line-height: 1.55; }
    #__console .log-line { padding: 4px 8px; border-bottom: 1px solid #f1f1f1; white-space: pre-wrap; word-break: break-word; }
    #__console .log-error { color: #c53030; background: #fff5f5; }
    #__console .log-warn { color: #b7791f; background: #fffbeb; }
    #__empty { color: #6b7280; font-size: 13px; padding: 12px; background: #f9fafb; border: 1px dashed #d1d5db; border-radius: 8px; }
  </style>
</head>
<body>
  ${errorHandler}
  <div id="root"></div>
  <div id="__console"></div>
  <script>
    (function(){
      var box = document.getElementById('__console');
      function fmt(a){ try { return typeof a === 'object' ? JSON.stringify(a, null, 2) : String(a); } catch(e){ return String(a); } }
      function add(cls, args){ var d = document.createElement('div'); d.className = 'log-line ' + cls; d.textContent = Array.from(args).map(fmt).join(' '); box.appendChild(d); }
      var orig = { log: console.log, error: console.error, warn: console.warn, info: console.info };
      console.log = function(){ add('log-info', arguments); orig.log.apply(console, arguments); };
      console.info = function(){ add('log-info', arguments); orig.info.apply(console, arguments); };
      console.warn = function(){ add('log-warn', arguments); orig.warn.apply(console, arguments); };
      console.error = function(){ add('log-error', arguments); orig.error.apply(console, arguments); };
    })();
  <\/script>
  <script>
    try {
${code}
    } catch(e) {
      console.error(e && e.message ? e.message : e);
    }
    (function(){
      var root = document.getElementById('root');
      var box = document.getElementById('__console');
      if (!root.innerHTML.trim() && !box.innerHTML.trim()) {
        var msg = document.createElement('div');
        msg.id = '__empty';
        msg.textContent = 'Script ran successfully, but produced no visible output. Add console.log(...) or DOM updates to #root to see results.';
        document.body.appendChild(msg);
      }
    })();
  <\/script>
</body>
</html>`;
}

async function streamCodeGen(
  body: object,
  onChunk: (chunk: string) => void,
  onDone: () => void,
  onError: (msg: string) => void
) {
  const response = await fetch("/api/generate-code", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error("Code generation failed");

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
        if (event.type === "code") onChunk(event.data);
        else if (event.type === "done") onDone();
        else if (event.type === "error") onError(event.data);
      } catch {}
    }
  }
}

export default function CodeGen() {
  const [location, navigate] = useLocation();
  const urlPrompt = new URLSearchParams(window.location.search).get("prompt") || "";
  const [prompt, setPrompt] = useState(urlPrompt);
  const [language, setLanguage] = useState("JavaScript");
  const [copied, setCopied] = useState(false);
  const [viewMode, setViewMode] = useState<"code" | "preview">("code");
  const [refinementInput, setRefinementInput] = useState("");
  const refinementRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const codeRef = useRef<HTMLPreElement>(null);

  const [state, setState] = useState<GenState>({
    loading: false,
    code: "",
    streaming: false,
    error: null,
  });

  const canPreview = previewableLangs.includes(language.toLowerCase());

  const previewHtml = useMemo(() => {
    if (!state.code || !canPreview) return "";
    return buildPreviewHtml(state.code, language);
  }, [state.code, language, canPreview]);

  useEffect(() => {
    if (codeRef.current && state.streaming) {
      codeRef.current.scrollTop = codeRef.current.scrollHeight;
    }
  }, [state.code, state.streaming]);

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("id");
    if (!id) return;
    let cancelled = false;
    fetch(`/api/code-generations/${id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        setPrompt(data.prompt || "");
        if (data.language) {
          const match = languages.find((l) => l.toLowerCase() === data.language.toLowerCase());
          if (match) setLanguage(match);
        }
        if (data.code) setState({ loading: false, code: data.code, streaming: false, error: null });
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [location]);

  useEffect(() => {
    if (!canPreview && viewMode === "preview") {
      setViewMode("code");
    }
  }, [language, canPreview, viewMode]);

  const handleGenerate = useCallback(async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!prompt.trim() || state.loading) return;

    setState({ loading: true, code: "", streaming: false, error: null });
    setViewMode("code");
    setRefinementInput("");

    try {
      await streamCodeGen(
        { prompt: prompt.trim(), language: language.toLowerCase() },
        (chunk) => setState((prev) => ({ ...prev, loading: false, streaming: true, code: prev.code + chunk })),
        () => setState((prev) => ({ ...prev, streaming: false })),
        (msg) => setState((prev) => ({ ...prev, error: msg, streaming: false }))
      );
    } catch {
      setState((prev) => ({ ...prev, loading: false, streaming: false, error: "Something went wrong. Please try again." }));
    }
  }, [prompt, language, state.loading]);

  const handleRefine = useCallback(async () => {
    if (!refinementInput.trim() || state.loading || !state.code) return;
    const improvement = refinementInput.trim();
    const previousCode = state.code;
    setRefinementInput("");

    setState({ loading: true, code: "", streaming: false, error: null });
    setViewMode("code");

    try {
      await streamCodeGen(
        { prompt: prompt.trim(), language: language.toLowerCase(), previousCode, improvement },
        (chunk) => setState((prev) => ({ ...prev, loading: false, streaming: true, code: prev.code + chunk })),
        () => setState((prev) => ({ ...prev, streaming: false })),
        (msg) => setState((prev) => ({ ...prev, error: msg, streaming: false }))
      );
    } catch {
      setState((prev) => ({ ...prev, loading: false, streaming: false, error: "Something went wrong. Please try again." }));
    }
  }, [refinementInput, state.code, state.loading, prompt, language]);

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
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3 px-4 py-3">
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
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/history?tab=code")}
            data-testid="button-history-code"
          >
            <Clock className="w-3.5 h-3.5 mr-1.5" />
            History
          </Button>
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
            placeholder=""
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
                    {canPreview && !state.streaming ? (
                      <div className="flex rounded-lg bg-muted p-0.5" data-testid="toggle-view-mode">
                        <button
                          onClick={() => setViewMode("code")}
                          className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                            viewMode === "code"
                              ? "bg-background text-foreground shadow-sm"
                              : "text-muted-foreground hover:text-foreground"
                          }`}
                          data-testid="button-view-code"
                        >
                          <FileCode className="w-3 h-3" />
                          Code
                        </button>
                        <button
                          onClick={() => setViewMode("preview")}
                          className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                            viewMode === "preview"
                              ? "bg-background text-foreground shadow-sm"
                              : "text-muted-foreground hover:text-foreground"
                          }`}
                          data-testid="button-view-preview"
                        >
                          <Eye className="w-3 h-3" />
                          Preview
                        </button>
                      </div>
                    ) : (
                      <>
                        <Code2 className="w-3.5 h-3.5 text-muted-foreground" />
                        <span className="text-xs font-medium text-muted-foreground">{language}</span>
                      </>
                    )}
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

                {viewMode === "code" ? (
                  <pre
                    ref={codeRef}
                    className="p-4 overflow-x-auto text-sm font-mono leading-relaxed text-foreground/90 max-h-[500px] overflow-y-auto"
                    data-testid="text-generated-code"
                  >
                    <code>{state.code}{state.streaming && <span className="inline-block w-2 h-4 bg-primary/60 animate-pulse ml-0.5" />}</code>
                  </pre>
                ) : (
                  <div className="relative" data-testid="preview-container">
                    <iframe
                      srcDoc={previewHtml}
                      title="Code Preview"
                      sandbox="allow-scripts"
                      className="w-full border-0 bg-white rounded-b-xl"
                      style={{ minHeight: "400px" }}
                      data-testid="iframe-preview"
                    />
                  </div>
                )}
              </div>

              {state.code && !state.streaming && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-3 flex gap-2 items-center"
                >
                  <div className="flex-1 relative">
                    <input
                      ref={refinementRef}
                      value={refinementInput}
                      onChange={(e) => setRefinementInput(e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleRefine(); } }}
                      placeholder=""
                      className="w-full rounded-xl bg-card border border-border px-4 py-2.5 pr-11 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all"
                      data-testid="input-code-refinement"
                    />
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={handleRefine}
                      disabled={!refinementInput.trim()}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 h-7 w-7"
                      data-testid="button-refine-code"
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
