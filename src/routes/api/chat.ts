import { createFileRoute } from "@tanstack/react-router";
import { convertToModelMessages, streamText, type UIMessage } from "ai";
import { createLovableAiGatewayProvider } from "@/lib/ai-gateway.server";

type ChatRequestBody = {
  messages?: unknown;
  model?: unknown;
  systemPrompt?: unknown;
};

const ALLOWED_MODELS = new Set([
  "google/gemini-3-flash-preview",
  "google/gemini-2.5-pro",
  "google/gemini-2.5-flash",
  "google/gemini-2.5-flash-lite",
  "openai/gpt-5",
  "openai/gpt-5-mini",
  "openai/gpt-5-nano",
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

        const key = process.env.LOVABLE_API_KEY;
        if (!key) {
          return new Response("Missing LOVABLE_API_KEY", { status: 500 });
        }

        const modelId =
          typeof body.model === "string" && ALLOWED_MODELS.has(body.model)
            ? body.model
            : "google/gemini-3-flash-preview";

        const systemPrompt =
          typeof body.systemPrompt === "string" && body.systemPrompt.trim().length > 0
            ? body.systemPrompt
            : DEFAULT_SYSTEM;

        const gateway = createLovableAiGatewayProvider(key);
        const messages = body.messages as UIMessage[];

        try {
          const result = streamText({
            model: gateway(modelId),
            system: systemPrompt,
            messages: await convertToModelMessages(messages),
          });

          return result.toUIMessageStreamResponse({
            originalMessages: messages,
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