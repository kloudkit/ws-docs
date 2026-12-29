---
description: "Configure Kloud Workspace with environment variables, pass them from an env file, and read secrets from mounted files."
see:
  - name: Editor Settings
    link: /editor/settings
  - name: Secrets
    link: /settings/secrets
---

# Configuration

![Dotenv logo](/icons/dotenv.svg){.doc-image}

Override nearly any Kloud Workspace default with an environment variable, and read secrets from mounted
files.
Drop-in directories under `~/.ws` add your own startup scripts *(`startup.d`, `session.d`)*, CA
certificates *(`ca.d`)*, extensions *(`extensions`)*, [features](/tools/features) *(`features.d`)*
and [seed](/settings/seed) files *(`seed.d`)*.

## Set Variables

Pass variables to the container with `-e`:

```sh
docker run \
  -e WS_METRICS_ENABLE=true \
  -e TZ=Europe/London \
  ghcr.io/kloudkit/workspace:v0.7.0
```

To keep them in a file, write one `NAME=value` per line, such as this `workspace.env`:

```ini
WS_METRICS_ENABLE=true
TZ=Europe/London
```

Then pass the file with `--env-file`:

```sh
docker run --env-file workspace.env ghcr.io/kloudkit/workspace:v0.7.0
```

Docker skips lines that start with `#` and keeps quotes as part of the value, so leave values
unquoted.

::: tip `WS_<GROUP>` Prefix Convention
Variables that are consumed **solely** by Kloud Workspace start with `WS_<GROUP>_`
followed by the name *(example: `WS_ZSH_PLUGINS`)*.

A variable that an underlying tool also reads keeps that tool's original name.
Those are listed under [Global Variables](#global-variables).
:::

::: tip Boolean Values
Set a boolean environment variable to `1` or `true` to turn it on, and to `0` or `false` to turn it off, in any case.
An empty value keeps the default.
Any other value, such as `yes` or `on`, is invalid.
Set on the container, it stops the workspace from starting and names the variable.
Set later, such as in a shell, the command or script that reads it fails.
:::

## Resolving Secret Values

These variables hold secrets, so each one can also be read from a file, and the same setting works
across Docker and Kubernetes without `_FILE` companion variables:

- <EnvVar group="auth" name="password" />
- <EnvVar group="auth" name="github_token" />
- <EnvVar group="auth" name="oidc_client_secret" />
- <EnvVar group="auth" name="oidc_cookie_secret" />
- <EnvVar group="cloudflared" name="tunnel_token" />
- <EnvVar group="secrets" name="master_key" />
- <EnvVar group="server" name="ssl_cert" />
- <EnvVar group="server" name="ssl_key" />

`ws-cli` resolves every variable from the first of these that applies:

1. **Literal value:** `WS_X=value`.
2. **`file:` prefix:** `WS_X=file:/path` reads the file.
   Only the variables above accept it; on any other variable, `file:` is an error.
3. **Deprecated name:** a [deprecated](#deprecated) name that is still accepted, with a warning.
4. **Mounted file:** for the variables above, a file mounted at
   `/run/secrets/workspace/<group>/<property>` while the variable is unset.
5. **Default:** the declared default, typically unset for a secret.

The editor reads its own secrets the same way, without the deprecated-name step.
Whether a file comes from `file:` or a mount, the editor trims surrounding whitespace and `ws-cli`
strips one trailing newline.

::: code-group

```sh [Literal Value]
docker run \
  -e WS_AUTH_PASSWORD=super_duper_secret \
  ghcr.io/kloudkit/workspace:v0.7.0
```

```sh [file: Prefix]
docker run \
  -e WS_AUTH_PASSWORD=file:/run/secrets/workspace/auth/password \
  -v ./password.txt:/run/secrets/workspace/auth/password:ro \
  ghcr.io/kloudkit/workspace:v0.7.0
```

```yaml [Kubernetes]
volumes:
  - name: workspace-secrets
    secret:
      secretName: workspace-secrets
      items:
        - key: password
          path: auth/password
containers:
  - name: workspace
    volumeMounts:
      - name: workspace-secrets
        mountPath: /run/secrets/workspace
        readOnly: true
```

:::

::: tip
To see where a value came from, run `ws-cli config show` with its dotted key, such as
`ws-cli config show server.port` for `WS_SERVER_PORT`.
The source reads `process` *(the environment)*, `file` *(a `file:` path)*, `mount`
*(the `/run/secrets/workspace` convention)*, `alias` *(a deprecated name)* or `declared`
*(the default)*.
Set the matching `WS_*` variable, not the dotted key, to change it.
In an editor terminal, the password, password hash, SSL key, OIDC secrets, GitHub token, tunnel
token and master key variables are already removed, so they show as unset unless a mounted file
supplies them.
The master key still resolves, from `mount`: startup copies it to
`/run/secrets/workspace/secrets/master_key` before removing the variable.
`WS_SERVER_SSL_CERT` is not removed.
:::

<!--@include: ../partials/environment-variables.md -->

## Deprecated

<!--@include: ../partials/deprecated-variables.md -->

## Global Variables

| ENV                   | Description                                                       | Read More |
| --------------------- | ----------------------------------------------------------------- | --------- |
| `EDITOR`              | Default terminal editor *(default: `code --wait --reuse-window`)* |           |
| `GIT_COMMITTER_NAME`  | Name to be used in `~/.gitconfig`                                 | [→][git]  |
| `GIT_COMMITTER_EMAIL` | Email to be used in `~/.gitconfig`                                | [→][git]  |
| `PAGER`               | Default terminal pager *(default: `less`)*                        |           |
| `TZ`                  | Define the timezone                                               |           |

[git]: /tools/git
