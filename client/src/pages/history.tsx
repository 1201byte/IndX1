import { useState } from "react";
import { useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Search, Trash2, Clock, Sparkles, ImageIcon, Code2, Wand2, Lightbulb, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Search as SearchType, ImageGeneration, CodeGeneration, CreativeGeneration, IdeaGeneration, ChatConversation } from "@shared/schema";

type TabId = "searches" | "images" | "code" | "creative" | "ideas" | "chats";

const tabs: { id: TabId; label: string; icon: typeof Search }[] = [
  { id: "searches", label: "Searches", icon: Search },
  { id: "images", label: "Images", icon: ImageIcon },
  { id: "code", label: "Code", icon: Code2 },
  { id: "creative", label: "Creative", icon: Wand2 },
  { id: "ideas", label: "Ideas", icon: Lightbulb },
  { id: "chats", label: "Chats", icon: MessageSquare },
];

const validTabs: TabId[] = ["searches", "images", "code", "creative", "ideas", "chats"];

export default function History() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const initialTab = (() => {
    const t = new URLSearchParams(window.location.search).get("tab") as TabId | null;
    return t && validTabs.includes(t) ? t : "searches";
  })();
  const [activeTab, setActiveTab] = useState<TabId>(initialTab);

  const { data: searches, isLoading: searchesLoading } = useQuery<SearchType[]>({
    queryKey: ["/api/searches"],
  });

  const { data: imageGens, isLoading: imagesLoading } = useQuery<ImageGeneration[]>({
    queryKey: ["/api/image-generations"],
  });

  const { data: codeGens, isLoading: codeLoading } = useQuery<CodeGeneration[]>({
    queryKey: ["/api/code-generations"],
  });

  const { data: creativeGens, isLoading: creativeLoading } = useQuery<CreativeGeneration[]>({
    queryKey: ["/api/creative-generations"],
  });

  const { data: ideaGens, isLoading: ideasLoading } = useQuery<IdeaGeneration[]>({
    queryKey: ["/api/idea-generations"],
  });

  const { data: chatConvs, isLoading: chatsLoading } = useQuery<ChatConversation[]>({
    queryKey: ["/api/chat-conversations"],
  });

  const deleteSearchMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/searches/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/searches"] });
      queryClient.invalidateQueries({ queryKey: ["/api/searches/recent"] });
      toast({ title: "Search deleted" });
    },
  });

  const clearSearchesMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", "/api/searches");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/searches"] });
      queryClient.invalidateQueries({ queryKey: ["/api/searches/recent"] });
      toast({ title: "Search history cleared" });
    },
  });

  const deleteImageMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/image-generations/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/image-generations"] });
      toast({ title: "Image deleted" });
    },
  });

  const clearImagesMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", "/api/image-generations");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/image-generations"] });
      toast({ title: "Image history cleared" });
    },
  });

  const deleteCodeMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/code-generations/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/code-generations"] });
      toast({ title: "Code generation deleted" });
    },
  });

  const clearCodeMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", "/api/code-generations");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/code-generations"] });
      toast({ title: "Code history cleared" });
    },
  });

  const deleteIdeaMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/idea-generations/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/idea-generations"] });
      toast({ title: "Idea generation deleted" });
    },
  });

  const clearIdeasMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", "/api/idea-generations");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/idea-generations"] });
      toast({ title: "Ideas history cleared" });
    },
  });

  const deleteChatMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/chat-conversations/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/chat-conversations"] });
      toast({ title: "Chat deleted" });
    },
  });

  const clearChatsMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", "/api/chat-conversations");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/chat-conversations"] });
      toast({ title: "Chat history cleared" });
    },
  });

  const deleteCreativeMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/creative-generations/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/creative-generations"] });
      toast({ title: "Creative generation deleted" });
    },
  });

  const clearCreativeMutation = useMutation({
    mutationFn: async () => {
      await apiRequest("DELETE", "/api/creative-generations");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/creative-generations"] });
      toast({ title: "Creative history cleared" });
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

  const activeData = activeTab === "searches" ? searches : activeTab === "images" ? imageGens : activeTab === "code" ? codeGens : activeTab === "creative" ? creativeGens : activeTab === "ideas" ? ideaGens : chatConvs;
  const isLoading = activeTab === "searches" ? searchesLoading : activeTab === "images" ? imagesLoading : activeTab === "code" ? codeLoading : activeTab === "creative" ? creativeLoading : activeTab === "ideas" ? ideasLoading : chatsLoading;
  const hasData = activeData && activeData.length > 0;

  const handleClearAll = () => {
    if (activeTab === "searches") clearSearchesMutation.mutate();
    else if (activeTab === "images") clearImagesMutation.mutate();
    else if (activeTab === "code") clearCodeMutation.mutate();
    else if (activeTab === "creative") clearCreativeMutation.mutate();
    else if (activeTab === "ideas") clearIdeasMutation.mutate();
    else clearChatsMutation.mutate();
  };

  const isClearPending = clearSearchesMutation.isPending || clearImagesMutation.isPending || clearCodeMutation.isPending || clearCreativeMutation.isPending || clearIdeasMutation.isPending || clearChatsMutation.isPending;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-lg border-b border-border">
        <div className="max-w-3xl mx-auto flex items-center justify-between gap-3 px-4 py-3">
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

          {hasData && (
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClearAll}
              disabled={isClearPending}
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
        <div className="flex items-center gap-2 mb-4">
          <Clock className="w-4 h-4 text-muted-foreground" />
          <h1 className="text-lg font-semibold" data-testid="text-history-title">History</h1>
        </div>

        <div className="flex rounded-lg bg-muted p-1 mb-6" data-testid="history-tabs">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-md text-sm font-medium transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              data-testid={`tab-history-${tab.id}`}
            >
              <tab.icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          ))}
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
        ) : hasData ? (
          <div className="space-y-2">
            {activeTab === "searches" && searches?.map((search, i) => (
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
                  onClick={() => deleteSearchMutation.mutate(search.id)}
                  disabled={deleteSearchMutation.isPending}
                  className="opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0"
                  data-testid={`button-delete-search-${search.id}`}
                >
                  <Trash2 className="w-3.5 h-3.5 text-muted-foreground" />
                </Button>
              </motion.div>
            ))}

            {activeTab === "images" && imageGens?.map((img, i) => (
              <motion.div
                key={img.id}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
                className="rounded-lg bg-card border border-border p-4 flex items-start justify-between gap-3 group"
                data-testid={`card-image-${img.id}`}
              >
                <button
                  onClick={() => navigate(`/image?id=${img.id}`)}
                  className="flex gap-3 flex-1 min-w-0 text-left cursor-pointer"
                  data-testid={`link-image-${img.id}`}
                >
                  {img.imageData && (
                    <img
                      src={img.imageData}
                      alt={img.prompt}
                      className="w-12 h-12 rounded-lg object-cover flex-shrink-0"
                      data-testid={`img-thumbnail-${img.id}`}
                    />
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground truncate" data-testid={`text-image-prompt-${img.id}`}>
                      {img.prompt}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs text-muted-foreground">{img.size}</span>
                      <span className="text-xs text-muted-foreground">{formatDate(img.createdAt)}</span>
                    </div>
                  </div>
                </button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => deleteImageMutation.mutate(img.id)}
                  disabled={deleteImageMutation.isPending}
                  className="opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0"
                  data-testid={`button-delete-image-${img.id}`}
                >
                  <Trash2 className="w-3.5 h-3.5 text-muted-foreground" />
                </Button>
              </motion.div>
            ))}

            {activeTab === "code" && codeGens?.map((gen, i) => (
              <motion.div
                key={gen.id}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
                className="rounded-lg bg-card border border-border p-4 group"
                data-testid={`card-code-${gen.id}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <button
                    onClick={() => navigate(`/code?id=${gen.id}`)}
                    className="min-w-0 flex-1 text-left cursor-pointer"
                    data-testid={`link-code-${gen.id}`}
                  >
                    <p className="text-sm font-medium text-foreground truncate" data-testid={`text-code-prompt-${gen.id}`}>
                      {gen.prompt}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-primary/10 text-primary">
                        {gen.language}
                      </span>
                      <span className="text-xs text-muted-foreground">{formatDate(gen.createdAt)}</span>
                    </div>
                  </button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => deleteCodeMutation.mutate(gen.id)}
                    disabled={deleteCodeMutation.isPending}
                    className="opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0"
                    data-testid={`button-delete-code-${gen.id}`}
                  >
                    <Trash2 className="w-3.5 h-3.5 text-muted-foreground" />
                  </Button>
                </div>
                {gen.code && (
                  <pre className="mt-3 p-3 rounded-lg bg-muted text-xs font-mono text-foreground/80 overflow-x-auto max-h-24 overflow-y-auto" data-testid={`text-code-snippet-${gen.id}`}>
                    <code>{gen.code.slice(0, 300)}{gen.code.length > 300 ? "..." : ""}</code>
                  </pre>
                )}
              </motion.div>
            ))}

            {activeTab === "creative" && creativeGens?.map((gen, i) => (
              <motion.div
                key={gen.id}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
                className="rounded-lg bg-card border border-border p-4 group"
                data-testid={`card-creative-${gen.id}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <button
                    onClick={() => navigate(`/creative?id=${gen.id}`)}
                    className="min-w-0 flex-1 text-left cursor-pointer"
                    data-testid={`link-creative-${gen.id}`}
                  >
                    <p className="text-sm font-medium text-foreground truncate" data-testid={`text-creative-prompt-${gen.id}`}>
                      {gen.prompt}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-primary/10 text-primary">
                        {gen.format}
                      </span>
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-muted text-muted-foreground">
                        {gen.tone}
                      </span>
                      <span className="text-xs text-muted-foreground">{formatDate(gen.createdAt)}</span>
                    </div>
                  </button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => deleteCreativeMutation.mutate(gen.id)}
                    disabled={deleteCreativeMutation.isPending}
                    className="opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0"
                    data-testid={`button-delete-creative-${gen.id}`}
                  >
                    <Trash2 className="w-3.5 h-3.5 text-muted-foreground" />
                  </Button>
                </div>
                {gen.content && (
                  <p className="mt-3 p-3 rounded-lg bg-muted text-xs text-foreground/80 max-h-24 overflow-y-auto whitespace-pre-wrap" data-testid={`text-creative-snippet-${gen.id}`}>
                    {gen.content.slice(0, 300)}{gen.content.length > 300 ? "..." : ""}
                  </p>
                )}
              </motion.div>
            ))}

            {activeTab === "ideas" && ideaGens?.map((gen, i) => (
              <motion.div
                key={gen.id}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
                className="rounded-lg bg-card border border-border p-4 group"
                data-testid={`card-idea-${gen.id}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <button
                    onClick={() => navigate(`/ideas?id=${gen.id}`)}
                    className="min-w-0 flex-1 text-left cursor-pointer"
                    data-testid={`link-idea-${gen.id}`}
                  >
                    <p className="text-sm font-medium text-foreground truncate" data-testid={`text-idea-prompt-${gen.id}`}>
                      {gen.prompt}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-amber-500/10 text-amber-600">
                        {gen.category}
                      </span>
                      <span className="text-xs text-muted-foreground">{formatDate(gen.createdAt)}</span>
                    </div>
                  </button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => deleteIdeaMutation.mutate(gen.id)}
                    disabled={deleteIdeaMutation.isPending}
                    className="opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0"
                    data-testid={`button-delete-idea-${gen.id}`}
                  >
                    <Trash2 className="w-3.5 h-3.5 text-muted-foreground" />
                  </Button>
                </div>
                {gen.content && (
                  <p className="mt-3 p-3 rounded-lg bg-muted text-xs text-foreground/80 max-h-24 overflow-y-auto whitespace-pre-wrap" data-testid={`text-idea-snippet-${gen.id}`}>
                    {gen.content.slice(0, 300)}{gen.content.length > 300 ? "..." : ""}
                  </p>
                )}
              </motion.div>
            ))}

            {activeTab === "chats" && chatConvs?.map((conv, i) => (
              <motion.div
                key={conv.id}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.03 }}
                className="rounded-lg bg-card border border-border p-4 flex items-center justify-between gap-3 group"
                data-testid={`card-chat-${conv.id}`}
              >
                <button
                  onClick={() => navigate(`/xchat?id=${conv.id}`)}
                  className="flex-1 text-left min-w-0 cursor-pointer"
                  data-testid={`link-chat-${conv.id}`}
                >
                  <div className="flex items-center gap-2">
                    <MessageSquare className="w-3.5 h-3.5 text-cyan-500 flex-shrink-0" />
                    <span className="text-sm font-medium text-foreground truncate">
                      {conv.title}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-1 ml-5.5">
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-cyan-500/10 text-cyan-600">
                      {(conv.messages as any[])?.length || 0} messages
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {formatDate(conv.createdAt)}
                    </span>
                  </div>
                </button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => deleteChatMutation.mutate(conv.id)}
                  disabled={deleteChatMutation.isPending}
                  className="opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0"
                  data-testid={`button-delete-chat-${conv.id}`}
                >
                  <Trash2 className="w-3.5 h-3.5 text-muted-foreground" />
                </Button>
              </motion.div>
            ))}
          </div>
        ) : (
          <div className="text-center py-16">
            <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center mx-auto mb-4">
              {activeTab === "searches" && <Search className="w-5 h-5 text-muted-foreground" />}
              {activeTab === "images" && <ImageIcon className="w-5 h-5 text-muted-foreground" />}
              {activeTab === "code" && <Code2 className="w-5 h-5 text-muted-foreground" />}
              {activeTab === "creative" && <Wand2 className="w-5 h-5 text-muted-foreground" />}
              {activeTab === "ideas" && <Lightbulb className="w-5 h-5 text-muted-foreground" />}
              {activeTab === "chats" && <MessageSquare className="w-5 h-5 text-muted-foreground" />}
            </div>
            <p className="text-muted-foreground text-sm mb-4" data-testid="text-empty-state">
              {activeTab === "searches" && "No search history yet"}
              {activeTab === "images" && "No image generations yet"}
              {activeTab === "code" && "No code generations yet"}
              {activeTab === "creative" && "No creative generations yet"}
              {activeTab === "ideas" && "No idea generations yet"}
              {activeTab === "chats" && "No chat conversations yet"}
            </p>
            <Button
              size="sm"
              onClick={() => navigate(
                activeTab === "searches" ? "/" :
                activeTab === "images" ? "/image" :
                activeTab === "code" ? "/code" :
                activeTab === "creative" ? "/creative" :
                activeTab === "ideas" ? "/ideas" : "/xchat"
              )}
              data-testid="button-start-creating"
            >
              {activeTab === "searches" && "Start searching"}
              {activeTab === "images" && "Generate an image"}
              {activeTab === "code" && "Generate code"}
              {activeTab === "creative" && "Create something"}
              {activeTab === "ideas" && "Brainstorm ideas"}
              {activeTab === "chats" && "Start chatting"}
            </Button>
          </div>
        )}
      </main>
    </div>
  );
}
