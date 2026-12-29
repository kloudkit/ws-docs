---
description: "Serve Kloud Workspace's tools to AI agents over MCP: one shared server on 127.0.0.1, or one per agent."
see:
  - name: AI Overview
    link: /ai/
  - name: Claude Code
    link: /ai/claude-code
  - name: ws-cli
    link: /tools/ws-cli
  - name: Secrets
    link: /settings/secrets
  - name: Configuration
    link: /settings/configuration
---

# MCP Server <Badge type="info" text="since v0.6.2" /> {#mcp-server}

![Model Context Protocol logo](/icons/mcp.svg){.doc-image width=160px}

`ws-cli serve mcp` serves the workspace's own tools to an AI agent: editor diagnostics, settings, logs,
features and templates.

It is a Model Context Protocol *(MCP)* server, and it runs in one of two ways:

- **One shared server:** the workspace starts it at boot on `127.0.0.1`, and every agent connects to its
  URL with a bearer token.
- **One server per agent:** the agent starts its own copy with `--stdio` and talks to it over stdin and
  stdout.

## Run One Shared Server <Badge type="info" text="since v0.8.0" /> {#run-one-shared-server}

The shared server is off by default.
Turn it on with these variables:

- <EnvVar group="ai" name="mcp_enable" />
- <EnvVar group="ai" name="mcp_port" />

```sh{2}
docker run \
  -e WS_AI_MCP_ENABLE=true \
  ghcr.io/kloudkit/workspace:v0.7.0
```

The server listens on `http://127.0.0.1:7180/`, or on the port in `WS_AI_MCP_PORT`.

::: tip
Write the URL with `127.0.0.1`, not `localhost`.
The server listens on IPv4 only, and `localhost` can resolve to `::1`.
:::

The server runs as `kloud` and reads its settings when it starts.

### The Bearer Token {#the-bearer-token}

The shared server requires its token.
Agents send it as a bearer header:

```text
Authorization: Bearer <token>
```

A request without it gets `401`.
Set your own token with this variable, or leave it unset to have one generated:

- <EnvVar group="ai" name="mcp_token" />

The token comes from the first of these that is set:

1. `WS_AI_MCP_TOKEN` itself
1. A file named by `WS_AI_MCP_TOKEN=file:<path>`
1. The secret file `/run/secrets/workspace/ai/mcp_token` *(see [Secrets](/settings/secrets))*
1. A random token generated when the container starts

Startup writes the token to `/run/workspace/mcp-token`, owned by `kloud` with mode `0600`.
A generated token is new in every container.

The editor, its terminals and its extensions see the token as `WS_AI_MCP_TOKEN`.
Other shells, such as an SSH session, read it from the file:

```sh
export WS_AI_MCP_TOKEN="$(cat /run/workspace/mcp-token)"
```

A token may hold only `A-Z`, `a-z`, `0-9` and `.`, `_`, `~`, `+`, `/`, `-`, with optional `=` padding at
the end.
When the token holds any other character, or its file cannot be read, the server does not start and
the startup log shows a warning.

## Connect an Agent

When the shared server runs, startup registers it as `ws` with Claude Code, Codex, OpenCode and Copilot CLI.
Each agent reads the token from `WS_AI_MCP_TOKEN` when it starts, so no config file holds its value.

Startup writes these entries in every new container:

::: code-group

```json [Claude Code: ~/.claude.json]
{
  "mcpServers": {
    "ws": {
      "type": "http",
      "url": "http://127.0.0.1:7180/",
      "headers": {
        "Authorization": "Bearer ${WS_AI_MCP_TOKEN}"
      }
    }
  }
}
```

```toml [Codex: ~/.codex/config.toml]
# >>> ws >>>
[mcp_servers.ws]
url = "http://127.0.0.1:7180/"
bearer_token_env_var = "WS_AI_MCP_TOKEN"
# <<< ws <<<
```

```json [OpenCode: ~/.config/opencode/opencode.json]
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "ws": {
      "type": "remote",
      "url": "http://127.0.0.1:7180/",
      "headers": {
        "Authorization": "Bearer {env:WS_AI_MCP_TOKEN}"
      }
    }
  }
}
```

```json [Copilot CLI: ~/.copilot/mcp-config.json]
{
  "mcpServers": {
    "ws": {
      "type": "http",
      "url": "http://127.0.0.1:7180/",
      "headers": {
        "Authorization": "Bearer ${WS_AI_MCP_TOKEN}"
      },
      "tools": ["*"]
    }
  }
}
```

:::

The URL follows `WS_AI_MCP_PORT`.
Startup changes only the `ws` entry and keeps your own servers and settings.
Codex's entry sits in a marked block at the end of `~/.codex/config.toml`.

