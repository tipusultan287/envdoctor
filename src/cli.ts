#!/usr/bin/env node
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { spawnSync } from "node:child_process";

type CommandCheck = {
  name?: string;
  command: string;
  args?: string[];
};

type Config = {
  commands?: CommandCheck[];
  env?: string[];
  files?: string[];
};

type Result = {
  kind: "command" | "env" | "file";
  name: string;
  ok: boolean;
  detail: string;
};

const defaultConfig: Config = {
  commands: [
    { name: "Node.js", command: "node", args: ["--version"] },
    { name: "npm", command: "npm", args: ["--version"] },
    { name: "Git", command: "git", args: ["--version"] }
  ]
};

function usage(): string {
  return `EnvDoctor

Usage:
  envdoctor [--config path] [--json]

Options:
  --config path   Use an envdoctor.config.json file
  --json          Print machine-readable JSON
  -h, --help      Show help
`;
}

function parseArgs(argv: string[]): { configPath?: string; json: boolean; help: boolean } {
  const parsed = { configPath: undefined as string | undefined, json: false, help: false };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--json") parsed.json = true;
    else if (arg === "-h" || arg === "--help") parsed.help = true;
    else if (arg === "--config") {
      const value = argv[index + 1];
      if (!value) throw new Error("--config requires a path");
      parsed.configPath = value;
      index += 1;
    } else {
      throw new Error(`Unknown option: ${arg}`);
    }
  }

  return parsed;
}

function loadConfig(configPath?: string): Config {
  const candidate = configPath ?? "envdoctor.config.json";
  if (!existsSync(candidate)) return defaultConfig;

  const raw = readFileSync(candidate, "utf8");
  const parsed = JSON.parse(raw) as Config;
  return {
    commands: parsed.commands ?? [],
    env: parsed.env ?? [],
    files: parsed.files ?? []
  };
}

function checkCommand(check: CommandCheck): Result {
  const args = check.args ?? ["--version"];
  const result = spawnSync(check.command, args, { encoding: "utf8" });
  const name = check.name ?? check.command;

  if (result.error) {
    return { kind: "command", name, ok: false, detail: result.error.message };
  }

  const output = `${result.stdout}${result.stderr}`.trim();
  return {
    kind: "command",
    name,
    ok: result.status === 0,
    detail: output || `exit ${result.status ?? "unknown"}`
  };
}

export function runChecks(config: Config, cwd = process.cwd()): Result[] {
  const results: Result[] = [];

  for (const command of config.commands ?? []) {
    results.push(checkCommand(command));
  }

  for (const name of config.env ?? []) {
    const value = process.env[name];
    results.push({
      kind: "env",
      name,
      ok: Boolean(value),
      detail: value ? "set" : "missing"
    });
  }

  for (const file of config.files ?? []) {
    const path = resolve(cwd, file);
    results.push({
      kind: "file",
      name: file,
      ok: existsSync(path),
      detail: existsSync(path) ? "found" : "missing"
    });
  }

  return results;
}

function printHuman(results: Result[]): void {
  const icon = (ok: boolean) => (ok ? "PASS" : "FAIL");
  console.log("EnvDoctor report\n");
  for (const result of results) {
    console.log(`${icon(result.ok)} ${result.kind.padEnd(7)} ${result.name} - ${result.detail}`);
  }
  const failures = results.filter((result) => !result.ok);
  console.log(`\n${results.length - failures.length}/${results.length} checks passed`);
}

export function main(argv = process.argv.slice(2)): number {
  try {
    const args = parseArgs(argv);
    if (args.help) {
      console.log(usage());
      return 0;
    }

    const config = loadConfig(args.configPath);
    const results = runChecks(config);
    if (args.json) console.log(JSON.stringify({ results }, null, 2));
    else printHuman(results);
    return results.every((result) => result.ok) ? 0 : 1;
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    console.error(usage());
    return 2;
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  process.exitCode = main();
}
