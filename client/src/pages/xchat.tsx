import { useState, useCallback, useRef, useEffect } from "react";
import { useLocation } from "wouter";
import { MessageSquare, Send, Loader2, Plus, User, Bot, Copy, Check, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { ChatConversation } from "@shared/schema";

interface Message {
  role: "user" | "assistant";
  content: string;
}

export default function XChat() {
  const [location, navigate] = useLocation();
  const { toast } = useToast();
  const urlConversationId = new URLSearchParams(window.location.search).get("id");
  const [conversationId, setConversationId] = useState<number | null>(urlConversationId ? parseInt(urlConversationId) : null);
  const [messages, setMessages] = useState<Message[]>([]);

  useEffect(() => {
    const sync = () => {
      const id = new URLSearchParams(window.location.search).get("id");
      const parsed = id ? parseInt(id) : null;
      setConversationId((prev) => (prev !== parsed ? parsed : prev));
      if (!parsed) setMessages([]);
    };
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, [location]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [loading, setLoading] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const { data: conversations } = useQuery<ChatConversation[]>({
    queryKey: ["/api/chat-conversations"],
  });

  useEffect(() => {
    if (conversationId) {
      fetch(`/api/chat-conversations/${conversationId}`)
        .then(r => {
          if (!r.ok) throw new Error("Not found");
          return r.json();
        })
        .then(data => {
          if (data.messages) {
            setMessages(data.messages);
          }
        })
        .catch(() => {
          setConversationId(null);
          toast({ title: "Conversation not found", variant: "destructive" });
          navigate("/xchat");
        });
    }
  }, [conversationId, toast, navigate]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streaming]);

  useEffect(() => {
    if (!streaming) {
      inputRef.current?.focus();
    }
  }, [streaming]);

  const handleSend = useCallback(async (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || streaming || loading) return;

    const userMessage: Message = { role: "user", content: trimmed };
    setMessages(prev => [...prev, userMessage]);
    setInput("");
    setLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          conversationId: conversationId || undefined,
        }),
      });

      if (!response.ok) throw new Error("Chat failed");

      const reader = response.body?.getReader();
      if (!reader) throw new Error("No response stream");

      const decoder = new TextDecoder();
      let buffer = "";

      setLoading(false);
      setStreaming(true);
      setMessages(prev => [...prev, { role: "assistant", content: "" }]);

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
            if (event.type === "content") {
              setMessages(prev => {
                const updated = [...prev];
                const last = updated[updated.length - 1];
                if (last && last.role === "assistant") {
                  updated[updated.length - 1] = { ...last, content: last.content + event.data };
                }
                return updated;
              });
            } else if (event.type === "done") {
              if (event.conversationId) {
                setConversationId(event.conversationId);
              }
              setStreaming(false);
              queryClient.invalidateQueries({ queryKey: ["/api/chat-conversations"] });
            } else if (event.type === "error") {
              setStreaming(false);
              toast({ title: "Error", description: event.data, variant: "destructive" });
            }
          } catch {}
        }
      }

      setStreaming(false);
    } catch (err) {
      setLoading(false);
      setStreaming(false);
      setMessages(prev => prev.filter((_, i) => i < prev.length - 1 || prev[prev.length - 1].content));
      toast({ title: "Error", description: "Something went wrong. Please try again.", variant: "destructive" });
    }
  }, [input, streaming, loading, conversationId, toast]);

  const handleNewChat = () => {
    setConversationId(null);
    setMessages([]);
    setInput("");
    navigate("/xchat");
  };

  const handleLoadConversation = (id: number) => {
    setConversationId(id);
    navigate(`/xchat?id=${id}`);
  };

  const handleCopy = (content: string, idx: number) => {
    navigator.clipboard.writeText(content);
    setCopiedIdx(idx);
    toast({ title: "Copied to clipboard" });
    setTimeout(() => setCopiedIdx(null), 2000);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const recentConversations = conversations?.slice(0, 5) || [];

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <div className="flex-1 flex flex-col max-w-3xl mx-auto w-full">
        <div className="px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/10 flex items-center justify-center">
              <MessageSquare className="w-5 h-5 text-cyan-500" />
            </div>
            <div>
              <h1 className="text-xl font-bold" data-testid="text-xchat-title">XChat</h1>
              <p className="text-xs text-muted-foreground">AI conversation assistant</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate("/history?tab=chats")}
              data-testid="button-history-chat"
            >
              <Clock className="w-3.5 h-3.5 mr-1.5" />
              History
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleNewChat}
              data-testid="button-new-chat"
            >
              <Plus className="w-4 h-4 mr-1.5" />
              New Chat
            </Button>
          </div>
        </div>

        {messages.length === 0 && !loading ? (
          <div className="flex-1 flex flex-col items-center justify-center px-4 pb-32">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center mb-8"
            >
              <div className="w-16 h-16 rounded-2xl bg-cyan-500/10 flex items-center justify-center mx-auto mb-4">
                <MessageSquare className="w-8 h-8 text-cyan-500" />
              </div>
              <h2 className="text-lg font-semibold mb-2" data-testid="text-xchat-welcome">Start a conversation</h2>
              <p className="text-sm text-muted-foreground max-w-md">
                Ask me anything — from quick questions to deep discussions. I'll remember the full context of our conversation.
              </p>
            </motion.div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-lg mb-6">
              {[
                "Explain quantum computing in simple terms",
                "Help me plan a weekend trip to Tokyo",
                "What are the best practices for React performance?",
                "Write a short poem about the ocean",
              ].map((suggestion) => (
                <button
                  key={suggestion}
                  onClick={() => { setInput(suggestion); inputRef.current?.focus(); }}
                  className="text-left px-4 py-3 rounded-xl bg-card border border-border text-sm text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors cursor-pointer"
                  data-testid={`button-suggestion-${suggestion.slice(0, 15).replace(/\s+/g, '-').toLowerCase()}`}
                >
                  {suggestion}
                </button>
              ))}
            </div>

            {recentConversations.length > 0 && (
              <div className="w-full max-w-lg">
                <p className="text-xs font-medium text-muted-foreground mb-2 uppercase tracking-wider">Recent conversations</p>
                <div className="space-y-1">
                  {recentConversations.map((conv) => (
                    <button
                      key={conv.id}
                      onClick={() => handleLoadConversation(conv.id)}
                      className="w-full text-left px-3 py-2 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors truncate cursor-pointer"
                      data-testid={`button-conversation-${conv.id}`}
                    >
                      <MessageSquare className="w-3.5 h-3.5 inline mr-2 opacity-50" />
                      {conv.title}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
            <AnimatePresence initial={false}>
              {messages.map((msg, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.2 }}
                  className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                  data-testid={`message-${msg.role}-${idx}`}
                >
                  {msg.role === "assistant" && (
                    <div className="w-8 h-8 rounded-lg bg-cyan-500/10 flex items-center justify-center shrink-0 mt-0.5">
                      <Bot className="w-4 h-4 text-cyan-500" />
                    </div>
                  )}
                  <div
                    className={`max-w-[80%] group relative ${
                      msg.role === "user"
                        ? "bg-primary text-primary-foreground rounded-2xl rounded-br-md px-4 py-2.5"
                        : "bg-card border border-border rounded-2xl rounded-bl-md px-4 py-3"
                    }`}
                  >
                    <div className={`text-sm leading-relaxed whitespace-pre-wrap ${msg.role === "assistant" ? "text-foreground/90" : ""}`}>
                      {msg.content}
                      {streaming && idx === messages.length - 1 && msg.role === "assistant" && (
                        <span className="inline-block w-1.5 h-4 bg-cyan-500 ml-0.5 animate-pulse rounded-full" />
                      )}
                    </div>
                    {msg.role === "assistant" && msg.content && !streaming && (
                      <button
                        onClick={() => handleCopy(msg.content, idx)}
                        className="absolute -bottom-6 left-0 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                        data-testid={`button-copy-message-${idx}`}
                      >
                        {copiedIdx === idx ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                        {copiedIdx === idx ? "Copied" : "Copy"}
                      </button>
                    )}
                  </div>
                  {msg.role === "user" && (
                    <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0 mt-0.5">
                      <User className="w-4 h-4 text-primary" />
                    </div>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>

            {loading && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex gap-3"
              >
                <div className="w-8 h-8 rounded-lg bg-cyan-500/10 flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4 text-cyan-500" />
                </div>
                <div className="bg-card border border-border rounded-2xl rounded-bl-md px-4 py-3">
                  <div className="flex gap-1.5">
                    <div className="w-2 h-2 rounded-full bg-muted-foreground/40 animate-bounce" style={{ animationDelay: "0ms" }} />
                    <div className="w-2 h-2 rounded-full bg-muted-foreground/40 animate-bounce" style={{ animationDelay: "150ms" }} />
                    <div className="w-2 h-2 rounded-full bg-muted-foreground/40 animate-bounce" style={{ animationDelay: "300ms" }} />
                  </div>
                </div>
              </motion.div>
            )}

            <div ref={messagesEndRef} />
          </div>
        )}

        <div className="sticky bottom-0 bg-background border-t border-border px-4 py-3">
          <form onSubmit={handleSend} className="max-w-3xl mx-auto relative">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type a message..."
              rows={1}
              disabled={streaming || loading}
              className="w-full rounded-xl bg-card border border-border px-4 py-3 pr-12 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-cyan-500/30 focus:border-cyan-500/50 resize-none disabled:opacity-50"
              data-testid="input-chat-message"
            />
            <Button
              type="submit"
              size="icon"
              disabled={!input.trim() || streaming || loading}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg bg-cyan-500 hover:bg-cyan-600 text-white h-8 w-8"
              data-testid="button-send-message"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}