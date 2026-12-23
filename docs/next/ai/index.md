---
description: "The AI coding agents Kloud Workspace ships or installs on demand, and how they use the workspace's own tools."
see:
  - name: Agent Instructions
    link: /ai/instructions
  - name: MCP Server
    link: /ai/mcp
  - name: Claude Code
    link: /ai/claude-code
  - name: Features
    link: /tools/features
---

# AI Overview

![AI](/icons/ai.svg){.doc-image width=160px}

Kloud Workspace ships two AI coding agents, installs two more on demand, and serves its own tools to
any of them.

## Agents

Claude Code and OpenCode are preinstalled.
Codex and Continue are opt-in [features](/tools/features).

| Agent                                | Availability           | CLI                        | VS Code Extension       |
| ------------------------------------ | ---------------------- | -------------------------- | ----------------------- |
| [**Claude Code →**](/ai/claude-code) | Preinstalled           | `claude`                   | `Anthropic.claude-code` |
| Codex                                | `codex` *(feature)*    | `@openai/codex` *(npm)*    |                         |
| Continue                             | `continue` *(feature)* | `@continuedev/cli` *(npm)* | `Continue.continue`     |
| OpenCode                             | Preinstalled           | `opencode`                 | `sst-dev.opencode`      |

The `codex` feature also sets up `zsh` completion for the `codex` command.
The `continue` feature's CLI is named `cn`.

## Install an Agent

To install an agent when a container first starts, list its feature in this variable:

- <EnvVar group="features" name="additional" />

```sh{2}
docker run \
  -e WS_FEATURES_ADDITIONAL="codex continue" \
  ghcr.io/kloudkit/workspace:v0.6.2
```

To add one to a running workspace, run `ws-cli feature install`:

```sh
ws-cli feature install codex
```

These features download their CLI from the npm registry, and Continue downloads its VS Code extension
too.
The [feature store](/tools/feature-store) does not carry them, so installing one needs
network access.

A feature configures no account or API key, so sign in the way the agent's own documentation describes.
Agents keep their sign-in and settings under `/home/kloud` *(`~/.codex` for Codex)*, which is lost when
the container is recreated, so sign in again after a recreate.

## OpenCode Defaults

The image ships an OpenCode config at `/etc/opencode/opencode.json`.
OpenCode reads it as its system-wide config.

| Setting                                         | Value     |
| ----------------------------------------------- | --------- |
| File edits, shell commands and web fetches      | Ask first |
| `ls`, `find`, `pwd`, `git status` and `git log` | Allowed   |
| Files outside the project, repeated tool calls  | Ask first |
| Auto-update                                     | Off       |
| Theme                                           | `system`  |

To use your own config, set `OPENCODE_CONFIG` on the container to a file you keep on a persisted
volume.

## Workspace Tools

Every agent runs inside the workspace container, so it can run the preinstalled CLI tools and `ws-cli`
in a terminal, as you do.
To give an agent the workspace's own tools as tool calls, register the [MCP server](/ai/mcp).

Each agent also starts with a short description of the workspace, and you can add to it: see
[Agent Instructions](/ai/instructions).
