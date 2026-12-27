import { useEffect } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { AppSidebar } from "@/components/AppSidebar";
import { ChatWindow } from "@/components/ChatWindow";
import { useChatStore } from "@/lib/chat-store";

export const Route = createFileRoute("/$threadId")({
  head: ({ params }) => ({
    meta: [
      { title: `Chat — SanaCore AI` },
      { name: "description", content: "Conversation in SanaCore AI." },
      { name: "robots", content: "noindex" },
    ],
    // include params to satisfy unused var on some configs
    ...(params ? {} : {}),
  }),
  component: ThreadPage,
});

function ThreadPage() {
  const { threadId } = Route.useParams();
  const navigate = useNavigate();
  const thread = useChatStore((s) => s.threads.find((t) => t.id === threadId));
  const ensureThread = useChatStore((s) => s.ensureThread);

  // Hydrate localStorage-backed thread on first render (handles refresh on a thread URL)
  useEffect(() => {
    if (!thread) {
      ensureThread(threadId);
    }
  }, [thread, threadId, ensureThread]);

  const resolved = useChatStore((s) => s.threads.find((t) => t.id === threadId));

  if (!resolved) {
    return (
      <div className="flex min-h-screen">
        <AppSidebar />
        <div className="flex flex-1 items-center justify-center text-sm text-muted-foreground">
          Loading conversation…
        </div>
      </div>
    );
  }

  // Suppress unused warnings
  void navigate;

  return (
    <div className="flex min-h-screen">
      <AppSidebar />
      {/* Key by threadId so messages can't bleed between threads */}
      <ChatWindow key={resolved.id} thread={resolved} />
    </div>
  );
}