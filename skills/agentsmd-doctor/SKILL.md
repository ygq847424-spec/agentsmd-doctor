---
name: agentsmd-doctor
description: Use this skill when a user asks to create, check, improve, or explain AGENTS.md files for a repository, or when they want to connect an AI coding agent workflow to a project. It uses the agentsmd-doctor CLI to generate instructions, lint existing instructions, and interpret pass/warning/error output.
---

# AGENTS.md Doctor

## Overview

Use this skill to make a repository easier for AI coding agents to work on. The core workflow is to inspect the repo, run `agentsmd-doctor`, explain the result, and update `AGENTS.md` only when the user wants changes made.

## Workflow

1. Confirm the target repository path from the user request or current working directory.
2. Inspect `package.json`, existing `AGENTS.md`, README, and test/build scripts when present.
3. Run the CLI:

```bash
npx agentsmd-doctor .
```

If working inside this repository, use the local binary:

```bash
node ./bin/agentsmd-doctor.js .
```

4. If the file is missing, preview first:

```bash
npx agentsmd-doctor . --generate
```

5. If the user asks to create or update it, write it:

```bash
npx agentsmd-doctor . --write
```

Use `--force` only when the user wants to overwrite an existing `AGENTS.md`.

## Interpreting Output

- `AGENTS.md looks good.` means the file passed the current checks.
- `WARNING ...` means the file is usable, but should be improved. With `--strict`, warnings fail CI.
- `ERROR possible-secret` means the file may contain a token, password, API key, or similar value. Treat this as high priority.
- `No AGENTS.md found` means the repository has no instructions file yet.

For CI or tooling, use machine-readable output:

```bash
npx agentsmd-doctor . --json --strict
```

## Integration Patterns

For a project script, add:

```json
{
  "scripts": {
    "agents": "agentsmd-doctor . --strict"
  }
}
```

For GitHub Actions, run:

```yaml
- run: npx agentsmd-doctor . --strict
```

When reporting results to the user, include the command run, score, key findings, and whether the repo is ready for agent-assisted coding.
