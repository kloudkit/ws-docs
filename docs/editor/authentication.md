---
description: "Turn on password or OIDC sign-in for Kloud Workspace, which requires no sign-in by default."
see:
  - name: Configuration
    link: /settings/configuration
  - name: Port Forwarding
    link: /editor/port-forwarding
  - name: Secrets
    link: /settings/secrets
  - name: TLS & Certificates
    link: /settings/tls
---

# Authentication

The workspace requires no sign-in by default, for use on a local machine or behind your own
authentication provider.
To require one, set a password or connect an OpenID Connect identity provider.

## Password Authentication

Set a password, or its Argon2 hash, with this variable when you deploy the workspace:

- <EnvVar group="auth" name="password" />

```sh{2}
docker run \
  -e WS_AUTH_PASSWORD=super_duper_secret \
  ghcr.io/kloudkit/workspace:v0.6.2
```

::: info
The password and OIDC secrets are removed from the editor's environment once it starts, so
editor terminals and extensions don't inherit them.

This is not isolation: startup scripts and `docker exec` shells still receive them, and any
process running as `kloud` can read the editor's original environment from `/proc`.
:::

### Creating a Hashed Password

Generate the hash with `ws-cli` in a terminal of any running workspace, replacing
`super_duper_secret` with your password:

```sh
$ echo -n super_duper_secret | ws-cli secrets generate login --raw
$argon2id$v=19$m=65536,t=3,p=4$mfRoKKtjdqmC0fE73vEEfQ$tHJBsv7PlXsUYt/BgOUooS+zUJZgZcd/+/tfAY2t6Q8
```

Then set it as `WS_AUTH_PASSWORD` on the next container, in single quotes so the shell leaves
its `$` signs alone.
A value that starts with `$argon2` is used as the hash; any other value is the plaintext password:

```sh{2}
docker run \
  -e WS_AUTH_PASSWORD='$argon2id$v=19$m=65536,t=3,p=4$mfRoKKtjdqmC0fE73vEEfQ$tHJBsv7PlXsUYt/BgOUooS+zUJZgZcd/+/tfAY2t6Q8' \
  ghcr.io/kloudkit/workspace:v0.6.2
```

### File-Based Passwords

Instead of passing passwords as environment variables, you can mount them as files
*(useful with Docker secrets or Kubernetes `Secret` projections)*.
Point the variable at the file with the `file:` prefix, or mount the file at the
convention path and leave the variable unset.

```sh{2-3}
docker run \
  -e WS_AUTH_PASSWORD=file:/run/secrets/workspace/auth/password \
  -v ./password.txt:/run/secrets/workspace/auth/password:ro \
  ghcr.io/kloudkit/workspace:v0.6.2
```

