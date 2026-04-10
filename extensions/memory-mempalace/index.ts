/**
 * OpenClaw Memory (MemPalace) Plugin
 *
 * Long-term memory backed by the MemPalace MCP server.
 * Provides knowledge graph storage, semantic search, and diary writing
 * with zero API calls — everything runs locally.
 *
 * Source: https://github.com/milla-jovovich/mempalace
 */

import { Type } from "@sinclair/typebox";
import type { OpenClawPluginApi } from "openclaw/plugin-sdk/memory-core-host-runtime-core";
import { definePluginEntry } from "openclaw/plugin-sdk/plugin-entry";
import { parseMempalaceConfig } from "./config.js";
import { MempalaceClient } from "./src/mcp-client.js";

function errorText(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

export default definePluginEntry({
  id: "memory-mempalace",
  name: "Memory (MemPalace)",
  description:
    "MemPalace-backed long-term memory via MCP (knowledge graph + semantic search, zero API calls)",
  kind: "memory" as const,

  register(api: OpenClawPluginApi) {
    const cfg = parseMempalaceConfig(api.pluginConfig);
    const client = new MempalaceClient(cfg);

    api.logger.info(
      `memory-mempalace: registered (command=${cfg.command} args=${JSON.stringify(cfg.args)})`,
    );

    api.registerTool(
      {
        name: "mempalace_recall",
        label: "MemPalace Recall",
        description:
          "Search MemPalace for stored memories, facts, and past events. Use when you need context about people, projects, or prior conversations.",
        parameters: Type.Object({
          query: Type.String({ description: "Natural-language search query" }),
          limit: Type.Optional(Type.Number({ description: "Max results (default: 5)" })),
        }),
        async execute(_toolCallId, params) {
          const { query, limit = 5 } = params as { query: string; limit?: number };
          try {
            const text = await client.call("mempalace_search", { query, limit });
            return {
              content: [{ type: "text", text: text || "No matches in MemPalace." }],
              details: { query, limit },
            };
          } catch (err) {
            return {
              content: [{ type: "text", text: `MemPalace recall failed: ${errorText(err)}` }],
              details: { error: errorText(err) },
            };
          }
        },
      },
      { name: "mempalace_recall" },
    );

    api.registerTool(
      {
        name: "mempalace_remember",
        label: "MemPalace Remember",
        description:
          "Store a fact in the MemPalace knowledge graph. Use for entities, relationships, preferences, and decisions worth remembering across sessions.",
        parameters: Type.Object({
          fact: Type.String({
            description: "Fact to remember (AAAK dialect or plain English)",
          }),
          wing: Type.Optional(Type.String({ description: "Palace wing (e.g. wing_user)" })),
          room: Type.Optional(Type.String({ description: "Palace room slug" })),
          importance: Type.Optional(Type.Number({ description: "Importance 1-5 (★ scale)" })),
        }),
        async execute(_toolCallId, params) {
          const p = params as {
            fact: string;
            wing?: string;
            room?: string;
            importance?: number;
          };
          try {
            const text = await client.call("mempalace_kg_add", {
              statement: p.fact,
              wing: p.wing,
              room: p.room,
              importance: p.importance,
            });
            return {
              content: [{ type: "text", text: text || "Stored." }],
              details: { wing: p.wing, room: p.room, importance: p.importance },
            };
          } catch (err) {
            return {
              content: [{ type: "text", text: `MemPalace store failed: ${errorText(err)}` }],
              details: { error: errorText(err) },
            };
          }
        },
      },
      { name: "mempalace_remember" },
    );

    api.registerTool(
      {
        name: "mempalace_diary",
        label: "MemPalace Diary Write",
        description:
          "Append a diary entry to MemPalace. Use at the end of a session to record what happened and what was learned.",
        parameters: Type.Object({
          entry: Type.String({ description: "Diary entry text (AAAK dialect preferred)" }),
        }),
        async execute(_toolCallId, params) {
          const { entry } = params as { entry: string };
          try {
            const text = await client.call("mempalace_diary_write", { entry });
            return {
              content: [{ type: "text", text: text || "Diary updated." }],
              details: {},
            };
          } catch (err) {
            return {
              content: [{ type: "text", text: `MemPalace diary failed: ${errorText(err)}` }],
              details: { error: errorText(err) },
            };
          }
        },
      },
      { name: "mempalace_diary" },
    );
  },
});
