import { useEffect, useMemo, useRef, useState } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import {
  ArrowUp,
  Copy,
  RotateCcw,
  Square,
  Sparkles,
  Check,
  Paperclip,
  X,
  FileText,
} from "lucide-react";
import logo from "@/assets/sanacore-logo.svg";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Markdown } from "@/components/markdown";
import { AVAILABLE_MODELS, useChatStore, type Thread } from "@/lib/chat-store";
import { cn } from "@/lib/utils";

const SUGGESTIONS = [
  { title: "Explain a complex topic", prompt: "Explain quantum entanglement like I'm a curious teenager." },
  { title: "Write production code", prompt: "Write a TypeScript function to debounce another function with full types and JSDoc." },
  { title: "Brainstorm ideas", prompt: "Give me 10 unconventional weekend project ideas for a senior engineer." },
  { title: "Plan and reason", prompt: "Outline a 7-day learning plan for mastering systems design." },
];

function messageText(m: UIMessage) {
  return m.parts.map((p) => (p.type === "text" ? p.text : "")).join("");
}

type Attachment = {
  id: string;
  name: string;
  mediaType: string;
  url: string; // data URL
};

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

const MAX_FILE_BYTES = 8 * 1024 * 1024; // 8 MB
const ACCEPT = "image/*,application/pdf,.txt,.md,.json,.csv";

