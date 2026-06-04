# agentsmd-doctor

A tiny CLI that generates and checks `AGENTS.md` files for AI coding agents.

`AGENTS.md` is useful when a repository is edited by tools such as Codex, Copilot, Cursor, or other coding agents. This project keeps the first version practical: it detects the local stack, suggests commands agents should run, and checks whether the instructions are complete enough to be useful.

## Quick Start

```bash
npx agentsmd-doctor .
```

Preview a suggested file:

```bash
npx agentsmd-doctor . --generate
```

Write `AGENTS.md`:

```bash
npx agentsmd-doctor . --write
```

Use JSON output in CI:

```bash
npx agentsmd-doctor . --json --strict
```

## What It Checks

- Project context is present.
- Commands or verification steps are documented.
- Coding/change guidelines are documented.
- Safety rules mention secrets, credentials, or destructive operations.
- Detected `test`, `build`, and `lint` package scripts are mentioned.
- Obvious placeholders and secret-like values are flagged.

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