A file that does not parse is left alone, with a warning in the startup log.
So is a Codex config that already has its own `[mcp_servers.ws]` table: remove it to let startup write
the entry.

Set `WS_AI_SYNC_DISABLE` to stop the registration.
Startup then removes the `ws` entries it wrote earlier.

Start the agent where `WS_AI_MCP_TOKEN` is set.
Without it, Claude Code reports a missing variable, Codex skips the server and OpenCode reports that the
server needs authentication.

## Serve One Agent over Stdio

With `--stdio`, the agent starts its own copy of the server and talks to it over stdin and stdout.
It opens no port and needs no token, and it works whether or not the shared server runs.

Run the command for your agent in a workspace terminal:

::: code-group

```sh [Claude Code]
claude mcp add --scope user ws -- ws-cli serve mcp --stdio
```

```sh [Codex]
codex mcp add ws -- ws-cli serve mcp --stdio
```

:::

Any other MCP client that can start a stdio command can use the same command, `ws-cli serve mcp --stdio`.

Use stdio when the shared server is off.
When it runs, startup writes its own `ws` entry over a stdio one, except in Codex, where it leaves your
table and warns.

::: warning Add --stdio to an Older Registration
Before v0.8.0, `ws-cli serve mcp` served stdio by default.
It now starts an HTTP server, so an agent registered with `ws-cli serve mcp` no longer connects.
Register it again with `--stdio`, or connect it to the shared server.
:::

::: tip
Register `ws-cli`, not the `ws` shortcut.
`ws` exists only in interactive terminals, so an agent cannot start it.
:::

## Keep the Registration

Startup registers the shared server in every new container, but not a stdio registration.
Both agents save that under `/home/kloud`: Claude Code in `~/.claude.json`, Codex in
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
    content: '{"mcpServers": {"ws": {"type": "stdio", "command": "ws-cli", "args": ["serve", "mcp", "--stdio"]}}}'
```

Add the entry to your seed manifest, `~/.ws/seed.d/.seed.yaml` by default, and keep `~/.ws` on a volume.

## Tools

Each tool runs one `ws-cli` command and returns its output.
A tool is named after its command path, joined with `_`: `ws-cli config show` is the tool `config_show`.

By default the server lists only tools that read:

<!--@include: ../partials/mcp-read-tools.md-->

`config_show` never returns the value of a secret setting: it shows `<redacted>` in its place.
That includes `WS_AI_MCP_TOKEN`.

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
  ghcr.io/kloudkit/workspace:v0.7.0
```

A stdio server reads its settings from its own environment, so you can also set a variable for one
registration instead of the whole container:

::: code-group

```sh [Claude Code]
claude mcp add --scope user ws -e WS_AI_MCP_ALLOW_WRITE=true -- ws-cli serve mcp --stdio
```

```sh [Codex]
codex mcp add ws --env WS_AI_MCP_ALLOW_WRITE=true -- ws-cli serve mcp --stdio
```

:::

The shared server reads the container's settings, so it serves every agent the same tools.

## Narrow the Tool List

To serve fewer tools, name the ones to keep in this variable:

- <EnvVar group="ai" name="mcp_tools" />

Each entry is a group or a tool name from the tables above.
The default, `*`, serves every tool.

To serve the `info` and `editor` groups and the single tool `config_show`:

```sh{2}
docker run \
  -e WS_AI_MCP_TOOLS="info,config_show,editor" \
  ghcr.io/kloudkit/workspace:v0.7.0
```

An entry that names no group or tool is ignored with a warning.
Naming a tool that acts on the workspace does not allow it: `editor_open` is still listed only with
`WS_AI_MCP_ALLOW_WRITE`.

::: warning Not a Security Boundary
These two variables shape the list of tools an agent sees.
They do not restrict the agent: one with a terminal can already run `ws-cli` itself.
:::

## What Can Reach the Shared Server

The shared server listens on `127.0.0.1` only, so a request to the container's own address is refused.

- **The editor's proxy:** `/proxy/7180/` and `7180.<domain>` answer `502`.
- **Browsers:** a page on another site cannot run a tool: its request gets `403`.
- **The same network namespace:** every process that shares the container's network reaches the port:
  another user in the container, a sidecar in the same Kubernetes pod, a container started with
  `--network host` inside the workspace.
  Each needs the token.
- **The token file:** any process that runs as `kloud` can read `/run/workspace/mcp-token`, and that
  includes every agent and the commands it runs.

## Server Output

The server writes a start banner and one line per tool call.
The banner reports the transport, the URL for the shared server, how many tools are served, whether
access is read-only or read and write, and any filter in effect.
Each line names the tool, its outcome and how long it took.

The shared server also logs one line per HTTP request, and its output goes to its log file:

```sh
ws-cli logs --target mcp
```

A stdio server writes its output to stderr, which the agent shows or keeps in its own log.
