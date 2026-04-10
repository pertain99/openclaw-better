import { describe, expect, test } from "vitest";
import { DEFAULT_MEMPALACE_CONFIG, parseMempalaceConfig } from "./config.js";

describe("parseMempalaceConfig", () => {
  test("returns defaults for nullish input", () => {
    expect(parseMempalaceConfig(undefined)).toEqual(DEFAULT_MEMPALACE_CONFIG);
    expect(parseMempalaceConfig(null)).toEqual(DEFAULT_MEMPALACE_CONFIG);
    expect(parseMempalaceConfig({})).toEqual(DEFAULT_MEMPALACE_CONFIG);
  });

  test("accepts custom command, args, cwd, env", () => {
    const result = parseMempalaceConfig({
      command: "uvx",
      args: ["mempalace-mcp"],
      cwd: "/tmp/palace",
      env: { MEMPALACE_HOME: "/tmp/palace" },
    });
    expect(result.command).toBe("uvx");
    expect(result.args).toEqual(["mempalace-mcp"]);
    expect(result.cwd).toBe("/tmp/palace");
    expect(result.env).toEqual({ MEMPALACE_HOME: "/tmp/palace" });
  });

  test("falls back to default args when args is not a string array", () => {
    expect(parseMempalaceConfig({ args: "not-an-array" }).args).toEqual(
      DEFAULT_MEMPALACE_CONFIG.args,
    );
    expect(parseMempalaceConfig({ args: [1, 2, 3] }).args).toEqual(DEFAULT_MEMPALACE_CONFIG.args);
  });

  test("filters non-string env values", () => {
    const result = parseMempalaceConfig({ env: { FOO: "bar", BAZ: 42, QUX: null } });
    expect(result.env).toEqual({ FOO: "bar" });
  });

  test("ignores empty command and falls back to default", () => {
    expect(parseMempalaceConfig({ command: "" }).command).toBe(DEFAULT_MEMPALACE_CONFIG.command);
  });

  test("ignores empty cwd", () => {
    expect(parseMempalaceConfig({ cwd: "" }).cwd).toBeUndefined();
  });
});
