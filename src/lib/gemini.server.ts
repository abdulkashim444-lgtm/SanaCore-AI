import { createOpenAICompatible } from "@ai-sdk/openai-compatible";

/**
 * Google Gemini provider via Gemini's OpenAI-compatible endpoint.
 * The API key comes from the GEMINI_API_KEY environment variable and is
 * only ever read on the server.
 */
export function createGeminiProvider(apiKey: string) {
  return createOpenAICompatible({
    name: "google-gemini",
    baseURL: "https://generativelanguage.googleapis.com/v1beta/openai",
    apiKey,
  });
}
