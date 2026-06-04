import fs from "node:fs";
import path from "node:path";

const IGNORED_DIRS = new Set([
  ".git",
  "coverage",
  "dist",
  "node_modules",
  "out",
  "target",
  "vendor"
]);

const SECTION_CHECKS = [
  {
    code: "missing-project-context",
    label: "project context",
    pattern: /(project|repo|overview|purpose|context)/i
  },
  {
    code: "missing-commands",
    label: "commands",
    pattern: /(command|script|test|build|lint|verify|check)/i
  },
  {
    code: "missing-change-guidelines",
    label: "change guidelines",
    pattern: /(scope|surgical|style|refactor|format|change|edit)/i
  },
  {
    code: "missing-safety-rules",
    label: "safety rules",
    pattern: /(secret|credential|env|token|destructive|reset|checkout|permission)/i
  }
];

const SECRET_PATTERNS = [
  /\b(?:api[_-]?key|access[_-]?token|secret|password)\b\s*[:=]\s*["']?[A-Za-z0-9_./+=-]{16,}/i,
  /\bsk-[A-Za-z0-9_-]{20,}\b/,
  /\bghp_[A-Za-z0-9_]{20,}\b/
];

export function analyzeProject(rootDir) {
  const root = path.resolve(rootDir);
  const files = listFiles(root);
  const packageJson = readJsonIfExists(path.join(root, "package.json"));
  const scripts = packageJson?.scripts && typeof packageJson.scripts === "object"
    ? packageJson.scripts
    : {};

  return {
    root,
    files,
    packageName: typeof packageJson?.name === "string" ? packageJson.name : path.basename(root),
    scripts,
    packageManager: detectPackageManager(root),
    languages: detectLanguages(files),
    frameworks: detectFrameworks(packageJson),
    hasReadme: files.some((file) => /^readme\.(md|txt)$/i.test(path.basename(file))),
    hasGitHubActions: files.some((file) => file.startsWith(".github/workflows/"))
  };
}

export function lintAgentsMd(content, analysis = {}) {
  const findings = [];
  const text = content.trim();

  if (!text) {
    findings.push({
      level: "error",
      code: "empty-agents-md",
      message: "AGENTS.md is empty."
    });
    return summarizeFindings(findings);
  }

  for (const check of SECTION_CHECKS) {
    if (!check.pattern.test(text)) {
      findings.push({
        level: "warning",
        code: check.code,
        message: `Add ${check.label} so coding agents know how to work in this repo.`
      });
    }
  }

  if (/\b(TBD|TODO|FIXME|placeholder)\b/i.test(text)) {
    findings.push({
      level: "warning",
      code: "contains-placeholder",
      message: "Remove unresolved placeholders from AGENTS.md."
    });
  }

  for (const pattern of SECRET_PATTERNS) {
    if (pattern.test(text)) {
      findings.push({
        level: "error",
        code: "possible-secret",
        message: "AGENTS.md appears to contain a secret-like value."
      });
      break;
    }
  }

  const scripts = analysis.scripts || {};
  for (const scriptName of ["test", "build", "lint"]) {
    if (scripts[scriptName] && !new RegExp(`\\b${escapeRegExp(scriptName)}\\b`, "i").test(text)) {
      findings.push({
        level: "warning",
        code: `missing-${scriptName}-script`,
        message: `Mention the \`${scriptName}\` script so agents can verify changes.`
      });
    }
  }

  const wordCount = text.split(/\s+/).filter(Boolean).length;
  if (wordCount > 1200) {
    findings.push({
      level: "warning",
      code: "too-long",
      message: "AGENTS.md is long; keep instructions compact so agents can use them reliably."
    });
  }

  return summarizeFindings(findings);
}

export function generateAgentsMd(analysis) {
  const installCommand = inferInstallCommand(analysis.packageManager);
  const stack = [
    ...analysis.languages,
    ...analysis.frameworks
  ];
  const scripts = Object.entries(analysis.scripts || {});
  const verificationScripts = scripts.filter(([name]) =>
    ["test", "build", "lint", "check", "typecheck"].includes(name)
  );

  return [
    "# AGENTS.md",
    "",
    "## Project Context",
    `- Project: ${analysis.packageName || "this repository"}`,
    `- Detected stack: ${stack.length ? stack.join(", ") : "not enough files to infer yet"}`,
    "- Keep changes focused on the user's request and match the existing project style.",
    "",
    "## Setup and Commands",
    `- Install dependencies: \`${installCommand}\``,
    ...formatScriptLines(verificationScripts, scripts, analysis.packageManager),
    "",
    "## Coding Guidelines",
    "- Prefer the smallest change that solves the problem.",
    "- Do not refactor unrelated code or reformat files outside the touched area.",
    "- Remove only unused code created by your own changes.",
    "",
    "## Safety Rules",
    "- Do not commit secrets, tokens, credentials, or local environment files.",
    "- Avoid destructive git commands unless the user explicitly asks for them.",
    "- Before finalizing, run the most relevant verification command listed above.",
    ""
  ].join("\n");
}

export function formatFindings(result) {
  if (result.findings.length === 0) {
    return "AGENTS.md looks good.";
  }

  return result.findings
    .map((finding) => `${finding.level.toUpperCase()} ${finding.code}: ${finding.message}`)
    .join("\n");
}

export async function runCli(argv) {
  const options = parseArgs(argv);
  const analysis = analyzeProject(options.root);
  const agentsPath = path.join(analysis.root, "AGENTS.md");

  if (options.help) {
    console.log(usage());
    return;
  }

  if (options.generate) {
    const generated = generateAgentsMd(analysis);
    if (options.json) {
      printJson({ action: "generate", path: agentsPath, content: generated });
    } else {
      console.log(generated);
    }
    return;
  }

  if (options.write) {
    if (fs.existsSync(agentsPath) && !options.force) {
      throw new Error("AGENTS.md already exists. Re-run with --force to overwrite it.");
    }
    const generated = generateAgentsMd(analysis);
    fs.writeFileSync(agentsPath, generated, "utf8");
    if (options.json) {
      printJson({ action: "write", path: agentsPath });
    } else {
      console.log(`Wrote ${agentsPath}`);
    }
    return;
  }

  if (!fs.existsSync(agentsPath)) {
    const result = {
      status: "missing",
      path: agentsPath,
      message: "No AGENTS.md found. Run `agentsmd-doctor --generate` to preview one or `agentsmd-doctor --write` to create it."
    };
    if (options.json) {
      printJson(result);
    } else {
      console.log(result.message);
    }
    process.exitCode = 1;
    return;
  }

  const content = fs.readFileSync(agentsPath, "utf8");
  const result = lintAgentsMd(content, analysis);

  if (options.json) {
    printJson({ status: result.status, score: result.score, findings: result.findings });
  } else {
    console.log(formatFindings(result));
    console.log(`Score: ${result.score}/100`);
  }

  if (result.errorCount > 0 || (options.strict && result.warningCount > 0)) {
    process.exitCode = 1;
  }
}

function summarizeFindings(findings) {
  const errorCount = findings.filter((finding) => finding.level === "error").length;
  const warningCount = findings.filter((finding) => finding.level === "warning").length;
  const score = Math.max(0, 100 - errorCount * 35 - warningCount * 10);

  return {
    status: errorCount === 0 ? "pass" : "fail",
    score,
    errorCount,
    warningCount,
    findings
  };
}

function parseArgs(argv) {
  const options = {
    root: ".",
    force: false,
    generate: false,
    help: false,
    json: false,
    strict: false,
    write: false
  };

  for (const arg of argv) {
    if (arg === "--force") options.force = true;
    else if (arg === "--generate") options.generate = true;
    else if (arg === "--help" || arg === "-h") options.help = true;
    else if (arg === "--json") options.json = true;
    else if (arg === "--strict") options.strict = true;
    else if (arg === "--write") options.write = true;
    else if (!arg.startsWith("-")) options.root = arg;
    else throw new Error(`Unknown option: ${arg}\n\n${usage()}`);
  }

  if (options.generate && options.write) {
    throw new Error("Use either --generate or --write, not both.");
  }

  return options;
}

function usage() {
  return [
    "Usage: agentsmd-doctor [path] [options]",
    "",
    "Options:",
    "  --generate   Print a suggested AGENTS.md without writing it",
    "  --write      Create AGENTS.md in the target directory",
    "  --force      Allow --write to overwrite an existing AGENTS.md",
    "  --json       Print machine-readable output",
    "  --strict     Treat warnings as failures",
    "  -h, --help   Show this help"
  ].join("\n");
}

function listFiles(root) {
  if (!fs.existsSync(root)) {
    throw new Error(`Path does not exist: ${root}`);
  }

  const results = [];
  walk(root, root, results);
  return results.sort();
}

function walk(root, current, results) {
  for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
    if (IGNORED_DIRS.has(entry.name)) continue;

    const fullPath = path.join(current, entry.name);
    const relativePath = path.relative(root, fullPath).replaceAll(path.sep, "/");

    if (entry.isDirectory()) {
      walk(root, fullPath, results);
    } else if (entry.isFile()) {
      results.push(relativePath);
    }
  }
}

