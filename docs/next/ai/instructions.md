---
description: "Kloud Workspace tells each AI agent where it runs, what survives a recreate and how to install tools, and you can add your own instructions."
see:
  - name: AI Overview
    link: /ai/
  - name: MCP Server
    link: /ai/mcp
  - name: Claude Code
    link: /ai/claude-code
  - name: Storage
    link: /editor/storage
  - name: Configuration
    link: /settings/configuration
---

# Agent Instructions <Badge type="info" text="since v0.8.0" /> {#agent-instructions}

![AI](/icons/ai.svg){.doc-image width=160px}

Every AI agent starts with a short description of the workspace it runs in, so it does not have to guess.

When a new container starts, the workspace writes that text at the top of each agent's own instructions
file:

| Agent       | File                                 |
| ----------- | ------------------------------------ |
| Claude Code | `~/.claude/CLAUDE.md`                |
| Codex       | `~/.codex/AGENTS.md`                 |
| Copilot CLI | `~/.copilot/copilot-instructions.md` |
| OpenCode    | `~/.config/opencode/AGENTS.md`       |

All four files are written, even for an agent that is not installed.

## Add Your Own Instructions

Set `WS_AI_INSTRUCTIONS` to text that every agent should follow.
It comes after the workspace's own text:

```sh{2}
docker run \
  -e WS_AI_INSTRUCTIONS="Run the tests before every commit." \
  ghcr.io/kloudkit/workspace:v0.7.0
```

For longer text, point the variable at a file inside the container:

```sh{2,3}
docker run \
  -v "$PWD/instructions.md:/instructions.md:ro" \
  -e WS_AI_INSTRUCTIONS=file:/instructions.md \
  ghcr.io/kloudkit/workspace:v0.7.0
```

To give one agent its own instructions, write them in that agent's file, outside the workspace's block.
The workspace never changes text outside its block.
Those files are lost when the container is recreated, so [seed](/settings/seed) them to keep them.

## What Agents Are Told

The text sits between two markers.
In a container with one volume and a proxy domain, it looks like this:

```md
<!-- >>> ws >>> -->
You are in a Docker container: Debian GNU/Linux 13 (trixie), x86_64.
It is not the user's computer: `localhost`, paths and volumes are the container's own, and its IP is 172.17.0.2.

- **`ws-cli`:** inspects this workspace with `info`, `config`, `logs` and `port list`.
- **Install:** check `ws-cli feature list` first, then use `sudo apt`, `uv tool` or `npm -g`.
- **Persistent.** Everything else is lost on recreate, including installs and the rest of `~`:
  - `/workspace`: the user's projects
- **Web servers:** bind to `0.0.0.0`; the user opens them at `<port>.example.com`.
- **Not here:** systemd, a display or a browser.
- **Never** read `/run/secrets`, turn off TLS checks, use port 8080 or run `pkill -f node`;
  the last two break the user's editor.
<!-- <<< ws <<< -->
```

Some lines appear only when they apply:

- **CPU and memory limits:** when the container has them.
- **MCP server:** when `WS_AI_MCP_ENABLE` turns on the [shared server](/ai/mcp#run-one-shared-server).
- **Web servers:** when `WS_SERVER_PROXY_DOMAIN` names at least one domain.
- **Docker:** when a Docker daemon runs inside the container or is connected to it.

With no volume mounted, the text says that nothing is persistent.
Without `sudo`, it leaves out `apt`.

The text is written once per container.
Restarting a container does not update it.

## Replace the Workspace's Text

To write the whole text yourself, set `WS_AI_INSTRUCTIONS_OVERRIDE`:

```sh{2}
docker run \
  -e WS_AI_INSTRUCTIONS_OVERRIDE='You are in a ${ws_container}. Its IP is ${ws_ip}.' \
  ghcr.io/kloudkit/workspace:v0.7.0
```

It also accepts `file:<path>`, and `WS_AI_INSTRUCTIONS` still follows it.

Your text can use the placeholders of the default template, `/etc/workspace/ai/AGENTS.md`:

| Placeholder        | Becomes                                                 |
| ------------------ | ------------------------------------------------------- |
| `${ws_container}`  | `Docker container`, `Kubernetes pod` or `container`     |
| `${ws_docker}`     | The Docker line                                         |
| `${ws_installers}` | The install commands that work here                     |
| `${ws_ip}`         | The container's IP address                              |
| `${ws_limits}`     | The CPU and memory limits, after a leading comma        |
| `${ws_mcp}`        | The MCP server line                                     |
| `${ws_persistent}` | The list of volumes, or that nothing is persistent      |
| `${ws_port}`       | The editor's port                                       |
| `${ws_system}`     | The operating system and architecture                   |
| `${ws_web}`        | The web servers line                                    |

A placeholder alone on its line removes the line when it has no value.
Anything else that looks like a variable, such as `${HOME}`, stays as you wrote it.

In a shell, keep the single quotes: double quotes make the shell replace the placeholders first.

## Turn It Off

To keep the workspace's text out of the agents' files:

```sh{2}
docker run \
  -e WS_AI_SYNC_DISABLE=true \
  ghcr.io/kloudkit/workspace:v0.7.0
```

`WS_AI_INSTRUCTIONS` and `WS_AI_INSTRUCTIONS_OVERRIDE` then have no effect.
A block that is already in one of the files, such as a seeded one, is removed, and your own text stays.

## When a File Is Left Alone

Startup logs a warning and continues in these cases:

- **A setting names a file it cannot read:** none of the four files change.
- **A file has a broken block**, such as a start marker with no end marker: only that file is skipped.
- **A file cannot be read or written:** only that file is skipped.

::: info OpenCode and CLAUDE.md
OpenCode reads `~/.claude/CLAUDE.md` only when `~/.config/opencode/AGENTS.md` does not exist.
The workspace creates that file, so put your global OpenCode instructions there.
:::
