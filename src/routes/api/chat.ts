import { createFileRoute } from "@tanstack/react-router";
import { convertToModelMessages, streamText, type UIMessage } from "ai";
import { createGeminiProvider } from "@/lib/gemini.server";

type ChatRequestBody = {
  messages?: unknown;
  model?: unknown;
  systemPrompt?: unknown;
};

const ALLOWED_MODELS = new Set([
  "gemini-3.5-flash",
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
]);

const DEFAULT_SYSTEM = `You are SanaCore AI, a world-class, helpful assistant. You are accurate, concise, and friendly.

- Use clean Markdown: headings, lists, and fenced code blocks with language tags.
- For math, use LaTeX in $...$ or $$...$$.
- For diagrams, use mermaid code blocks when useful.
- When you don't know, say so clearly.`;

export const Route = createFileRoute("/api/chat")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const body = (await request.json()) as ChatRequestBody;
        if (!Array.isArray(body.messages)) {
          return new Response("Messages are required", { status: 400 });
        }

        const key = process.env.GEMINI_API_KEY;
        if (!key) {
          return new Response("Missing GEMINI_API_KEY", { status: 500 });
        }

        const modelId =
          typeof body.model === "string" && ALLOWED_MODELS.has(body.model)
            ? body.model
            : "gemini-3.5-flash";

        const systemPrompt =
          typeof body.systemPrompt === "string" && body.systemPrompt.trim().length > 0
            ? body.systemPrompt
            : DEFAULT_SYSTEM;

        const gemini = createGeminiProvider(key);
        const messages = body.messages as UIMessage[];

        try {
          const result = streamText({
            model: gemini(modelId),
            system: systemPrompt,
            messages: await convertToModelMessages(messages),
          });

          return result.toUIMessageStreamResponse({
            originalMessages: messages,
            onError: (error) => {
              // Log the real provider error server-side; show the client an
              // honest message (never the API key).
              console.error("Gemini chat error:", error);
              const detail =
                error instanceof Error ? error.message : "Unknown error";
              return `Gemini request failed: ${detail}`;
            },
          });
        } catch (err) {
          const message = err instanceof Error ? err.message : "Unknown error";
          return new Response(JSON.stringify({ error: message }), {
            status: 500,
            headers: { "content-type": "application/json" },
          });
        }
      },
    },
  },
});