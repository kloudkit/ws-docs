---
description: "Opt-in features let you install and configure extra packages and tooling in Kloud Workspace on demand, keeping the base image lean."
see:
  - name: Feature Store
    link: /tools/feature-store
  - name: ws-cli
    link: /tools/ws-cli
  - name: Storage
    link: /editor/storage
  - name: Ansible
    link: /tools/ansible
  - name: APT
    link: /tools/apt
---

# Features

Features add optional tools to the workspace when you need them, so the base image stays lean.
Each feature is an *Ansible playbook* that `ws-cli` runs to install and configure the tool.

## Install a Feature

Install a feature when a container first starts, or by hand in a running workspace.

### Install at Boot

When a container first starts, Kloud Workspace installs the *features* listed in:

- <EnvVar group="features" name="additional" />

```sh{2}
docker run \
  -e WS_FEATURES_ADDITIONAL="dotnet jupyter" \
  ghcr.io/kloudkit/workspace:v0.6.2
```

### Manual Installation

To install a feature by hand, run `ws-cli feature install`:

```sh
ws-cli feature install php
```

A feature installs into the container, not into a persistent volume, so a recreated container no longer
has it.
List the features you always need in `WS_FEATURES_ADDITIONAL` to install them on every new
container.

### Where Features Come From

