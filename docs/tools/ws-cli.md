---
description: "ws-cli is the Kloud Workspace command line: inspect the workspace and its logs, install features, share ports, manage secrets, seed content and templates, drive the editor, and serve assets and an MCP server."
see:
  - name: Features
    link: /tools/features
  - name: MCP Server
    link: /ai/mcp
  - name: Port Forwarding
    link: /editor/port-forwarding
  - name: Seed
    link: /settings/seed
  - name: Secrets
    link: /settings/secrets
  - name: GitHub Repository
    link: https://github.com/kloudkit/ws-cli
    target: _blank
---

# ws-cli

`ws-cli` groups the workspace's helper commands, to:

- Inspect the running workspace *(`info`, `show`)* and read its logs *(`logs`)*.
- Install [features](/tools/features) *(`feature`)*.
- Share and list the workspace's [ports](/editor/port-forwarding) *(`port`)*.
- Manage [secrets](/settings/secrets), [seed](/settings/seed) content and configuration templates
  *(`secrets`, `seed`, `template`)*.
- Drive the editor and the clipboard *(`editor`, `clip`)*.
- Serve local assets and an [MCP server](/ai/mcp) for AI agents *(`serve`)*.

The startup scripts call most of them, and all of them work in your terminal:

```sh
ws-cli info version --all
```

## The `ws` Shortcut

In an interactive workspace terminal, `ws` is a shortcut for `ws-cli`.
With no arguments, it changes to the workspace root *(`WS_SERVER_ROOT`, `/workspace` by default)*.

`ws` is a `zsh` function that exists only in interactive terminals, so scripts, `docker exec` and CI must call `ws-cli`.

A direct `docker exec` gets the image's `PATH` but not the workspace environment *(`/etc/workspace/env`)*.
That's enough for most commands, but a command that needs the rest, such as installing a feature, runs through
`bash -c`:

```sh
docker exec workspace bash -c 'ws-cli feature install rust'
```

## Commands

<!--@include: ../partials/commands.md -->
