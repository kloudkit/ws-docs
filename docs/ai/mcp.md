---
description: "Serve Kloud Workspace's own tools to an AI agent over the Model Context Protocol with ws-cli serve mcp, read-only by default."
see:
  - name: AI Overview
    link: /ai/
  - name: Claude Code
    link: /ai/claude-code
  - name: ws-cli
    link: /tools/ws-cli
  - name: Configuration
    link: /settings/configuration
---

# MCP Server <Badge type="info" text="since v0.6.2" /> {#mcp-server}

![Model Context Protocol logo](/icons/mcp.svg){.doc-image width=160px}

`ws-cli serve mcp` serves the workspace's own tools to an AI agent: editor diagnostics, settings, logs,
features and templates.

It is a Model Context Protocol *(MCP)* server over stdio: the agent starts it and talks to it over
stdin and stdout.
No port is opened, so the server is not reachable over the network.

## Register the Server

Registration is manual.
Run the command for your agent in a workspace terminal:

::: code-group

```sh [Claude Code]
claude mcp add --scope user ws -- ws-cli serve mcp
```

```sh [Codex]
codex mcp add ws -- ws-cli serve mcp
```

:::

`--scope user` registers the server for every project.
Without it, Claude Code registers it only for the directory you run the command in.

Any other MCP client that can start a stdio command can use the same command, `ws-cli serve mcp`.

::: tip
Register `ws-cli`, not the `ws` shortcut.
`ws` exists only in interactive terminals, so an agent cannot start it.
:::

## Keep the Registration

Both agents save the registration under `/home/kloud`: Claude Code in `~/.claude.json`, Codex in
`~/.codex/config.toml`.
`/home/kloud` is lost when the container is recreated, apart from `~/.ws` when it is on a volume
*(see [Storage](/editor/storage))*.
Run the command again after a recreate, or [seed](/settings/seed) the registration so every new
container starts with it:

```yaml
version: v1

seeds:
  ~/.claude.json:
    op: merge
    force: true
    content: '{"mcpServers": {"ws": {"type": "stdio", "command": "ws-cli", "args": ["serve", "mcp"]}}}'
```

Add the entry to your seed manifest, `~/.ws/seed.d/.seed.yaml` by default, and keep `~/.ws` on a volume.

## Tools

Each tool runs one `ws-cli` command and returns its output.
A tool is named after its command path, joined with `_`: `ws-cli show env` is the tool `show_env`.

By default the server lists only tools that read:

<!--@include: ../partials/mcp-read-tools.md-->

`show_env` never returns the value of a secret setting: it shows `<redacted>` in its place.

The `editor_*` tools act on the browser editor, so they fail when the agent runs in an SSH session:
`ws-cli editor` is blocked over SSH.

## Allow Tools That Act on the Workspace

These tools change the workspace instead of reading it:

<!--@include: ../partials/mcp-write-tools.md-->

The server lists them only when this variable is `true`:

- <EnvVar group="ai" name="mcp_allow_write" />

```sh{2}
docker run \
  -e WS_AI_MCP_ALLOW_WRITE=true \
  ghcr.io/kloudkit/workspace:v0.6.2
```

The server reads its settings from its own environment, so you can also set a variable for one
registration instead of the whole container:

::: code-group

```sh [Claude Code]
claude mcp add --scope user ws -e WS_AI_MCP_ALLOW_WRITE=true -- ws-cli serve mcp
```

```sh [Codex]
codex mcp add ws --env WS_AI_MCP_ALLOW_WRITE=true -- ws-cli serve mcp
```

:::

## Narrow the Tool List

To serve fewer tools, name the ones to keep in this variable:

- <EnvVar group="ai" name="mcp_tools" />

Each entry is a group or a tool name from the tables above.
The default, `*`, serves every tool.

To serve the `info` and `editor` groups and the single tool `show_env`:

```sh{2}
docker run \
  -e WS_AI_MCP_TOOLS="info,show_env,editor" \
  ghcr.io/kloudkit/workspace:v0.6.2
```

An entry that names no group or tool is ignored with a warning.
Naming a tool that acts on the workspace does not allow it: `editor_open` is still listed only with
`WS_AI_MCP_ALLOW_WRITE`.

::: warning Not a Security Boundary
These two variables shape the list of tools an agent sees.
They do not restrict the agent: one with a terminal can already run `ws-cli` itself.
:::

## Server Output

The server writes a start banner and one line per tool call to stderr.
The banner reports the transport *(`stdio`)*, how many tools are served, whether access is read-only
or read and write, and any filter in effect.
Each line names the tool, its outcome and how long it took.
