import { models as anthropic } from "@taskcore/adapter-claude-local";
import { models as openai } from "@taskcore/adapter-codex-local";
import { models as google } from "@taskcore/adapter-gemini-local";
import { models as xai } from "@taskcore/adapter-grok-local";
import type { AiConnectionMetadata } from "@taskcore/shared";

/** Catalogs follow the saved API connection, never the host CLI's credentials or environment. */
export function fastResponseCatalogModels(connection: Pick<AiConnectionMetadata, "provider" | "routing">) {
  if (connection.routing) return connection.routing.models ?? [];
  return { anthropic, openai, google, xai, openrouter: [], github: [] }[connection.provider];
}
