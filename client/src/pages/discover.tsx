import { useState, useEffect, useRef, useCallback } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, Loader2, ArrowRight, Send, MessageCircle, Zap, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { MoodSelector } from "@/components/mood-selector";
import { EventCard } from "@/components/event-card";
import { apiRequest } from "@/lib/queryClient";
import type { Event } from "@shared/models/threshold";

interface AiSuggestion {
  message: string;
  events: Event[];
}

interface ChatMessage {
  id: number;
  role: "user" | "assistant";
  content: string;
  suggestedEvents?: Event[];
}

type TabMode = "mood" | "chat";

export default function Discover() {
  const [, navigate] = useLocation();
  const [activeTab, setActiveTab] = useState<TabMode>("mood");
  const [selectedMood, setSelectedMood] = useState<string | undefined>();
  const [suggestion, setSuggestion] = useState<AiSuggestion | null>(null);

  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [conversationId, setConversationId] = useState<number | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => { document.title = "おすすめ - THRESHOLD"; }, []);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [chatMessages, scrollToBottom]);

  const suggestMutation = useMutation({
    mutationFn: async (mood: string) => {
      const res = await apiRequest("POST", "/api/ai/suggest", { mood });
      return res.json() as Promise<AiSuggestion>;
    },
    onSuccess: (data) => {
      setSuggestion(data);
    },
  });

  const handleMoodSelect = (mood: string) => {
    setSelectedMood(mood);
    setSuggestion(null);
  };

  const handleDiscover = () => {
    if (selectedMood) {
      suggestMutation.mutate(selectedMood);
    }
  };

  const startConversation = async () => {
    const res = await apiRequest("POST", "/api/conversations", { title: "おすすめ相談" });
    const conv = await res.json();
    setConversationId(conv.id);
    return conv.id;
  };

  const handleSendMessage = async () => {
    if (!chatInput.trim() || isStreaming) return;

    const userMessage = chatInput.trim();
    setChatInput("");
    setIsStreaming(true);

    let currentConvId = conversationId;
    if (!currentConvId) {
      currentConvId = await startConversation();
    }

    const userMsg: ChatMessage = {
      id: Date.now(),
      role: "user",
      content: userMessage,
    };
    setChatMessages((prev) => [...prev, userMsg]);

    const assistantMsg: ChatMessage = {
      id: Date.now() + 1,
      role: "assistant",
      content: "",
    };
    setChatMessages((prev) => [...prev, assistantMsg]);

    try {
      const response = await fetch(`/api/conversations/${currentConvId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: userMessage }),
      });

      if (!response.ok || !response.body) {
        throw new Error("Request failed");
      }

      const reader = response.body.getReader();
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
          const jsonStr = line.slice(6).trim();
          if (!jsonStr) continue;
          try {
            const data = JSON.parse(jsonStr);
            if (data.error) {
              setChatMessages((prev) => {
                const updated = [...prev];
                const last = updated[updated.length - 1];
                if (last && last.role === "assistant") {
                  updated[updated.length - 1] = { ...last, content: data.error };
                }
                return updated;
              });
              break;
            }
            if (data.content) {
              setChatMessages((prev) => {
                const updated = [...prev];
                const last = updated[updated.length - 1];
                if (last && last.role === "assistant") {
                  updated[updated.length - 1] = {
                    ...last,
                    content: last.content + data.content,
                  };
                }
                return updated;
              });
            }
            if (data.done && data.suggestedEvents) {
              setChatMessages((prev) => {
                const updated = [...prev];
                const last = updated[updated.length - 1];
                if (last && last.role === "assistant") {
                  updated[updated.length - 1] = {
                    ...last,
                    suggestedEvents: data.suggestedEvents,
                  };
                }
                return updated;
              });
            }
          } catch {}
        }
      }
    } catch (error) {
      setChatMessages((prev) => {
        const updated = [...prev];
        const last = updated[updated.length - 1];
        if (last && last.role === "assistant") {
          updated[updated.length - 1] = {
            ...last,
            content: "すみません、エラーが発生しました。もう一度お試しください。",
          };
        }
        return updated;
      });
    } finally {
      setIsStreaming(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleResetChat = () => {
    setChatMessages([]);
    setConversationId(null);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="text-center mb-8"
        >
          <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
            <Sparkles className="w-6 h-6 text-primary" />
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-wider text-foreground mb-2" data-testid="text-discover-title">
            おすすめ
          </h1>
          <p className="font-body text-muted-foreground" data-testid="text-discover-subtitle">
            気分から選ぶか、チャットで相談。あなたにぴったりのイベントを見つけます。
          </p>
        </motion.div>

        <div className="flex items-center justify-center gap-2 mb-8">
          <Button
            variant={activeTab === "mood" ? "default" : "outline"}
            size="sm"
            onClick={() => setActiveTab("mood")}
            data-testid="tab-mood"
            className="toggle-elevate"
          >
            <Zap className="w-4 h-4 mr-1.5" />
            気分で選ぶ
          </Button>
          <Button
            variant={activeTab === "chat" ? "default" : "outline"}
            size="sm"
            onClick={() => setActiveTab("chat")}
            data-testid="tab-chat"
            className="toggle-elevate"
          >
            <MessageCircle className="w-4 h-4 mr-1.5" />
            チャットで相談
          </Button>
        </div>

        <AnimatePresence mode="wait">
          {activeTab === "mood" ? (
            <motion.div
              key="mood"
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.3 }}
            >
              <MoodSelector selected={selectedMood} onSelect={handleMoodSelect} />

              {selectedMood && !suggestion && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                  className="mt-8 text-center"
                >
                  <Button
                    size="lg"
                    data-testid="button-discover"
                    onClick={handleDiscover}
                    disabled={suggestMutation.isPending}
                    className="min-w-[200px]"
                  >
                    {suggestMutation.isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        探しています...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4 mr-2" />
                        おすすめを見る
                      </>
                    )}
                  </Button>
                </motion.div>
              )}

              <AnimatePresence mode="wait">
                {suggestion && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.5 }}
                    className="mt-10 space-y-8"
                  >
                    <Card className="p-6">
                      <div className="flex items-start gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0 mt-0.5">
                          <Sparkles className="w-4 h-4 text-primary" />
                        </div>
                        <p className="font-body text-sm text-foreground leading-relaxed" data-testid="text-ai-message">
                          {suggestion.message}
                        </p>
                      </div>
                    </Card>

                    {suggestion.events.length > 0 ? (
                      <div className="space-y-4">
                        <h3 className="font-display text-lg font-semibold tracking-wide text-foreground">
                          おすすめのイベント
                        </h3>
                        <div className="grid gap-6">
                          {suggestion.events.map((event, index) => (
                            <EventCard
                              key={event.id}
                              event={event}
                              index={index}
                              onClick={() => navigate(`/events/${event.id}`)}
                            />
                          ))}
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-8">
                        <p className="font-body text-sm text-muted-foreground mb-4">
                          この気分に合うイベントは見つかりませんでした。
                        </p>
                        <Button variant="outline" onClick={() => navigate("/events")}>
                          すべてのイベントを見る
                          <ArrowRight className="w-4 h-4 ml-2" />
                        </Button>
                      </div>
                    )}

                    <div className="text-center">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSelectedMood(undefined);
                          setSuggestion(null);
                        }}
                        data-testid="button-retry"
                      >
                        もう一度選ぶ
                      </Button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          ) : (
            <motion.div
              key="chat"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
            >
              <Card className="overflow-hidden">
                <div className="min-h-[400px] max-h-[500px] overflow-y-auto p-4 space-y-4" data-testid="chat-messages">
                  {chatMessages.length === 0 && (
                    <div className="flex flex-col items-center justify-center h-[360px] text-center">
                      <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                        <MessageCircle className="w-7 h-7 text-primary" />
                      </div>
                      <p className="font-display text-lg font-semibold text-foreground mb-2" data-testid="text-chat-empty-title">
                        何でも聞いてください
                      </p>
                      <p className="font-body text-sm text-muted-foreground max-w-sm leading-relaxed" data-testid="text-chat-empty-desc">
                        最近気になった映画や音楽、今の気分など、
                        自由に話しかけてください。
                        あなたに合ったイベントを提案します。
                      </p>
                      <div className="flex flex-wrap justify-center gap-2 mt-6">
                        {[
                          "最近、静かな映画が観たい気分",
                          "仕事疲れで癒されたい",
                          "新しいジャンルに挑戦したい",
                        ].map((prompt) => (
                          <Button
                            key={prompt}
                            variant="outline"
                            size="sm"
                            className="font-body text-xs"
                            data-testid={`button-prompt-${prompt.slice(0, 6)}`}
                            onClick={() => {
                              setChatInput(prompt);
                              textareaRef.current?.focus();
                            }}
                          >
                            {prompt}
                          </Button>
                        ))}
                      </div>
                    </div>
                  )}

                  {chatMessages.map((msg) => (
                    <div key={msg.id}>
                      <div
                        className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                        data-testid={`chat-message-${msg.role}-${msg.id}`}
                      >
                        <div
                          className={`max-w-[85%] rounded-md px-4 py-3 ${
                            msg.role === "user"
                              ? "bg-primary text-primary-foreground"
                              : "bg-muted"
                          }`}
                        >
                          {msg.role === "assistant" && msg.content === "" && isStreaming ? (
                            <div className="flex items-center gap-2">
                              <Loader2 className="w-3 h-3 animate-spin" />
                              <span className="font-body text-sm text-muted-foreground">考えています...</span>
                            </div>
                          ) : (
                            <p className="font-body text-sm leading-relaxed whitespace-pre-wrap">
                              {msg.content}
                            </p>
                          )}
                        </div>
                      </div>

                      {msg.suggestedEvents && msg.suggestedEvents.length > 0 && (
                        <div className="mt-3 space-y-3 pl-2">
                          <p className="font-body text-xs text-muted-foreground">
                            提案されたイベント：
                          </p>
                          {msg.suggestedEvents.map((event, index) => (
                            <EventCard
                              key={event.id}
                              event={event}
                              index={index}
                              onClick={() => navigate(`/events/${event.id}`)}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
                </div>

                <div className="border-t p-3">
                  <div className="flex items-end gap-2">
                    <Textarea
                      ref={textareaRef}
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder="気になっていること、好みなどを自由にどうぞ..."
                      className="resize-none font-body text-sm min-h-[44px] max-h-[120px]"
                      rows={1}
                      disabled={isStreaming}
                      data-testid="input-chat"
                    />
                    <Button
                      size="icon"
                      onClick={handleSendMessage}
                      disabled={!chatInput.trim() || isStreaming}
                      data-testid="button-send-chat"
                    >
                      {isStreaming ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <Send className="w-4 h-4" />
                      )}
                    </Button>
                  </div>
                  {chatMessages.length > 0 && (
                    <div className="flex justify-end mt-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleResetChat}
                        className="font-body text-xs text-muted-foreground"
                        data-testid="button-reset-chat"
                      >
                        <Trash2 className="w-3 h-3 mr-1" />
                        会話をリセット
                      </Button>
                    </div>
                  )}
                </div>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
