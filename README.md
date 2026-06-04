# agentsmd-doctor

`agentsmd-doctor` is a small CLI that checks whether a repository has a useful `AGENTS.md`.

I built this because more repositories are being edited with AI coding agents, but many of them either do not have an `AGENTS.md` file or have one that is too vague to help. This tool gives the file a quick health check and can generate a reasonable first draft.

中文说明在前，English notes are below.

## 中文说明

### 这是什么

`AGENTS.md` 可以理解成“给 AI 编程助手看的项目说明”。它告诉 Codex、Cursor、Copilot 这类工具：

- 这个仓库是干什么的；
- 安装、测试、构建命令怎么跑；
- 改代码时要遵守什么边界；
- 哪些操作不能随便做，比如提交密钥或执行危险 git 命令。

`agentsmd-doctor` 做两件事：

- 检查现有 `AGENTS.md` 是否够用；
- 在仓库还没有这个文件时，生成一份可以继续编辑的初稿。

### 什么时候用

适合这几种情况：

- 你准备让 AI coding agent 接手一个仓库；
- 你想给开源项目补一份 agent 说明；
- 你想在 CI 里防止 `AGENTS.md` 变成空泛模板；
- 你想快速看出说明里有没有 TODO、缺少命令、疑似密钥等问题。

### 快速开始

检查当前仓库：

```bash
npx agentsmd-doctor .
```

通过时会看到：

```text
AGENTS.md looks good.
Score: 100/100
```

预览一份推荐内容：

```bash
npx agentsmd-doctor . --generate
```

直接写入 `AGENTS.md`：

```bash
npx agentsmd-doctor . --write
```

如果已有文件，并且你确认要覆盖：

```bash
npx agentsmd-doctor . --write --force
```

### 接入项目

一次性使用时，直接运行 `npx agentsmd-doctor . --generate` 或 `--write` 就够了。

如果想把它固定到项目里，可以在 `package.json` 加一个脚本：

```json
{
  "scripts": {
    "agents": "agentsmd-doctor . --strict"
  }
}
```

然后运行：

```bash
npm run agents
```

GitHub Actions 示例：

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

### 有问题时会看到什么

没有 `AGENTS.md`：

```text
No AGENTS.md found. Run `agentsmd-doctor --generate` to preview one or `agentsmd-doctor --write` to create it.
```

说明不完整：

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

机器可读输出：

```bash
npx agentsmd-doctor . --json --strict
```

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

### 内置 Skill

这个仓库带了一个可给 AI agent 使用的 skill：

```text
skills/agentsmd-doctor/SKILL.md
```

通用元数据文件在：

```text
skills/agentsmd-doctor/agents/skill.yaml
```

安装到本地 Codex-style skills 目录：

```powershell
Copy-Item -Recurse .\skills\agentsmd-doctor $env:USERPROFILE\.codex\skills\agentsmd-doctor
```

## English

### What It Does

`agentsmd-doctor` checks and generates `AGENTS.md` files for repositories that are worked on by AI coding agents.

An `AGENTS.md` file gives tools like Codex, Cursor, Copilot, and similar agents the repo-specific context they need: project purpose, setup commands, verification steps, coding rules, and safety boundaries.

This CLI is intentionally small. It looks for the basics that make an agent handoff less brittle:

- project context;
- setup, test, build, or lint commands;
- coding guidelines;
- safety rules;
- unresolved placeholders;
- secret-like values.

### Quick Start

```bash
npx agentsmd-doctor .
```

Preview a suggested file:

```bash
npx agentsmd-doctor . --generate
```

Write one:

```bash
npx agentsmd-doctor . --write
```

Use strict JSON output in CI:

```bash
npx agentsmd-doctor . --json --strict
```

### GitHub Actions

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
