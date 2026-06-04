# agentsmd-doctor

A tiny CLI that generates and checks `AGENTS.md` files for AI coding agents.

`AGENTS.md` is a repository instruction file for tools such as Codex, Copilot, Cursor, and other coding agents. It tells an agent what the project is, how to run checks, and what rules to follow before editing code.

This tool helps you:

- generate a practical first `AGENTS.md`;
- check whether an existing `AGENTS.md` is useful enough;
- fail CI when the file is missing, incomplete, or unsafe.

## Quick Start

Run it once in any repository:

```bash
npx agentsmd-doctor .
```

If the repo has a good `AGENTS.md`, you will see:

```text
AGENTS.md looks good.
Score: 100/100
```

Preview a suggested file:

```bash
npx agentsmd-doctor . --generate
```

Write `AGENTS.md`:

```bash
npx agentsmd-doctor . --write
```

Overwrite an existing file:

```bash
npx agentsmd-doctor . --write --force
```

Use JSON output for automation:

```bash
npx agentsmd-doctor . --json --strict
```

## How To Connect It To A Project

### One-Off Use

Use this when you only want to generate or check a repository once:

```bash
npx agentsmd-doctor . --generate
npx agentsmd-doctor . --write
```

### package.json Script

Add a script so contributors can run the check consistently:

```json
{
  "scripts": {
    "agents": "agentsmd-doctor . --strict"
  }
}
```

Then run:

```bash
npm run agents
```

### GitHub Actions

Add this to `.github/workflows/agentsmd.yml`:

```yaml
name: AGENTS.md

on:
  push:
  pull_request:

jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 24
      - run: npx agentsmd-doctor . --strict
```

With `--strict`, warnings fail the workflow. Without `--strict`, only missing files and errors fail.

### Local Development From This Repo

```bash
git clone <your-fork-url>
cd agentsmd-doctor
npm install
npm test
node ./bin/agentsmd-doctor.js . --generate
```

## What It Checks

- Project context is present.
- Commands or verification steps are documented.
- Coding/change guidelines are documented.
- Safety rules mention secrets, credentials, or destructive operations.
- Detected `test`, `build`, and `lint` package scripts are mentioned.
- Obvious placeholders and secret-like values are flagged.

## Output Examples

Missing file:

```text
No AGENTS.md found. Run `agentsmd-doctor --generate` to preview one or `agentsmd-doctor --write` to create it.
```

Warnings:

```text
WARNING missing-commands: Add commands so coding agents know how to work in this repo.
WARNING contains-placeholder: Remove unresolved placeholders from AGENTS.md.
Score: 80/100
```

Serious error:

```text
ERROR possible-secret: AGENTS.md appears to contain a secret-like value.
Score: 65/100
```

JSON output:

```json
{
  "status": "fail",
  "score": 65,
  "findings": [
    {
      "level": "error",
      "code": "possible-secret",
      "message": "AGENTS.md appears to contain a secret-like value."
    }
  ]
}
```

## CLI Options

```text
Usage: agentsmd-doctor [path] [options]

Options:
  --generate   Print a suggested AGENTS.md without writing it
  --write      Create AGENTS.md in the target directory
  --force      Allow --write to overwrite an existing AGENTS.md
  --json       Print machine-readable output
  --strict     Treat warnings as failures
  -h, --help   Show this help
```

## Included Skill

This repo also includes a Codex-style skill at:

```text
skills/agentsmd-doctor/SKILL.md
```

Use that skill when you want an AI agent to run `agentsmd-doctor`, interpret the results, and update `AGENTS.md` in a repository.

To install it locally for Codex-style skill loading, copy the `skills/agentsmd-doctor` directory into your local skills folder, for example:

```powershell
Copy-Item -Recurse .\skills\agentsmd-doctor $env:USERPROFILE\.codex\skills\agentsmd-doctor
```

## Local Development

```bash
npm install
npm test
node ./bin/agentsmd-doctor.js . --generate
```

## Exit Codes

- `0`: no errors. Warnings are allowed unless `--strict` is used.
- `1`: missing file, errors, or warnings with `--strict`.

## License

MIT
