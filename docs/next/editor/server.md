---
description: "How Kloud Workspace serves VS Code in the browser: one ws-server process that signs you in, routes each request and runs the editor in-process."
see:
  - name: Authentication
    link: /editor/authentication
  - name: Port Forwarding
    link: /editor/port-forwarding
  - name: TLS & Certificates
    link: /settings/tls
  - name: Editor Settings
    link: /editor/settings
---

# Editor Server

Learn what answers when you open the workspace in your browser, so you can deploy, front and troubleshoot it.
The editor is VS Code, built from source with a small set of changes and served by `ws-server`, a single
Node.js process that listens on one port.
`ws-server` handles sign-in, forwarded ports and its own static assets, and hands every other request to VS Code,
which runs inside the same process.

## Reach the Editor

Publish the server's port and open it in your browser:

```sh
docker run -p 127.0.0.1:8080:8080 ghcr.io/kloudkit/workspace:v0.6.2
```

Open `http://localhost:8080`.
The container log shows the address the server is listening on:

```text
[2026-12-15T07:29:00.000Z] info  ws-server listening on http://0.0.0.0:8080
```

To check that the server is up, from a probe, a load balancer or a script, request `/healthz`:

```sh
curl -fsS http://localhost:8080/healthz
```

```json
{"status":"ok"}
```

`/healthz` never asks for sign-in, so you can point a health check at it whatever the authentication mode.

## Change the Address

Set the listen address, the port and the folder the editor opens when you start the container:

- <EnvVar group="server" name="host" />
- <EnvVar group="server" name="port" />
- <EnvVar group="server" name="root" />

```sh{2,3}
docker run \
  -e WS_SERVER_PORT=9000 \
  -p 127.0.0.1:9000:9000 \
  ghcr.io/kloudkit/workspace:v0.6.2
```

The server listens on `0.0.0.0` by default, so a port Docker publishes reaches it.
An invalid host or port stops the server at startup with the offending value in the log.

The editor opens `/workspace` by default *(see [Storage](/editor/storage))*.

## How a Request Is Served

Every request and WebSocket connection arrives on the one port, and the server routes it in this order:

| Request                                                     | Answered by                       | Sign-in |
| ----------------------------------------------------------- | --------------------------------- | ------- |
| A [public port](/editor/port-forwarding#public-ports)'s subdomain | The app on that port        | No      |
| `/healthz`, `/manifest.json`, `/favicon.ico`, `/__ws__/*`   | The server's own static assets    | No      |
| `/login`, `/logout`, `/oauth2/*`                            | The server's sign-in pages        | No      |
| `/proxy/<port>/`, `/absproxy/<port>/`, `<port>.<domain>`    | The app on that forwarded port    | Yes     |
| Anything else                                               | VS Code                           | Yes     |

::: info
The paths in the second row are reserved on every address that needs sign-in, port subdomains included.
Don't serve your own app on them, or on a path under `/__ws__/`: the server answers instead of your app.
:::

The server is the only gate: nothing sits in front of it inside the container.
A request without a valid session is redirected to the sign-in page, and a WebSocket without one is closed.
With no password and no OIDC configured, which is the default, every request reaches the editor
*(see [Authentication](/editor/authentication))*.

Before a request reaches VS Code or a forwarded port, the server also:

- Refuses requests from a forwarded port's origin with a `403`, and closes such WebSockets, so a page served
  on a port cannot drive the editor as you.
- Removes the workspace's session cookies from requests to a forwarded port, and drops any session cookie
  the app sends back.
- Renews your session while you use the editor.

Pages the server answers itself only allow being framed by the workspace's own origin.

## Inside the Process

VS Code's own server is loaded as a module inside `ws-server` rather than started as a second process
behind a proxy.
Requests that pass the gate go straight to it, without a second network hop or a second listening port.
VS Code's per-connection token is turned off, since the server's sign-in already guards every request.

The editor and its server ship under `/usr/lib/workspace`:

| Path                                 | Contents                                                        |
| ------------------------------------ | --------------------------------------------------------------- |
| `/usr/lib/workspace/bin/ws-server`   | The launcher the container starts                               |
| `/usr/lib/workspace/server/`         | The server and its web assets: sign-in pages, fonts and icons   |
| `/usr/lib/workspace/vscode/`         | VS Code, with the Node.js runtime it was built for              |

The server reads its configuration from environment variables and takes no command-line flags.
It removes password, key and OIDC secret variables from its environment once it has read them,
so the terminals and extensions it starts never inherit them.

## Files on Disk

The server keeps its data in `~/.local/share/ws-server`, or in `$XDG_DATA_HOME/ws-server` when that variable
holds an absolute path:

| Path           | Holds                                                                                   |
| -------------- | --------------------------------------------------------------------------------------- |
| `User/`        | Your [user settings](/editor/settings#user-settings), keybindings and editor state      |
| `extensions/`  | Your installed [extensions](/editor/extensions)                                         |
| `logs/`        | The editor's logs                                                                       |
| `session.sock` | The socket `ws-cli` uses to reach your open editor windows                              |

Mount a volume on this folder to keep your settings and extensions when the container is recreated
*(see [Storage](/editor/storage))*.

## HTTPS

The server speaks plain HTTP unless you give it a certificate, because a reverse proxy or a tunnel in front
of the workspace usually terminates TLS.
To have the server terminate TLS itself, set a certificate and key, or a key alone for a self-signed
certificate *(see [TLS & Certificates](/settings/tls#https-tls-termination))*.

Serve the editor over HTTPS, or open it on `localhost`, whenever you can.
Browsers withhold the clipboard, webviews and app install from plain-HTTP pages on any other host,
and the editor shows a notification explaining this when it detects that case.

## What Differs From Stock VS Code

The editor is VS Code's own web build, with these changes for a self-hosted workspace:

| Area            | Change                                                                                       |
| --------------- | -------------------------------------------------------------------------------------------- |
| Extensions      | Installs from [Open VSX](/editor/extensions) instead of the Visual Studio Marketplace        |
| Telemetry       | Off, and cannot be turned back on through settings                                           |
| Settings        | Stored on the server, not in browser storage, so they follow you to any browser              |
| Workspace trust | Off: every folder opens trusted                                                              |
| Webviews        | Served from the workspace's own origin, with no external CDN                                 |
| Branding        | Named Kloud Workspace, while extensions and debuggers still detect Visual Studio Code        |
| About dialog    | Shows the workspace version beside the VS Code version                                       |
| Sign out        | A `Sign out` command and status bar entry when sign-in is on                                 |
| Ports view      | Opens forwarded ports through the [workspace proxy](/editor/port-forwarding)                 |
| Terminal links  | Clicked file paths open in the editor from every terminal                                    |
| File transfers  | Download and upload can be [turned off](/editor/settings#file-transfers)                     |
| Share menu      | No `Copy vscode.dev Link` entries, which would point at another editor                       |
| `ws-cli editor` | Opens files, terminals, notifications and downloads in your browser window from a terminal   |

The editor shows its interface in English only.
A language pack installs from Open VSX but does not change the display language.

::: info
`ws-server` is built per workspace release from a pinned VS Code version.
The About dialog and the `vscode_version` label on the [`workspace_info` metric](/editor/metrics) report it.
:::