export function ChatWindow({ thread }: { thread: Thread }) {
  const setMessages = useChatStore((s) => s.setMessages);
  const setModel = useChatStore((s) => s.setModel);

  const model = AVAILABLE_MODELS.some((m) => m.id === thread.model)
    ? (thread.model as string)
    : "gemini-3.1-flash-lite";

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        prepareSendMessagesRequest: ({ messages, body }) => ({
          body: { messages, model, ...(body ?? {}) },
        }),
      }),
    [model],
  );

  const {
    messages,
    sendMessage,
    status,
    stop,
    regenerate,
    error,
  } = useChat({
    id: thread.id,
    messages: thread.messages,
    transport,
  });

  const [input, setInput] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [attachError, setAttachError] = useState<string | null>(null);

  // Persist messages when they change
  useEffect(() => {
    setMessages(thread.id, messages);
  }, [messages, thread.id, setMessages]);

  // Auto-scroll
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages, status]);

  // Focus textarea on thread change and after sending
  useEffect(() => {
    textareaRef.current?.focus();
  }, [thread.id, status]);

  const isBusy = status === "submitted" || status === "streaming";

  const handleSend = async () => {
    const text = input.trim();
    if ((!text && attachments.length === 0) || isBusy) return;
    setInput("");
    const files = attachments.map((a) => ({
      type: "file" as const,
      mediaType: a.mediaType,
      url: a.url,
      filename: a.name,
    }));
    setAttachments([]);
    await sendMessage({
      role: "user",
      parts: [
        ...files,
        ...(text ? [{ type: "text" as const, text }] : []),
      ],
    });
  };

  const handleFiles = async (list: FileList | null) => {
    if (!list || list.length === 0) return;
    setAttachError(null);
    const next: Attachment[] = [];
    for (const file of Array.from(list)) {
      if (file.size > MAX_FILE_BYTES) {
        setAttachError(`"${file.name}" is larger than 8 MB.`);
        continue;
      }
      try {
        const url = await fileToDataUrl(file);
        next.push({
          id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2, 8)}`,
          name: file.name,
          mediaType: file.type || "application/octet-stream",
          url,
        });
      } catch {
        setAttachError(`Could not read "${file.name}".`);
      }
    }
    if (next.length) setAttachments((prev) => [...prev, ...next]);
  };

  const handleKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  };

  const empty = messages.length === 0;

  return (
    <div className="flex h-screen flex-1 flex-col bg-[var(--gradient-surface)]">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-border/60 bg-background/60 px-6 py-3 backdrop-blur">
        <div className="flex items-center gap-2">
          <div className="text-sm font-medium truncate max-w-md">{thread.title}</div>
        </div>
        <div className="flex items-center gap-2">
          <Select
            value={model}
            onValueChange={(v) => setModel(thread.id, v)}
          >
            <SelectTrigger className="h-8 w-[200px] rounded-lg text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {AVAILABLE_MODELS.map((m) => (
                <SelectItem key={m.id} value={m.id} className="text-sm">
                  <div className="flex flex-col">
                    <span className="font-medium">{m.label}</span>
                    <span className="text-[10px] text-muted-foreground">{m.tag}</span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </header>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-3xl px-4 py-8">
          {empty ? (
            <EmptyState onPick={(p) => setInput(p)} />
          ) : (
            <div className="space-y-6">
              {messages.map((m, idx) => (
                <MessageBubble
                  key={m.id}
                  message={m}
                  isLast={idx === messages.length - 1}
                  isBusy={isBusy}
                  onRegenerate={() => regenerate()}
                />
              ))}
              {status === "submitted" && <ThinkingBubble />}
              {error && (
                <div className="rounded-xl border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
                  {error.message || "Something went wrong. Try again."}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Composer */}
      <div className="border-t border-border/60 bg-background/70 px-4 py-4 backdrop-blur">
        <div className="mx-auto w-full max-w-3xl">
          {attachError && (
            <div className="mb-2 rounded-lg border border-destructive/40 bg-destructive/5 px-3 py-1.5 text-xs text-destructive">
              {attachError}
            </div>
          )}
          {attachments.length > 0 && (
            <div className="mb-2 flex flex-wrap gap-2">
              {attachments.map((a) => (
                <AttachmentChip
                  key={a.id}
                  attachment={a}
                  onRemove={() =>
                    setAttachments((prev) => prev.filter((x) => x.id !== a.id))
                  }
                />
              ))}
            </div>
          )}
          <div className="relative rounded-2xl border border-border bg-card shadow-[var(--shadow-soft)] transition-shadow focus-within:shadow-[var(--shadow-glow)]">
            <Textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKey}
              placeholder="Message SanaCore…"
              rows={1}
              className="min-h-[56px] resize-none border-0 bg-transparent pl-12 pr-14 py-4 text-sm shadow-none focus-visible:ring-0"
              disabled={isBusy}
            />
            <input
              ref={fileInputRef}
              type="file"
              accept={ACCEPT}
              multiple
              className="hidden"
              onChange={(e) => {
                void handleFiles(e.target.files);
                e.target.value = "";
              }}
            />
            <div className="absolute bottom-2 left-2">
              <Button
                size="icon"
                variant="ghost"
                className="h-9 w-9 rounded-full text-muted-foreground hover:text-foreground"
                onClick={() => fileInputRef.current?.click()}
                disabled={isBusy}
                aria-label="Attach image or file"
                title="Attach image or file"
              >
                <Paperclip className="h-4 w-4" />
              </Button>
            </div>
            <div className="absolute bottom-2 right-2">
              {isBusy ? (
                <Button
                  size="icon"
                  variant="secondary"
                  className="h-9 w-9 rounded-full"
                  onClick={() => stop()}
                  aria-label="Stop generating"
                >
                  <Square className="h-3.5 w-3.5 fill-current" />
                </Button>
              ) : (
                <Button
                  size="icon"
                  className="h-9 w-9 rounded-full"
                  style={{ backgroundImage: "var(--gradient-brand)" }}
                  onClick={() => void handleSend()}
                  disabled={!input.trim() && attachments.length === 0}
                  aria-label="Send message"
                >
                  <ArrowUp className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
          <p className="mt-2 text-center text-[11px] text-muted-foreground">
            Attach images, PDFs, or text. SanaCore can make mistakes — verify important info.
          </p>
        </div>
      </div>
    </div>
  );
}

function AttachmentChip({
  attachment,
  onRemove,
}: {
  attachment: Attachment;
  onRemove: () => void;
}) {
  const isImage = attachment.mediaType.startsWith("image/");
  return (
    <div className="group relative flex items-center gap-2 rounded-xl border border-border bg-card py-1.5 pl-1.5 pr-7 shadow-[var(--shadow-soft)]">
      {isImage ? (
        <img
          src={attachment.url}
          alt={attachment.name}
          className="h-10 w-10 rounded-lg object-cover"
        />
      ) : (
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
          <FileText className="h-5 w-5 text-muted-foreground" />
        </div>
      )}
      <div className="min-w-0 max-w-[180px]">
        <div className="truncate text-xs font-medium">{attachment.name}</div>
        <div className="truncate text-[10px] text-muted-foreground">
          {attachment.mediaType || "file"}
        </div>
      </div>
      <button
        type="button"
        onClick={onRemove}
        className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-background/80 text-muted-foreground hover:text-foreground"
        aria-label={`Remove ${attachment.name}`}
      >
        <X className="h-3 w-3" />
      </button>
    </div>
  );
}

function EmptyState({ onPick }: { onPick: (prompt: string) => void }) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <div
        className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl shadow-[var(--shadow-glow)]"
        style={{ backgroundImage: "var(--gradient-brand)" }}
      >
        <Sparkles className="h-7 w-7 text-white" />
      </div>
      <h1 className="text-3xl font-semibold tracking-tight">
        How can I help you today?
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Ask anything — coding, writing, reasoning, research.
      </p>
      <div className="mt-8 grid w-full max-w-2xl grid-cols-1 gap-2 sm:grid-cols-2">
        {SUGGESTIONS.map((s) => (
          <button
            key={s.title}
            onClick={() => onPick(s.prompt)}
            className="group rounded-xl border border-border bg-card p-4 text-left transition-all hover:border-[var(--primary)] hover:shadow-[var(--shadow-soft)]"
          >
            <div className="text-sm font-medium">{s.title}</div>
            <div className="mt-1 line-clamp-2 text-xs text-muted-foreground">
              {s.prompt}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

function MessageBubble({
  message,
  isLast,
  isBusy,
  onRegenerate,
}: {
  message: UIMessage;
  isLast: boolean;
  isBusy: boolean;
  onRegenerate: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const text = messageText(message);
  const isUser = message.role === "user";

  const handleCopy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  if (isUser) {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-primary px-4 py-2.5 text-sm text-primary-foreground shadow-[var(--shadow-soft)]">
          <MessageAttachments message={message} />
          <div className="whitespace-pre-wrap break-words">{text}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="group flex gap-3">
      <div
        className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg shadow-[var(--shadow-glow)]"
        style={{ backgroundImage: "var(--gradient-brand)" }}
      >
        <Sparkles className="h-4 w-4 text-white" />
      </div>
      <div className="min-w-0 flex-1">
        <MessageAttachments message={message} />
        <Markdown content={text} />
        <div
          className={cn(
            "mt-2 flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100",
            isLast && !isBusy && "opacity-100",
          )}
        >
          <button
            onClick={handleCopy}
            className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
            aria-label="Copy"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3" /> Copied
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" /> Copy
              </>
            )}
          </button>
          {isLast && !isBusy && (
            <button
              onClick={onRegenerate}
              className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground"
              aria-label="Regenerate"
            >
              <RotateCcw className="h-3 w-3" /> Regenerate
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function MessageAttachments({ message }: { message: UIMessage }) {
  const files = message.parts.filter(
    (p): p is Extract<UIMessage["parts"][number], { type: "file" }> =>
      p.type === "file",
  );
  if (files.length === 0) return null;
  return (
    <div className="mb-2 flex flex-wrap gap-2">
      {files.map((f, i) => {
        const isImage = (f.mediaType ?? "").startsWith("image/");
        if (isImage) {
          return (
            <a
              key={i}
              href={f.url}
              target="_blank"
              rel="noreferrer"
              className="block overflow-hidden rounded-lg border border-border"
            >
              <img
                src={f.url}
                alt={f.filename ?? "image"}
                className="max-h-64 max-w-xs object-cover"
              />
            </a>
          );
        }
        return (
          <a
            key={i}
            href={f.url}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-2 rounded-lg border border-border bg-card/80 px-2 py-1.5 text-xs text-foreground hover:bg-card"
          >
            <FileText className="h-4 w-4" />
            <span className="max-w-[200px] truncate">
              {f.filename ?? f.mediaType ?? "file"}
            </span>
          </a>
        );
      })}
    </div>
  );
}

function ThinkingBubble() {
  return (
    <div className="flex gap-3">
      <div
        className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg shadow-[var(--shadow-glow)]"
        style={{ backgroundImage: "var(--gradient-brand)" }}
      >
        <Sparkles className="h-4 w-4 text-white" />
      </div>
      <div className="flex items-center gap-1.5 pt-2">
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.3s]" />
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.15s]" />
        <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground" />
        <span className="ml-2 text-xs text-muted-foreground">Thinking…</span>
      </div>
    </div>
  );
}