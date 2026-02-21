import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { ArrowLeft, Search, Trash2, Clock, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Search as SearchType } from "@shared/schema";

export default function History() {
  const [, navigate] = useLocation();
  const { toast } = useToast();

  const { data: searches, isLoading } = useQuery<SearchType[]>({
    queryKey: ["/api/searches"],
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/searches/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/searches"] });
      queryClient.invalidateQueries({ queryKey: ["/api/searches/recent"] });
      toast({ title: "Search deleted" });
    },
  });

  const clearAllMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", "/api/searches");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/searches"] });
      queryClient.invalidateQueries({ queryKey: ["/api/searches/recent"] });
      toast({ title: "History cleared" });
    },
  });

  const formatDate = (date: string | Date) => {
    const d = new Date(date);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return d.toLocaleDateString();
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-lg border-b border-border">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate("/")}
              data-testid="button-back-history"
            >
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <button
              onClick={() => navigate("/")}
              className="flex items-center gap-1.5 cursor-pointer"
              data-testid="link-home-from-history"
            >
              <Sparkles className="w-4 h-4 text-primary" />
              <span className="font-serif font-bold text-lg">
                Ind<span className="text-primary">X</span>
              </span>
            </button>
          </div>

          {searches && searches.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => clearAllMutation.mutate()}
              disabled={clearAllMutation.isPending}
              data-testid="button-clear-history"
              className="text-destructive"
            >
              <Trash2 className="w-3.5 h-3.5 mr-1.5" />
              Clear all
            </Button>
          )}
        </div>
      </header>

      <main className="flex-1 max-w-3xl mx-auto w-full px-4 py-6">
        <div className="flex items-center gap-2 mb-6">
          <Clock className="w-4 h-4 text-muted-foreground" />
          <h1 className="text-lg font-semibold">Search History</h1>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="rounded-lg bg-card border border-border p-4">
                <Skeleton className="h-4 w-2/3 mb-2" />
                <Skeleton className="h-3 w-1/4" />
              </div>
            ))}
          </div>
        ) : searches && searches.length > 0 ? (
          <div className="space-y-2">
            {searches.map((search, i) => (
              <motion.div
                key={search.id}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
                className="rounded-lg bg-card border border-border p-4 flex items-center justify-between gap-3 group"
                data-testid={`card-search-${search.id}`}
              >
                <button
                  onClick={() => navigate(`/search?q=${encodeURIComponent(search.query)}`)}
                  className="flex-1 text-left min-w-0 cursor-pointer"
                  data-testid={`link-search-${search.id}`}
                >
                  <div className="flex items-center gap-2">
                    <Search className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
                    <span className="text-sm font-medium text-foreground truncate">
                      {search.query}
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground mt-1 block ml-5.5">
                    {formatDate(search.createdAt)}
                  </span>
                </button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => deleteMutation.mutate(search.id)}
                  disabled={deleteMutation.isPending}
                  className="opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0"
                  data-testid={`button-delete-${search.id}`}
                >
                  <Trash2 className="w-3.5 h-3.5 text-muted-foreground" />
                </Button>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="text-center py-16">
            <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center mx-auto mb-4">
              <Clock className="w-5 h-5 text-muted-foreground" />
            </div>
            <p className="text-muted-foreground text-sm mb-4">No search history yet</p>
            <Button size="sm" onClick={() => navigate("/")} data-testid="button-start-searching">
              Start searching
            </Button>
          </div>
        )}
      </main>
    </div>
  );
}
