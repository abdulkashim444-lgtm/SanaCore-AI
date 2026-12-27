import { useEffect } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useChatStore } from "@/lib/chat-store";
import { AppSidebar } from "@/components/AppSidebar";
import { Sparkles } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "SanaCore AI — Your intelligent assistant" },
      {
        name: "description",
        content:
          "SanaCore AI is a premium AI assistant for coding, writing, reasoning, and research, powered by the best frontier models.",
      },
      { property: "og:title", content: "SanaCore AI" },
      {
        property: "og:description",
        content:
          "Premium AI assistant for coding, writing, reasoning, and research.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  const navigate = useNavigate();
  const threads = useChatStore((s) => s.threads);
  const createThread = useChatStore((s) => s.createThread);

  useEffect(() => {
    const first = threads[0];
    if (first) {
      navigate({ to: "/$threadId", params: { threadId: first.id }, replace: true });
    } else {
      const t = createThread();
      navigate({ to: "/$threadId", params: { threadId: t.id }, replace: true });
    }
    // run once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex min-h-screen">
      <AppSidebar />
      <div className="flex flex-1 items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <Sparkles className="h-6 w-6 animate-pulse text-[var(--primary)]" />
          <span className="text-sm">Opening SanaCore…</span>
        </div>
      </div>
    </div>
  );
}
