import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import { analyzeProject, generateAgentsMd, lintAgentsMd } from "../src/doctor.js";

test("generateAgentsMd includes detected scripts and stack", () => {
  const root = makeTempProject({
    "package.json": JSON.stringify({
      name: "demo-app",
      scripts: {
        test: "node --test",
        build: "vite build"
      },
      dependencies: {
        react: "^19.0.0",
        vite: "^7.0.0"
      }
    }),
    "src/App.jsx": "export function App() { return null; }"
  });

  const analysis = analyzeProject(root);
  const generated = generateAgentsMd(analysis);

  assert.match(generated, /Project: demo-app/);
  assert.match(generated, /React/);
  assert.match(generated, /Vite/);
  assert.match(generated, /npm run test/);
  assert.match(generated, /npm run build/);
});

test("generateAgentsMd uses detected package manager for scripts", () => {
  const root = makeTempProject({
    "package.json": JSON.stringify({
      scripts: {
        test: "vitest"
      }
    }),
    "pnpm-lock.yaml": ""
  });

  const generated = generateAgentsMd(analyzeProject(root));

  assert.match(generated, /pnpm test/);
});

test("lintAgentsMd passes a useful generated file", () => {
  const analysis = {
    scripts: {
      test: "node --test"
    }
  };
  const content = [
    "# AGENTS.md",
    "## Project Context",
    "This repo contains a CLI.",
    "## Setup and Commands",
    "Run `npm run test` before finishing.",
    "## Coding Guidelines",
    "Keep changes focused and do not refactor unrelated files.",
    "## Safety Rules",
    "Do not commit secrets or env files."
  ].join("\n");

  const result = lintAgentsMd(content, analysis);

  assert.equal(result.status, "pass");
  assert.equal(result.findings.length, 0);
});

test("lintAgentsMd catches placeholders and missing script guidance", () => {
  const result = lintAgentsMd("# Notes\nTODO: fill this in", {
    scripts: {
      test: "node --test"
    }
  });

  assert.equal(result.status, "pass");
  assert.ok(result.warningCount >= 2);
  assert.ok(result.findings.some((finding) => finding.code === "contains-placeholder"));
  assert.ok(result.findings.some((finding) => finding.code === "missing-test-script"));
});

test("lintAgentsMd fails when secret-like values are present", () => {
  const result = lintAgentsMd("API_KEY=sk-1234567890abcdefghijklmnop", {});

  assert.equal(result.status, "fail");
  assert.ok(result.findings.some((finding) => finding.code === "possible-secret"));
});

function makeTempProject(files) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "agentsmd-doctor-"));

  for (const [relativePath, content] of Object.entries(files)) {
    const filePath = path.join(root, relativePath);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, content, "utf8");
  }

  return root;
}
