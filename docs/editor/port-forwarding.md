---
description: "Open web servers running in Kloud Workspace from your browser, on a subpath of the workspace address or a subdomain per port."
see:
  - name: Authentication
    link: /editor/authentication
  - name: ws-cli
    link: /tools/ws-cli
  - name: TLS & Certificates
    link: /settings/tls
---

# Port Forwarding

Open the web servers you run in the workspace from your browser, through the workspace's own
address.
Ports opened inside the container are not reachable from outside it by default, because of
Docker's network isolation.
The workspace detects them and makes them reachable through its built-in proxy, and a
notification in the bottom-right corner links to each published service.
The Ports view lists every forwarded port with its address, process and visibility:

![Ports view with a private and a public port](/editor/port-forwarding/ports-view.png){.doc-image-shadow}

Both access methods sit behind the workspace login: a forwarded port requires the same sign-in as
the editor, and the workspace's own session cookies are removed before a request reaches
your app.
The workspace also drops any session cookie your app sends back in a response.
The one exception is a port you [make public](#public-ports) on its subdomain.

The proxy reaches only a server that listens on the workspace's own address.
A server bound to `127.0.0.1` alone stays private to the workspace, so start a dev server on
`0.0.0.0` instead:

```sh
npx vite --host 0.0.0.0
```

## Subpath Access

Subpath access is enabled by default: every published port is available at `/proxy/<port>/`.

For example, if your Kloud Workspace is published at `127.0.0.1:8080` and you run `pyserver`
in the terminal *(the oh-my-zsh `python` plugin's alias for `python3 -m http.server`, on port
`8000`)*, you can access the server at `http://127.0.0.1:8080/proxy/8000/`.

`/proxy/<port>/` strips its prefix, so your app receives `/` for `/proxy/8000/`.
When your app redirects to a path that starts with `/`, the workspace puts the prefix back on it.

An app that builds its links from a base path needs the prefix instead.
`/absproxy/<port>/` forwards the full path, so your app receives `/absproxy/8000/` and must be
configured to serve under it.

## Subdomain Access

Set the domain *(and subdomain)* structure with this variable:

- <EnvVar group="server" name="proxy_domain" />

```sh{2}
docker run \
  -e WS_SERVER_PROXY_DOMAIN=ws.example.com \
  ghcr.io/kloudkit/workspace:v0.6.2
```

In the configuration above, if your Kloud Workspace is hosted at `ws.example.com` and you run
`pyserver` *(port `8000`)*, you can access the server at `8000.ws.example.com`.
This assumes the workspace answers on port 80 or 443; otherwise add its port
*(`8000.ws.example.com:8080`)*.

Subdomain access needs a *DNS* entry for each port you want to access, or one wildcard entry
*(`*.<domain>`)* that covers all ports.
If adding DNS entries is not possible, use the [local DNS](#local-dns) workaround on your own
machine.

A leading `*.` is ignored, so `WS_SERVER_PROXY_DOMAIN=*.ws.example.com` behaves the same as
`ws.example.com`.

### Multiple Domains <Badge type="info" text="since v0.0.22" />

You can provide multiple proxy domains by passing a space-delimited list:

```sh{2}
docker run \
  -e WS_SERVER_PROXY_DOMAIN="ws.example.com local.ws.example.com" \
  ghcr.io/kloudkit/workspace:v0.6.2
```

With the configuration above, services are available on both domains: `*.ws.example.com`
and `*.local.ws.example.com`.

### Custom Subdomain Pattern

:::: info
::: v-pre
Each domain is prefixed with `{{port}}.` by default.
To place the port elsewhere, include a `{{port}}` placeholder in the domain:
:::
::::

```sh{2}
docker run \
  -e WS_SERVER_PROXY_DOMAIN="{{port}}-project.ws.example.com ws.example.com" \
  ghcr.io/kloudkit/workspace:v0.6.2
```

With the configuration above, port `8000` is available at both `8000-project.ws.example.com`
and `8000.ws.example.com`.

### Behind a Reverse Proxy

Subdomain access reads the port from the host the browser asked for, so a reverse proxy must pass
that host on.
The workspace reads it from `Forwarded: host=`, then `X-Forwarded-Host`, then `Host`; forward at
least one of them unchanged.

A proxy that terminates TLS must also send `X-Forwarded-Proto: https`.
Without it the workspace treats the connection as plain HTTP: the session cookie is not marked
`Secure` and the editor gets no `__Host-` cookie
*(see [Forwarded Ports](/editor/authentication#forwarded-ports))*.

### Requests Between Ports

The workspace refuses with `403` a request that a page on any port's subdomain sends to the
editor, `/proxy/<port>/` or `/absproxy/<port>/`, whether or not any port is public.
It also refuses a request with a malformed `Origin` on any method, and a request other than
`GET` or `HEAD` whose `Origin` is `null`, such as a form posted from a sandboxed frame.
Both hold with or without a proxy domain.
A port's page can still call another private port on that port's subdomain; a public port's
page cannot *(see [Public Ports](#public-ports))*.

::: info Upgrading
Before v0.6.2 a page on one port could call the editor or another port through
`/proxy/<port>/`.
Call the other port on its subdomain instead.
:::

## Public Ports <Badge type="info" text="since v0.6.2" /> {#public-ports}

Make a port public to show a page, a container or a dev server to someone without a workspace
account.
A public port answers on its subdomain without the sign-in for as long as you keep it public.
Its websockets do not end with a session; they close when the port stops being public.

Allow public ports and set a proxy domain:

- <EnvVar group="server" name="proxy_allow_public" />
- <EnvVar group="server" name="proxy_domain" />

```sh{2-3}
docker run \
  -e WS_SERVER_PROXY_ALLOW_PUBLIC=true \
  -e WS_SERVER_PROXY_DOMAIN=ws.example.com \
  ghcr.io/kloudkit/workspace:v0.6.2
```

Then share the port from the terminal:

```sh
ws-cli port share 8000
```

The command prints the public URLs *(`https://8000.ws.example.com`)* and keeps the port public
while it runs.
Press `Ctrl+C` to make the port private again, or run `ws-cli port unshare 8000` from any
terminal.

![Sharing port 8000 until Ctrl+C](/editor/port-forwarding/port-share.gif)

To serve the current folder and share it in one step, run `ws-cli serve current --share`.
While it is shared, dotfiles, folders without an `index.html` and links that leave the folder
answer `404`.

To let in only the people you give the link to, add `--token`:

```sh
ws-cli serve current --share --token
```

The command generates a token and prints each URL with `?token=` on the end.
Opening that URL in a browser sets a session cookie and drops the token from the address, so
the rest of the site loads.
A request without the token, the cookie or an `Authorization: Bearer <token>` header gets `401`.
`--token` also works without `--share` and on `ws-cli serve metrics`.

To choose the token yourself, pass `--token=file:<path>` and the command reads it from the file.
`--token=<value>` works too, but every user in the container can read it in `/proc`, so prefer
`file:`.
The printed URLs then carry no token, so add `?token=<token>` to the link you share or send the
header.

In the editor, right-click a port in the **Ports** view and pick **Port Visibility** >
**Public**.
A port you make public there stays public until you set it back to **Private**, close the port
or run `ws-cli port unshare`.
It also goes private about a minute after its editor window disconnects, for example when you
close it, unless the window reconnects first.
The **Ports** view and `ws-cli` share one list: each shows every public port and can make any
of them private.

`ws-cli port list` shows the listening ports, which are public, their URLs and their state in
the **Ports** view.
`ws-cli port clear` closes the ports in the **Ports** view whose process has exited.

Every port is private again when the workspace restarts.
The workspace never shares its own port, and public ports log each change in the workspace
logs.
If sign-in is off, every port is already open, and `ws-cli port share` says so.

A public page shares a site with the editor and your other ports, so the workspace guards them
from it:

- The editor and the workspace's own pages refuse to load inside a frame on any other page.
- Your app answers its own `/manifest.json` and `/favicon.ico` on its subdomain while it is
  public, instead of the workspace's.
- Its requests to the editor and the path routes are refused, as for every port
  *(see [Requests Between Ports](#requests-between-ports))*.
- Its requests to a private port's subdomain are refused with `403` too.
  A request to another public port reaches that port, as any visitor's would.
- Over HTTPS, a public page cannot sign you out
  *(see [Sign-Out Requests](/editor/authentication#sign-out-requests))*.
- A page can still load a URL on another port with `GET` and no `Origin`, for example as an
  image or a link, though it cannot read the answer.
  Don't run an app that changes something on a plain `GET` while other ports are public.
- Script on a port's page can still set a session cookie for the shared domain, and the other
  ports' subdomains accept it.
  Over HTTPS the editor ignores it *(see [Forwarded Ports](/editor/authentication#forwarded-ports))*;
  over plain HTTP the editor accepts it too, so serve the workspace over HTTPS before you make
  ports public.

::: warning Only Subdomains Can Be Public
`/proxy/<port>/` and `/absproxy/<port>/` always need the sign-in.
A page served on a subpath runs on the editor's own origin, so a visitor's page could act on
the editor as you.
Share a port on its subdomain instead, where it runs on an origin of its own.
:::

## Local DNS

If you cannot modify a DNS server, define *hostname-to-IP* mappings on your local machine in
`/etc/hosts` on Linux or `C:\Windows\System32\drivers\etc\hosts` on Windows.
This method is useful for testing or development environments.

::: warning
This configuration only affects your local machine and does not impact external DNS
servers.

Avoid using this method in production environments.
:::

To map a domain name to your local machine *(IP: 127.0.0.1)*:

1. Open `/etc/hosts` for editing.

2. Add a new entry at the end of the file.
    For example, for subdomain access to port `8000`:

    ```plaintext
    127.0.0.1    8000.ws.test
    ```

    If you use multiple domains, add one line per domain:

    ```plaintext
    127.0.0.1    8000.ws.test
    127.0.0.1    8000.local.ws.test
    ```

3. Verify the configuration by running `ping 8000.ws.test` in the terminal.
    The output should show the IP `127.0.0.1`.

::: tip
Avoid TLDs like `.dev` or `.new`, as they require an SSL certificate.
:::

Two limits apply to this workaround:

- `/etc/hosts` does not support wildcard records *(such as `*.ws.test`)*.
  Repeat the process for each port you intend to expose.
- `/etc/hosts` maps names to IPs only, not ports.
  If Kloud Workspace is published on a port other than `80` or `443`, include it in the
  URL *(e.g., `8000.ws.test:8080`)*.
