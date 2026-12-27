import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { UIMessage } from "ai";

export type Thread = {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  pinned?: boolean;
  messages: UIMessage[];
  model?: string;
};

type ChatState = {
  threads: Thread[];
  createThread: () => Thread;
  deleteThread: (id: string) => void;
  renameThread: (id: string, title: string) => void;
  togglePin: (id: string) => void;
  setMessages: (id: string, messages: UIMessage[]) => void;
  setModel: (id: string, model: string) => void;
  ensureThread: (id: string) => Thread;
  clearAll: () => void;
};

function newId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `t_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function makeThread(): Thread {
  const now = Date.now();
  return {
    id: newId(),
    title: "New chat",
    createdAt: now,
    updatedAt: now,
    messages: [],
    model: "google/gemini-3-flash-preview",
  };
}

export const useChatStore = create<ChatState>()(
  persist(
    (set, get) => ({
      threads: [],
      createThread: () => {
        const thread = makeThread();
        set((s) => ({ threads: [thread, ...s.threads] }));
        return thread;
      },
      deleteThread: (id) =>
        set((s) => ({ threads: s.threads.filter((t) => t.id !== id) })),
      renameThread: (id, title) =>
        set((s) => ({
          threads: s.threads.map((t) =>
            t.id === id ? { ...t, title: title || "Untitled", updatedAt: Date.now() } : t,
          ),
        })),
      togglePin: (id) =>
        set((s) => ({
          threads: s.threads.map((t) =>
            t.id === id ? { ...t, pinned: !t.pinned } : t,
          ),
        })),
      setMessages: (id, messages) =>
        set((s) => ({
          threads: s.threads.map((t) => {
            if (t.id !== id) return t;
            let title = t.title;
            if ((title === "New chat" || !title) && messages.length > 0) {
              const first = messages.find((m) => m.role === "user");
              if (first) {
                const text = first.parts
                  .map((p) => (p.type === "text" ? p.text : ""))
                  .join(" ")
                  .trim();
                if (text) title = text.slice(0, 60);
              }
            }
            return { ...t, messages, title, updatedAt: Date.now() };
          }),
        })),
      setModel: (id, model) =>
        set((s) => ({
          threads: s.threads.map((t) => (t.id === id ? { ...t, model } : t)),
        })),
      ensureThread: (id) => {
        const existing = get().threads.find((t) => t.id === id);
        if (existing) return existing;
        const thread: Thread = { ...makeThread(), id };
        set((s) => ({ threads: [thread, ...s.threads] }));
        return thread;
      },
      clearAll: () => set({ threads: [] }),
    }),
    {
      name: "sanacore-chat-store-v1",
    },
  ),
);

export const AVAILABLE_MODELS: { id: string; label: string; tag: string }[] = [
  { id: "google/gemini-3-flash-preview", label: "Gemini 3 Flash", tag: "Default · Fast" },
  { id: "google/gemini-2.5-pro", label: "Gemini 2.5 Pro", tag: "Reasoning" },
  { id: "google/gemini-2.5-flash", label: "Gemini 2.5 Flash", tag: "Balanced" },
  { id: "google/gemini-2.5-flash-lite", label: "Gemini 2.5 Flash Lite", tag: "Cheap" },
  { id: "openai/gpt-5", label: "GPT-5", tag: "Powerful" },
  { id: "openai/gpt-5-mini", label: "GPT-5 Mini", tag: "Balanced" },
  { id: "openai/gpt-5-nano", label: "GPT-5 Nano", tag: "Fast" },
];