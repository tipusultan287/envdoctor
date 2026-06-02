import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runChecks } from "../dist/cli.js";

test("checks files and environment variables", () => {
  const dir = mkdtempSync(join(tmpdir(), "envdoctor-"));
  writeFileSync(join(dir, ".env.example"), "DATABASE_URL=\n");
  process.env.ENVDOCTOR_TEST_VALUE = "yes";

  const results = runChecks({
    files: [".env.example", "missing.txt"],
    env: ["ENVDOCTOR_TEST_VALUE", "ENVDOCTOR_TEST_MISSING"]
  }, dir);

  assert.equal(results.find((result) => result.name === ".env.example")?.ok, true);
  assert.equal(results.find((result) => result.name === "missing.txt")?.ok, false);
  assert.equal(results.find((result) => result.name === "ENVDOCTOR_TEST_VALUE")?.ok, true);
  assert.equal(results.find((result) => result.name === "ENVDOCTOR_TEST_MISSING")?.ok, false);
});
