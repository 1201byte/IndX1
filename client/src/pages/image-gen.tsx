import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { ImageIcon, Sparkles, Download, Loader2, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/hooks/use-toast";

type ImageSize = "1024x1024" | "1024x1536" | "1536x1024";

export default function ImageGen() {
  const [location, navigate] = useLocation();
  const urlPrompt = new URLSearchParams(window.location.search).get("prompt") || "";
  const [prompt, setPrompt] = useState(urlPrompt);
  const [size, setSize] = useState<ImageSize>("1024x1024");
  const [sdPrompt, setSdPrompt] = useState(false);
  const [loading, setLoading] = useState(false);
  const [imageData, setImageData] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("id");
    if (!id) return;
    let cancelled = false;
    fetch(`/api/image-generations/${id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        setPrompt(data.prompt || "");
        if (data.size) setSize(data.size);
        if (data.imageData) setImageData(data.imageData);
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [location]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || loading) return;

    setLoading(true);
    setError(null);
    setImageData(null);

    try {
      const response = await fetch("/api/generate-image", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: prompt.trim(), size, sdPrompt }),
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err.error || "Failed to generate image");
      }

      const data = await response.json();
      if (data.b64_json) {
        setImageData(`data:image/png;base64,${data.b64_json}`);
      } else if (data.url) {
        setImageData(data.url);
      } else {
        throw new Error("No image data received");
      }
    } catch (err: any) {
      setError(err.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = () => {
    if (!imageData) return;
    const link = document.createElement("a");
    link.href = imageData;
    link.download = `indx-image-${Date.now()}.png`;
    link.click();
    toast({ title: "Image downloaded" });
  };

  const suggestions = [
    "A futuristic city at sunset with flying cars",
    "A cozy cabin in snowy mountains",
    "An astronaut riding a horse on Mars",
    "A magical forest with glowing mushrooms",
  ];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-lg border-b border-border">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3 px-4 py-3">
          <button
            onClick={() => navigate("/")}
            className="flex items-center gap-1.5 cursor-pointer"
            data-testid="link-home-from-image"
          >
            <Sparkles className="w-4 h-4 text-primary" />
            <span className="font-serif font-bold text-lg">
              Ind<span className="text-primary">X</span>
            </span>
          </button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/history?tab=images")}
            data-testid="button-history-image"
          >
            <Clock className="w-3.5 h-3.5 mr-1.5" />
            History
          </Button>
        </div>
      </header>

      <main className="flex-1 max-w-3xl mx-auto w-full px-4 py-6">
        <div className="flex items-center gap-2 mb-6">
          <ImageIcon className="w-4 h-4 text-muted-foreground" />
          <h1 className="text-lg font-semibold" data-testid="text-image-title">ImageX</h1>
        </div>

        <form onSubmit={handleGenerate} className="space-y-4 mb-6">
          <div className="relative">
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder=""
              rows={3}
              className="w-full rounded-xl bg-card border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/50 transition-all text-sm p-4 resize-none"
              data-testid="input-image-prompt"
            />
          </div>

          <label className="flex items-center gap-2 cursor-pointer select-none w-fit" data-testid="label-sd-prompt">
            <input
              type="checkbox"
              checked={sdPrompt}
              onChange={(e) => setSdPrompt(e.target.checked)}
              className="w-4 h-4 rounded border-border accent-primary cursor-pointer"
              data-testid="checkbox-sd-prompt"
            />
            <span className="text-xs text-muted-foreground">
              SD prompt syntax (weights, [negatives], BREAK)
            </span>
          </label>

          <div className="flex items-center gap-3">
            <div className="flex gap-2">
              {(["1024x1024", "1024x1536", "1536x1024"] as ImageSize[]).map((s) => {
                const label = s === "1024x1024" ? "Square" : s === "1024x1536" ? "Portrait" : "Landscape";
                return (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSize(s)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      size === s
                        ? "bg-primary text-primary-foreground"
                        : "bg-card border border-border text-muted-foreground hover:text-foreground"
                    }`}
                    data-testid={`button-size-${s}`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            <Button
              type="submit"
              disabled={!prompt.trim() || loading}
              className="ml-auto"
              data-testid="button-generate"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 mr-1.5" />
                  Generate
                </>
              )}
            </Button>
          </div>
        </form>

        {!imageData && !loading && !error && (
          <div className="mb-6">
            <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3 block">Try these</span>
            <div className="flex flex-wrap gap-2">
              {suggestions.map((s) => (
                <button
                  key={s}
                  onClick={() => setPrompt(s)}
                  className="px-3 py-1.5 rounded-lg bg-card border border-border text-sm text-muted-foreground hover-elevate active-elevate-2 transition-colors cursor-pointer"
                  data-testid={`button-suggestion-${s.slice(0, 20).replace(/\s+/g, '-').toLowerCase()}`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        <AnimatePresence mode="wait">
          {loading && (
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
              <p className="text-sm text-muted-foreground">Creating your image...</p>
              <p className="text-xs text-muted-foreground/60 mt-1">This may take a moment</p>
            </motion.div>
          )}

          {error && (
            <motion.div
              key="error"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="rounded-xl bg-destructive/5 border border-destructive/20 p-6 text-center"
            >
              <p className="text-destructive text-sm" data-testid="text-image-error">{error}</p>
              <Button
                variant="outline"
                size="sm"
                onClick={handleGenerate}
                className="mt-3"
                data-testid="button-retry-image"
              >
                Try again
              </Button>
            </motion.div>
          )}

          {imageData && (
            <motion.div
              key="result"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="space-y-3"
            >
              <div className="rounded-xl bg-card border border-border overflow-hidden">
                <img
                  src={imageData}
                  alt={prompt}
                  className="w-full h-auto"
                  data-testid="img-generated"
                />
              </div>
              <div className="flex items-center justify-between">
                <p className="text-xs text-muted-foreground truncate max-w-[70%]">{prompt}</p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleDownload}
                  data-testid="button-download"
                >
                  <Download className="w-3.5 h-3.5 mr-1.5" />
                  Download
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
