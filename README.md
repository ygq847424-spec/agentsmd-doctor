# agentsmd-doctor

一个用于生成和检查 `AGENTS.md` 的小型命令行工具。

`AGENTS.md` 可以理解为“给 AI 编程助手看的 README”。Codex、Cursor、Copilot 等工具进入一个仓库时，可以通过它快速知道项目背景、安装命令、测试命令、改代码规则和安全边界。

English documentation is available below.

## 中文说明

### 这个项目是干什么的

`agentsmd-doctor` 帮你检查一个仓库是否已经准备好给 AI coding agent 接手。

它可以：

- 生成一份实用的 `AGENTS.md`;
- 检查现有 `AGENTS.md` 是否完整;
- 发现明显占位符、缺失命令、缺失安全规则;
- 检查疑似 API Key、token、password 等敏感信息;
- 接入 GitHub Actions，让不合格的 `AGENTS.md` 在 CI 中失败。

### 快速使用

检查当前仓库：

```bash
npx agentsmd-doctor .
```

如果 `AGENTS.md` 没问题，会看到：

```text
AGENTS.md looks good.
Score: 100/100
```

预览推荐内容，不写入文件：

```bash
npx agentsmd-doctor . --generate
```

直接写入 `AGENTS.md`：

```bash
npx agentsmd-doctor . --write
```

覆盖已有文件：

```bash
npx agentsmd-doctor . --write --force
```

输出 JSON，适合 CI 或自动化：

```bash
npx agentsmd-doctor . --json --strict
```

### 怎么接入项目

一次性使用：

```bash
npx agentsmd-doctor . --generate
npx agentsmd-doctor . --write
```

接入 `package.json`：

```json
{
  "scripts": {
    "agents": "agentsmd-doctor . --strict"
  }
}
```

之后运行：

```bash
npm run agents
```

接入 GitHub Actions，新建 `.github/workflows/agentsmd.yml`：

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

`--strict` 会让 warning 也导致 CI 失败。不加 `--strict` 时，只有缺文件和 error 会失败。

### 有问题时输出是什么

没有 `AGENTS.md`：

```text
No AGENTS.md found. Run `agentsmd-doctor --generate` to preview one or `agentsmd-doctor --write` to create it.
```

内容不够完整：

```text
WARNING missing-commands: Add commands so coding agents know how to work in this repo.
WARNING contains-placeholder: Remove unresolved placeholders from AGENTS.md.
Score: 80/100
```

疑似包含敏感信息：

```text
ERROR possible-secret: AGENTS.md appears to contain a secret-like value.
Score: 65/100
```

JSON 输出示例：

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

### CLI 参数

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

### 内置 Skill

这个仓库还包含一个 AI agent skill：

```text
skills/agentsmd-doctor/SKILL.md
```

它的作用是让 AI agent 在遇到“检查、生成、修复 AGENTS.md”这类任务时，知道应该运行 `agentsmd-doctor`，并正确解释输出结果。

通用 skill 元数据在：

```text
skills/agentsmd-doctor/agents/skill.yaml
```

安装到本地 Codex-style skill 目录：

```powershell
Copy-Item -Recurse .\skills\agentsmd-doctor $env:USERPROFILE\.codex\skills\agentsmd-doctor
```

### 本地开发

```bash
npm install
npm test
node ./bin/agentsmd-doctor.js . --generate
```

## English

### What It Does

`agentsmd-doctor` is a tiny CLI for generating and checking `AGENTS.md` files.

`AGENTS.md` is a repository instruction file for AI coding agents such as Codex, Cursor, Copilot, and similar tools. It tells an agent what the project is, how to run checks, and what rules to follow before editing code.

This tool helps you:

- generate a practical first `AGENTS.md`;
- check whether an existing `AGENTS.md` is useful enough;
- detect missing commands, weak guidance, placeholders, and secret-like values;
- fail CI when the file is missing, incomplete, or unsafe.

### Quick Start

Check the current repository:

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

### Connect It To A Project

One-off use:

```bash
npx agentsmd-doctor . --generate
npx agentsmd-doctor . --write
```

Add a `package.json` script:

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

Add a GitHub Actions workflow at `.github/workflows/agentsmd.yml`:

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

### Output Examples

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

### CLI Options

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

### Included Skill

This repo includes an AI agent skill:

```text
skills/agentsmd-doctor/SKILL.md
```

Use it when you want an AI agent to run `agentsmd-doctor`, interpret the results, and update `AGENTS.md` in a repository.

Generic skill metadata lives at:

```text
skills/agentsmd-doctor/agents/skill.yaml
```

Install it into a local Codex-style skills folder:

```powershell
Copy-Item -Recurse .\skills\agentsmd-doctor $env:USERPROFILE\.codex\skills\agentsmd-doctor
```

### Local Development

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
