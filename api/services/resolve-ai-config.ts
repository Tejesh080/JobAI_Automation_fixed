import { userSettings } from "@db/schema";
import { getDb } from "../queries/connection";
import type { AiConfig } from "./ai-service";

/**
 * Figures out which AI provider/key to use for this request: a per-user key
 * saved in Settings takes priority, falling back to server-wide
 * ANTHROPIC_API_KEY / OPENAI_API_KEY env vars, falling back to `{ provider:
 * null }` (offline heuristic) if nothing is configured anywhere.
 */
export async function resolveAiConfig(): Promise<AiConfig> {
  const db = getDb();
  const settings = await db.query.userSettings.findFirst({
    orderBy: [userSettings.id],
  });

  if (settings?.anthropicApiKey) {
    return { provider: "anthropic", apiKey: settings.anthropicApiKey, model: "claude-sonnet-5" };
  }
  if (settings?.openaiApiKey) {
    return { provider: "openai", apiKey: settings.openaiApiKey, model: "gpt-4o" };
  }
  if (process.env.ANTHROPIC_API_KEY) {
    return { provider: "anthropic", apiKey: process.env.ANTHROPIC_API_KEY, model: "claude-sonnet-5" };
  }
  if (process.env.OPENAI_API_KEY) {
    return { provider: "openai", apiKey: process.env.OPENAI_API_KEY, model: "gpt-4o" };
  }
  return { provider: null };
}