Most features install their tools as conda packages with [pixi](https://pixi.sh).
The pixi step runs as `kloud` with no `sudo`; completions and VS Code extensions still need it, so
only `gh`, `glab`, `rclone`, `sops`, `gcloud` and `dotnet` install fully without `sudo`.
Each feature gets its own environment under `~/.local/pixi/envs`, and its commands are linked into
`~/.local/pixi/bin`, which is on the `PATH`.
The packages come from the [feature stores](/tools/feature-store#point-the-workspace-at-it) in
`WS_FEATURES_STORES`, or from the public `conda-forge` channel when none is set.
A feature whose environment already exists skips the install, so its tools keep working while a store
is down.

A version line the channels do not carry fails the install with a message that names the package
and the channels *(e.g. `dotnet 8.0.*`)*.
At boot, a failed `WS_FEATURES_ADDITIONAL` install stops the startup when
[`WS_STARTUP_FAIL_ON_ERROR`](/settings/autoload-scripts#when-a-script-fails) is set.

npm and pip features, `tshark` and `additional-apt` install from the internet, store or not.

### Features from the Stores

A store can carry features the image does not ship, each as a `ws-feature-<name>` package that holds
its playbook.
When no local playbook has the name, `ws-cli feature install` installs the package from the stores
and runs the playbook inside it:

```sh
ws-cli feature install my-tool
```

A local playbook, built-in or in `~/.ws/features.d`, always wins over a store package, and `--root`
searches only its own directory.
Features install from a store package only when `WS_FEATURES_STORES` is set.

## Find a Feature

`ws-cli` lists the features you can install and the options each one takes:

```sh
ws-cli feature list
ws-cli feature info dotnet
```

- **`feature list`:** every feature by name, marking your own and overridden playbooks.
- **`feature info <name>`:** the feature's description and its options with their defaults, skip options included.
- **`feature store`:** each configured [feature store](/tools/feature-store) and whether it answers.

Add `--store` to `feature list` or `feature info` to include the features only the stores carry,
tagged `store`:

```sh
ws-cli feature list --store
ws-cli feature info my-tool --store
```

When the stores cannot be read, `feature list --store` warns and still lists the local features.

The built-in playbooks are in the `/usr/share/workspace/features.d` directory.

## Optional Variables

Some playbooks accept options, and `ws-cli feature info` lists each one with its default:

```text
  Options
  version  10.0
```

Pass a different value with the `--opt` flag *(equivalent to Ansible's `--extra-vars`)*, zero or more times:

```sh
ws-cli feature install dotnet --opt version=11.0
```

### Skipping Sections

Beyond the core tool, a playbook may also install VS Code extensions, configure shell completion, or
enable a vendor APT repository.
Skip any of these with the matching flag; the tool itself still installs:

```sh
ws-cli feature install bun --skip-extensions
```

| Flag                | Skips                            |
| ------------------- | -------------------------------- |
| `--skip-extensions` | VS Code extension installs       |
| `--skip-completion` | Shell completion setup           |
| `--skip-repository` | Vendor APT repository enablement |

`ws-cli feature info` lists the sections a feature has as `skip_*` options, each `false` by default.
Passing `--opt skip_extensions=true` does the same as `--skip-extensions`.

::: warning

`--skip-repository` applies only to `php` with no [feature store](/tools/feature-store) set, the one
install that still enables a vendor APT repository.

Use it only when the PHP packages are already present or reachable through another APT source.

:::

### Options at Boot

At boot, pass options through the per-feature `WS_FEATURES_<NAME>_OPTS` variable.
`<NAME>` is the feature name in upper case, with `-` replaced by `_` *(`image-extras` reads
`WS_FEATURES_IMAGE_EXTRAS_OPTS`)*.
It holds one or more `key=value` pairs joined with `;`, and each pair becomes one `--opt`.
A skip flag becomes `skip_<section>=true`:

```sh{2,3}
docker run \
  -e WS_FEATURES_DOTNET_OPTS="version=11.0" \
  -e WS_FEATURES_CPP_OPTS="version=15;skip_extensions=true" \
  -e WS_FEATURES_ADDITIONAL="dotnet cpp" \
  ghcr.io/kloudkit/workspace:v0.6.2
```

## Custom Features

Save your own playbooks under `~/.ws/features.d/` and install them by name, exactly like the
built-in features, with no `--root` needed.

The directory is searched alongside the built-in features; if a name exists in both, your copy wins,
so you can override a shipped feature by dropping a same-named playbook there.

Scaffold a starting playbook with `ws-cli feature new` and redirect it into place.
Keep `hosts: workspace` and `gather_facts: false` unchanged, then extend the
`tasks:` block.
Declare the options your playbook accepts under `vars:`, and `ws-cli feature info` lists each one with its default.
A variable whose name starts with `_` stays internal: `feature info` does not list it.

::: code-group

```sh [Scaffold]
ws-cli feature new redis > ~/.ws/features.d/redis.yaml
```

```yaml [Playbook]
---
- name: Install redis
  gather_facts: false
  hosts: workspace

  tasks:
    - name: Say hello
      ansible.builtin.debug:
        msg: Hello world! 👋
```

```sh [Install]
ws-cli feature install redis
```

:::

To install a playbook from a different directory instead, point `--root` at it.
Any directory you have access to works, and only that directory is searched.
This command looks for a playbook at `/alternate/php.yaml`:

```sh
ws-cli feature install php --root /alternate
```

### Features Directory

`ws-cli` reads the built-in playbooks from the directory in this variable, alongside `~/.ws/features.d`:

- <EnvVar group="features" name="dir" />

Point it at a directory of your own playbooks to replace the shipped set for every `ws-cli feature`
command.

## Available Features

::: info
To suggest a feature or contribute one, see the [contribution guide](/contribute/).
:::

A ✅ in the **Store** column marks a feature whose tools install entirely from a
[feature store](/tools/feature-store).
`conan` and `dagger` take `cmake` and the `dagger` CLI from the store, and need the internet for
their pip packages.

| Feature                                     | Description                                |   Since   | Store |
| ------------------------------------------- | ------------------------------------------ | :-------: | :---: |
| [**`additional-apt →`**](/tools/apt)        | Extra APT packages by name                 | *v0.4.0*  |       |
| `bun`                                       | Bun JavaScript runtime and package manager | *v0.2.0*  |   ✅   |
| [**`cloudflared →`**](/tools/cloudflared)   | Cloudflare tunnel CLI                      |           |   ✅   |
| `codex`                                     | codex CLI                                  | *v0.0.20* |       |
| `conan`                                     | Conan CLI and related tools                |           |       |
| `continue`                                  | cn CLI and continue extension              | *v0.0.21* |       |
| [**`cpp →`**](/tools/cpp)                   | C++ and related tools                      |           |   ✅   |
| `dagger`                                    | dagger.io CLI and SDK                      |           |       |
| `doctl`                                     | DigitalOcean CLI                           | *v0.2.0*  |   ✅   |
| [**`dotnet →`**](/tools/dotnet)             | .NET SDK, runtime, and ASP.NET Core        |           |   ✅   |
| `gcloud`                                    | Google Cloud CLI for GCP                   |           |   ✅   |
| [**`gh →`**](/tools/github-cli)             | GitHub CLI                                 |           |   ✅   |
| `glab`                                      | GitLab CLI                                 | *v0.2.0*  |   ✅   |
| `helm-extras`                               | Helm plugins and related extensions        | *v0.2.0*  |   ✅   |
| [**`image-extras →`**](/tools/image-extras) | syft, grype, dive, osv-scanner             | *v0.3.0*  |   ✅   |
| `jf`                                        | JFrog CLI                                  |           |   ✅   |
| `jupyter`                                   | Jupyter packages and related extensions    |           |       |
| `oc`                                        | OpenShift CLI                              | *v0.2.0*  |   ✅   |
| `opencode`                                  | OpenCode CLI and related extension         | *v0.1.1*  |       |
| `php`                                       | PHP and related extensions                 |           |   ✅   |
| `rclone`                                    | rclone CLI                                 |           |   ✅   |
| `restic`                                    | Restic CLI                                 |           |   ✅   |
| [**`rust →`**](/tools/rust)                 | Rust and Cargo                             |           |   ✅   |
| `snyk`                                      | Snyk CLI and related extension             | *v0.0.20* |       |
| `sops`                                      | SOPS CLI                                   | *v0.0.21* |   ✅   |
| `talos`                                     | Talos CLI                                  |           |   ✅   |
| `terraform`                                 | Terraform packages and related extensions  |           |   ✅   |
| `tshark`                                    | Wireshark terminal CLI                     | *v0.3.0*  |       |

## Feature Store

To install features from a mirror on your own network instead of from `conda-forge` and each vendor,
run a [feature store](/tools/feature-store) and
[point the workspace at it](/tools/feature-store#point-the-workspace-at-it).
