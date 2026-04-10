/**
 * Thin wrapper around the @modelcontextprotocol/sdk Client connected to a
 * MemPalace MCP server over stdio. Lazily connects on first use; the
 * subprocess persists for the lifetime of the host process.
 */
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import type { MempalaceConfig } from "../config.js";

type ToolTextContent = { type: "text"; text: string };

function extractText(result: unknown): string {
  if (!result || typeof result !== "object") {
    return "";
  }
  const content = (result as { content?: unknown }).content;
  if (!Array.isArray(content)) {
    return "";
  }
  return content
    .filter((c): c is ToolTextContent => {
      return (
        typeof c === "object" &&
        c !== null &&
        (c as { type?: unknown }).type === "text" &&
        typeof (c as { text?: unknown }).text === "string"
      );
    })
    .map((c) => c.text)
    .join("\n");
}

export class MempalaceClient {
  private client: Client | null = null;
  private connectPromise: Promise<Client> | null = null;

  constructor(private readonly cfg: MempalaceConfig) {}

  private async connect(): Promise<Client> {
    if (this.client) {
      return this.client;
    }
    if (this.connectPromise) {
      return this.connectPromise;
    }
    this.connectPromise = (async () => {
      const transport = new StdioClientTransport({
        command: this.cfg.command,
        args: this.cfg.args,
        cwd: this.cfg.cwd,
        env: this.cfg.env,
      });
      const client = new Client(
        { name: "openclaw-memory-mempalace", version: "2026.4.10" },
        { capabilities: {} },
      );
      await client.connect(transport);
      this.client = client;
      return client;
    })();
    try {
      return await this.connectPromise;
    } catch (err) {
      this.connectPromise = null;
      throw err;
    }
  }

  async call(toolName: string, args: Record<string, unknown>): Promise<string> {
    const client = await this.connect();
    const result = await client.callTool({
      name: toolName,
      arguments: args,
    });
    return extractText(result);
  }

  async close(): Promise<void> {
    const current = this.client;
    this.client = null;
    this.connectPromise = null;
    if (!current) {
      return;
    }
    try {
      await current.close();
    } catch {
      // best-effort
    }
  }
}