function detectPackageManager(root) {
  if (fs.existsSync(path.join(root, "pnpm-lock.yaml"))) return "pnpm";
  if (fs.existsSync(path.join(root, "yarn.lock"))) return "yarn";
  if (fs.existsSync(path.join(root, "package-lock.json"))) return "npm";
  if (fs.existsSync(path.join(root, "bun.lockb")) || fs.existsSync(path.join(root, "bun.lock"))) return "bun";
  return "npm";
}

function detectLanguages(files) {
  const extensions = new Map([
    [".js", "JavaScript"],
    [".jsx", "JavaScript"],
    [".ts", "TypeScript"],
    [".tsx", "TypeScript"],
    [".py", "Python"],
    [".go", "Go"],
    [".rs", "Rust"],
    [".java", "Java"],
    [".cs", "C#"],
    [".rb", "Ruby"],
    [".php", "PHP"]
  ]);
  const languages = new Set();

  for (const file of files) {
    const language = extensions.get(path.extname(file).toLowerCase());
    if (language) languages.add(language);
  }

  return [...languages].sort();
}

function detectFrameworks(packageJson) {
  const dependencies = {
    ...packageJson?.dependencies,
    ...packageJson?.devDependencies
  };
  const frameworks = [];

  for (const [name, label] of [
    ["next", "Next.js"],
    ["react", "React"],
    ["vue", "Vue"],
    ["svelte", "Svelte"],
    ["vite", "Vite"],
    ["express", "Express"],
    ["fastify", "Fastify"],
    ["typescript", "TypeScript"]
  ]) {
    if (dependencies[name]) frameworks.push(label);
  }

  return frameworks;
}

