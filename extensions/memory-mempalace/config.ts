/**
 * Config schema for the OpenClaw MemPalace memory plugin.
 *
 * Validation is hand-rolled (mirrors the memory-lancedb pattern) so we can
 * gracefully fall back to defaults when individual fields are malformed
 * instead of failing plugin registration on a bad config blob.
 */

export type MempalaceConfig = {
  command: string;
  args: string[];
  cwd?: string;
  env?: Record<string, string>;
};

export const DEFAULT_MEMPALACE_CONFIG: MempalaceConfig = {
  command: "python",
  args: ["-m", "mempalace.mcp_server"],
};

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function parseEnv(value: unknown): Record<string, string> | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return undefined;
  }
  const entries = Object.entries(value as Record<string, unknown>).filter(
    (entry): entry is [string, string] => typeof entry[1] === "string",
  );
  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
}

export function parseMempalaceConfig(value: unknown): MempalaceConfig {
  if (!value || typeof value !== "object") {
    return { ...DEFAULT_MEMPALACE_CONFIG };
  }
  const obj = value as Record<string, unknown>;
  const command =
    typeof obj.command === "string" && obj.command.length > 0
      ? obj.command
      : DEFAULT_MEMPALACE_CONFIG.command;
  const args = isStringArray(obj.args) ? obj.args : [...DEFAULT_MEMPALACE_CONFIG.args];
  const cwd = typeof obj.cwd === "string" && obj.cwd.length > 0 ? obj.cwd : undefined;
  const env = parseEnv(obj.env);
  return { command, args, cwd, env };
}