See [Resolving Secret Values](/settings/configuration#resolving-secret-values)
for the full resolution chain and Kubernetes example.

### Rate Limiting

Failed sign-ins are limited per client IP address: two per minute and twelve per hour in total.
While the limit is reached, every attempt is refused, even with the right password.
Behind a reverse proxy, every user shares the proxy's address and its limit.

### Password Sessions

A password session renews on every request, so it stays open while you work.
It ends `WS_AUTH_SESSION_TTL` after your last request or `WS_AUTH_SESSION_MAX_TTL` after you
signed in, whichever comes first, and the next page load asks for the password again.
An open editor closes its connection when the session ends and reconnects at once: it stays
connected while you have been working, and otherwise the page asks for the password again.
Over plain HTTP the extension host's own connection stays open until the page reloads.
Changing the password signs everyone out.

- <EnvVar group="auth" name="session_ttl" />
- <EnvVar group="auth" name="session_max_ttl" /> <Badge type="info" text="since v0.6.2" />

## OIDC Authentication <Badge type="info" text="since v0.4.0" />

To sign in with your identity provider *(Keycloak, Entra ID, Authentik, or any OpenID
Connect issuer)*, set `WS_AUTH_MODE=oidc`.
The editor then signs users in itself on `WS_SERVER_PORT`, the same port as password mode,
and checks every request except static assets and `/healthz`, forwarded ports included.
The one exception is a port you make [public](/editor/port-forwarding#public-ports) on its
subdomain.
The workspace refuses to start when a required setting is missing or a password is also set.
It also refuses to start when `WS_AUTH_MODE` is anything other than `password` or `oidc`.

- <EnvVar group="auth" name="mode" />
- <EnvVar group="auth" name="oidc_issuer" />
- <EnvVar group="auth" name="oidc_client_id" />
- <EnvVar group="auth" name="oidc_client_secret" />
- <EnvVar group="auth" name="oidc_allowed_emails" />

```sh{2-8}
docker run \
  -p 8080:8080 \
  -e WS_AUTH_MODE=oidc \
  -e WS_AUTH_OIDC_ISSUER=https://idp.example.com/realms/ws \
  -e WS_AUTH_OIDC_CLIENT_ID=workspace \
  -e WS_AUTH_OIDC_CLIENT_SECRET=file:/run/secrets/workspace/auth/oidc_client_secret \
  -v ./oidc_client_secret:/run/secrets/workspace/auth/oidc_client_secret:ro \
  -e WS_AUTH_OIDC_ALLOWED_EMAILS="alice@example.com *@team.example.com" \
  ghcr.io/kloudkit/workspace:v0.6.2
```

::: tip
Serve the workspace over HTTPS.
Behind a TLS terminator, forward `X-Forwarded-Proto: https` so the session cookie is marked
`Secure`, the editor gets its own [`__Host-` cookie](#forwarded-ports) and the callback URL
uses `https`.
:::

### Registering the Workspace

Register the workspace with your identity provider as a *confidential* client:

- Redirect URI: `https://<workspace-host>/oauth2/callback`, or behind a path prefix
  `https://<workspace-host>/<prefix>/oauth2/callback`.
- PKCE: allow `S256`.

The workspace requests the `openid email profile` scopes; `openid` is always added:

- <EnvVar group="auth" name="oidc_scopes" />

The issuer URL must resolve to the same host from your browser and from inside the
workspace container.
By default the callback is derived from the host users browse to.
To pin it, for example behind a proxy that rewrites the `Host` header, set one callback per
proxy domain.
Behind a proxy that strips a path prefix, set it with the prefix; each path must end in
`/oauth2/callback`:

- <EnvVar group="auth" name="oidc_redirect_url" />

### Restricting Access

Only the emails in `WS_AUTH_OIDC_ALLOWED_EMAILS` can sign in.
List exact addresses, or `*@domain` for everyone at a domain; matching ignores case.
The email comes from the ID token, or from the userinfo endpoint when the token has none.
`email_verified` is not checked, so allow only domains your identity provider controls.

A denied user sees an access-denied page with a *Sign in as a different user* button.
It signs them out, and ends their session at the identity provider too when the provider
advertises an `end_session_endpoint`.

![Access-denied page](/editor/authentication/oidc-denied.png){.doc-image-shadow}

### Forwarded Ports

When [subdomain access](/editor/port-forwarding#subdomain-access) is configured, the session
cookie is scoped to the domain in `WS_SERVER_PROXY_DOMAIN` *(`ws.example.com` for
`*.ws.example.com`)*.
Serve the editor on that domain or a subdomain of it, and a sign-in at the editor covers every
forwarded port too.
With several proxy domains, the most specific one that matches the host wins, and each domain
signs in on its own.
The same holds for password sign-in.

Over HTTPS, a sign-in at the editor also sets a `__Host-ws-server-session` cookie, which only
the editor's own host can set, and the editor accepts only that one.
A page on a forwarded port therefore cannot sign the editor in or out, and a sign-in at a
forwarded port does not sign in the editor.
Behind a TLS terminator the workspace knows the connection is HTTPS only from
`X-Forwarded-Proto: https`; without it, the editor works as over plain HTTP, where one sign-in
anywhere covers the editor and every port.
Editor sessions from before v0.6.2 do not carry it, so an editor served over HTTPS asks you to
sign in once more after the upgrade.

When `WS_AUTH_OIDC_REDIRECT_URL` puts the callback on another host of the same domain, such as
`https://ws.example.com/oauth2/callback` for an editor on `code.ws.example.com`, the callback
sends you back to the editor through `/__ws__/session` with a one-time link.
The link works once, within a minute, and only in the browser that started the sign-in; any
other use shows an error page with a *Try again* button.

:::: warning
::: v-pre
A templated domain widens that scope: `{{port}}-ws.example.com` shares the session with
every site under `example.com`.
Prefer a dedicated subdomain such as `*.ws.example.com`.
:::
::::

### Sessions

A session lasts `WS_AUTH_SESSION_TTL` from sign-in and is not extended while you work.
When it ends, the next page load signs you in again, without a prompt while your identity
provider session is still open.
An open editor closes its connection at the same moment and signs in again when it reloads.
Over plain HTTP the extension host's own connection stays open until the page reloads.

- <EnvVar group="auth" name="session_ttl" />

The cookie secret is generated once and stored in `~/.ws/state`, so sessions survive
restarts; set it explicitly when you redeploy without that volume or run several replicas:

- <EnvVar group="auth" name="oidc_cookie_secret" />

Removing an email from `WS_AUTH_OIDC_ALLOWED_EMAILS` ends that user's session once the
workspace restarts.
To sign everyone out, change the cookie secret.

## Signing Out

::: warning
Sign out when you are done working, as a password session stays open for up to
`WS_AUTH_SESSION_MAX_TTL` *(seven days)* while the editor is in use.
:::

Click the account entry at the right end of the status bar, pick
`Sign out of Kloud Workspace` in the application menu, or run it from the Command Palette.
With OIDC the status bar entry shows your email; with a password it reads `Sign out`.
Either way you confirm before the session ends.

![Sign out animation](/editor/authentication/authentication.gif){.doc-image-shadow}

The status bar entry, the menu item and the command are only shown when a sign-out URL is known.
It is derived from the active authentication mode and needs no configuration, but can be
overridden:

- <EnvVar group="editor" name="logout_url" />

### Sign-Out Requests <Badge type="info" text="since v0.6.2" />

Sign-out answers only the workspace's own pages and a URL opened directly, such as typed,
bookmarked or from another app, so another site or a forwarded port cannot sign you out with an
image, a script or a link.
Browsers send the details this check reads over HTTPS only, so over plain HTTP, and for clients
such as `curl`, any request to `/logout` signs out.

::: info Upgrading
Before v0.6.2, a sign-out link on another site, a portal or a sibling host of the workspace
signed you out; it is now refused.
Sign out from the workspace itself, or open the `/logout` URL directly.
:::

### Signing Out with OIDC <Badge type="info" text="since v0.5.3" />

With OIDC, signing out also ends your session at the identity provider when it advertises an
`end_session_endpoint`, and you land on its signed-out page.
Without one, only the workspace session ends, and the next visit may sign you straight back
in.

## Upgrading from the Auth Proxy

Before v0.6.0, OIDC sign-in ran through a separate proxy on port `38080`; since v0.6.0 the
editor signs OIDC users in itself, on `WS_SERVER_PORT`.

- Publish `8080` instead; `WS_SERVER_AUTH_PROXY_PORT` and `WS_LOGGING_AUTH_PROXY_FILE` are gone,
  and so is `ws-cli logs --target auth_proxy`.
- Set `WS_AUTH_OIDC_ALLOWED_EMAILS`: the workspace refuses to start without it, or with
  `WS_AUTH_OIDC_ALLOWED_GROUPS` set.
- A session now lasts `WS_AUTH_SESSION_TTL` *(one day)* from sign-in, not seven days.
- `WS_AUTH_OIDC_FORBIDDEN_MESSAGE` and `WS_AUTH_OIDC_SESSION_REFRESH` are gone.