function formatScriptLines(verificationScripts, allScripts, packageManager = "npm") {
  if (verificationScripts.length > 0) {
    return verificationScripts.map(([name]) => `- ${capitalize(name)}: \`${scriptCommand(name, packageManager)}\``);
  }

  if (allScripts.length > 0) {
    return allScripts.map(([name]) => `- Script \`${name}\`: \`${scriptCommand(name, packageManager)}\``);
  }

  return ["- No package scripts were detected yet. Add verification commands here when they exist."];
}

function inferInstallCommand(packageManager) {
  if (packageManager === "pnpm") return "pnpm install";
  if (packageManager === "yarn") return "yarn install";
  if (packageManager === "bun") return "bun install";
  return "npm install";
}

function scriptCommand(name, packageManager) {
  if (packageManager === "pnpm") return `pnpm ${name}`;
  if (packageManager === "yarn") return `yarn ${name}`;
  if (packageManager === "bun") return `bun run ${name}`;
  return `npm run ${name}`;
}

function readJsonIfExists(filePath) {
  if (!fs.existsSync(filePath)) return null;
  try {
    return JSON.parse(fs.readFileSync(filePath, "utf8"));
  } catch {
    return null;
  }
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function capitalize(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function printJson(value) {
  console.log(JSON.stringify(value, null, 2));
}
