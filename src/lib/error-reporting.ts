export function reportError(error: unknown, context: Record<string, unknown> = {}) {
  console.error("[SanaCore] error", error, context);
}
