import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "@tanstack/react-router";
import {
  Plus,
  Search,
  MessageSquare,
  Pin,
  PinOff,
  Trash2,
  Pencil,
  Sparkles,
} from "lucide-react";
import logo from "@/assets/sanacore-logo.svg";
import { useChatStore } from "@/lib/chat-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export function AppSidebar() {
  const navigate = useNavigate();
  const params = useParams({ strict: false }) as { threadId?: string };
  const activeId = params.threadId;
  const threads = useChatStore((s) => s.threads);
  const createThread = useChatStore((s) => s.createThread);
  const deleteThread = useChatStore((s) => s.deleteThread);
  const renameThread = useChatStore((s) => s.renameThread);
  const togglePin = useChatStore((s) => s.togglePin);

  const [query, setQuery] = useState("");
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? threads.filter((t) => t.title.toLowerCase().includes(q))
      : threads;
    const pinned = list.filter((t) => t.pinned);
    const rest = list.filter((t) => !t.pinned);
    return { pinned, rest };
  }, [threads, query]);

  const handleNew = () => {
    const t = createThread();
    navigate({ to: "/$threadId", params: { threadId: t.id } });
  };

  const handleDelete = (id: string) => {
    deleteThread(id);
    if (id === activeId) navigate({ to: "/" });
  };

  const startRename = (id: string, current: string) => {
    setRenamingId(id);
    setRenameValue(current);
  };

  const commitRename = (id: string) => {
    renameThread(id, renameValue.trim() || "Untitled");
    setRenamingId(null);
  };

  return (
    <aside className="flex h-screen w-72 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground">
      <div className="flex items-center gap-2 px-4 py-4">
        <img
          src={logo}
          alt="SanaCore AI"
          width={32}
          height={32}
          className="h-8 w-8 rounded-md"
        />
        <div className="flex flex-col leading-tight">
          <span className="text-sm font-semibold tracking-tight">SanaCore</span>
          <span className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
            AI Workspace
          </span>
        </div>
      </div>

      <div className="px-3">
        <Button
          onClick={handleNew}
          className="w-full justify-start gap-2 rounded-xl"
          style={{ backgroundImage: "var(--gradient-brand)" }}
        >
          <Plus className="h-4 w-4" />
          New chat
        </Button>
      </div>

      <div className="px-3 pt-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search chats"
            className="h-9 rounded-lg bg-sidebar-accent/40 pl-9 text-sm"
          />
        </div>
      </div>

      <nav className="mt-3 flex-1 space-y-4 overflow-y-auto px-2 pb-4">
        {filtered.pinned.length > 0 && (
          <ThreadGroup label="Pinned">
            {filtered.pinned.map((t) => (
              <ThreadRow
                key={t.id}
                id={t.id}
                title={t.title}
                active={t.id === activeId}
                pinned
                renaming={renamingId === t.id}
                renameValue={renameValue}
                onRenameChange={setRenameValue}
                onRenameCommit={() => commitRename(t.id)}
                onStartRename={() => startRename(t.id, t.title)}
                onTogglePin={() => togglePin(t.id)}
                onDelete={() => handleDelete(t.id)}
              />
            ))}
          </ThreadGroup>
        )}

        <ThreadGroup label="Recent">
          {filtered.rest.length === 0 && (
            <p className="px-3 py-2 text-xs text-muted-foreground">
              {query ? "No matches." : "Start a new chat to see it here."}
            </p>
          )}
          {filtered.rest.map((t) => (
            <ThreadRow
              key={t.id}
              id={t.id}
              title={t.title}
              active={t.id === activeId}
              renaming={renamingId === t.id}
              renameValue={renameValue}
              onRenameChange={setRenameValue}
              onRenameCommit={() => commitRename(t.id)}
              onStartRename={() => startRename(t.id, t.title)}
              onTogglePin={() => togglePin(t.id)}
              onDelete={() => handleDelete(t.id)}
            />
          ))}
        </ThreadGroup>
      </nav>

      <div className="border-t border-sidebar-border px-3 py-3">
        <div className="flex items-center gap-2 rounded-lg bg-sidebar-accent/40 px-3 py-2 text-xs text-muted-foreground">
          <Sparkles className="h-3.5 w-3.5 text-[var(--primary)]" />
          Powered by Lovable AI Gateway
        </div>
      </div>
    </aside>
  );
}

function ThreadGroup({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
        {label}
      </div>
      <div className="space-y-0.5">{children}</div>
    </div>
  );
}

function ThreadRow(props: {
  id: string;
  title: string;
  active: boolean;
  pinned?: boolean;
  renaming: boolean;
  renameValue: string;
  onRenameChange: (v: string) => void;
  onRenameCommit: () => void;
  onStartRename: () => void;
  onTogglePin: () => void;
  onDelete: () => void;
}) {
  const {
    id,
    title,
    active,
    pinned,
    renaming,
    renameValue,
    onRenameChange,
    onRenameCommit,
    onStartRename,
    onTogglePin,
    onDelete,
  } = props;

  return (
    <div
      className={cn(
        "group relative flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm transition-colors",
        active
          ? "bg-sidebar-accent text-sidebar-accent-foreground"
          : "hover:bg-sidebar-accent/60",
      )}
    >
      <Link
        to="/$threadId"
        params={{ threadId: id }}
        className="flex min-w-0 flex-1 items-center gap-2"
      >
        <MessageSquare className="h-3.5 w-3.5 flex-shrink-0 text-muted-foreground" />
        {renaming ? (
          <Input
            autoFocus
            value={renameValue}
            onChange={(e) => onRenameChange(e.target.value)}
            onBlur={onRenameCommit}
            onKeyDown={(e) => {
              if (e.key === "Enter") onRenameCommit();
              if (e.key === "Escape") onRenameCommit();
            }}
            onClick={(e) => e.preventDefault()}
            className="h-6 px-1.5 text-sm"
          />
        ) : (
          <span className="truncate">{title}</span>
        )}
      </Link>
      <div className="ml-auto flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100">
        <button
          type="button"
          onClick={onStartRename}
          className="rounded p-1 hover:bg-background/60"
          aria-label="Rename"
        >
          <Pencil className="h-3 w-3" />
        </button>
        <button
          type="button"
          onClick={onTogglePin}
          className="rounded p-1 hover:bg-background/60"
          aria-label={pinned ? "Unpin" : "Pin"}
        >
          {pinned ? <PinOff className="h-3 w-3" /> : <Pin className="h-3 w-3" />}
        </button>
        <button
          type="button"
          onClick={onDelete}
          className="rounded p-1 text-destructive hover:bg-destructive/10"
          aria-label="Delete"
        >
          <Trash2 className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}