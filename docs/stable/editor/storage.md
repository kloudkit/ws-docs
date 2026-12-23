---
description: "Keep your files and workspace configuration when a Kloud Workspace container is recreated, by persisting /workspace and ~/.ws."
see:
  - name: Autoload Scripts
    link: /settings/autoload-scripts
  - name: Extensions
    link: /editor/extensions
  - name: Seed
    link: /settings/seed
  - name: TLS & Certificates
    link: /settings/tls
---

# Storage

![Storage](/icons/storage.svg){.doc-image width=180px}

Keep your files and the workspace's configuration when the container is recreated, by persisting
two directories: `/workspace` and `~/.ws`.

![What survives a recreate](/editor/storage-persistence.png)

## Persistent Storage

Any data created inside a container is lost when the container is removed or recreated, for
example to upgrade the image.
To keep it *(or to share it between containers)*, mount a named volume on each directory:

```sh{2-3}
docker run \
  -v ws:/home/kloud/.ws \
  -v workspace:/workspace \
  ghcr.io/kloudkit/workspace:v0.7.0
```

In the command above:

- The volume named `workspace` is mounted on `/workspace`, the workspace root.
- The volume named `ws` is mounted on `~/.ws`, where the workspace keeps its configuration.
- You can use any volume names.
- Docker automatically creates each volume on first execution.

Alternatively, you can manually create a volume:

```sh
docker volume create workspace
```

To list all existing volumes:

```sh
docker volume ls
```

::: tip
For simplicity and consistency, use **named volumes** over bind mounts whenever possible.
:::

### Persisting `~/.ws`

Several workspace features store their configuration under `~/.ws` (`/home/kloud/.ws`):

- Your own executables, first on `PATH` *(`bin`)*. <Badge type="info" text="since v0.7.0" />
- [Sideloaded extensions](/editor/extensions) *(`extensions`)*.
- [Startup and session scripts](/settings/autoload-scripts) *(`startup.d`, `session.d`)*.
- [Drop-in CA certificates](/settings/tls#drop-in-directory-ws-ca-d) *(`ca.d`)*.
- [Custom features](/tools/features#custom-features) *(`features.d`)*.
- The [seed source](/settings/seed) *(`seed.d`)*.
- Your shell and REPL history *(`history`)*.
- The generated OIDC cookie secret that keeps [sessions](/editor/authentication#sessions) across
  restarts *(`state`)*.

Because this directory lives inside the container, its contents are lost when the container
is recreated, unless you persist it separately as shown above.

When a container is first created, `~/.ws` and its standard subdirectories *(not their
contents)* are re-owned by `kloud`, even when the mounted volume starts out owned by `root`.

## Extra Mounts <Badge type="info" text="since v0.7.0" /> {#extra-mounts}

Show mounts that live outside the workspace root, such as `/data` or `/models`, in the Explorer.
List them in one setting, and the workspace links each one into a `.mounts` folder under the root:

- <EnvVar group="server" name="root_mounts" />
- <EnvVar group="server" name="root_mounts_name" />

```sh{2-4}
docker run \
  -v data:/data \
  -v models:/mnt/models \
  -e WS_SERVER_ROOT_MOUNTS="/data models=/mnt/models" \
  ghcr.io/kloudkit/workspace:v0.7.0
```

The command above creates `/workspace/.mounts/data` and `/workspace/.mounts/models`.
Each item is `/path` or `name=/path`, and the link is named after the path's last segment unless you give a name.
To name the folder something other than `.mounts`, set `WS_SERVER_ROOT_MOUNTS_NAME`, such as `mnt` for `/workspace/mnt`.

The links are created when a container first starts:

- A link whose target changed is repointed.
- An item whose path does not exist is skipped with a warning.
- A real file or folder already at a link's name is left alone, with a warning.
- When `.mounts` itself is a file or a symlink, no link is created.

::: tip
When the root is a git repository, add `/.mounts/` to its `.gitignore` so the links stay out of your commits.
:::

Plan for these behaviors:

- When `/workspace` is a bind-mounted host folder, `.mounts` and its links land on the host disk.
- Removing an item from the setting leaves its link in place, and the link is dead once its mount is gone.
  Delete it yourself when you no longer need it.
- Changes made inside a mount from outside the editor do not refresh the Explorer by themselves.
  Refresh the Explorer to see them.

The other option is a volume mounted straight under the root, such as `-v data:/workspace/data`.
It shows in the Explorer without a link.

## Kubernetes

With Kubernetes, create a single `PersistentVolumeClaim` for the entire workspace and mount
*sub-paths* of it, which keeps volume management simple.

The Kloud Workspace Helm chart does this for you: it mounts `/workspace` on the `workspace`
subpath of its claim, and each entry in `workspace.persistence.additionalPaths` on a subpath
named after it.
The chart's source also mounts `~/.ws` on `ws`, but the published chart, which is on hold, does
not, so add it yourself:

```yaml
workspace:
  persistence:
    additionalPaths:
      - name: ws
        path: /home/kloud/.ws
      - name: helm
        path: /home/kloud/.config/helm
```

Drop the `ws` entry once a published chart mounts `~/.ws` itself.

Without the chart, mount the subpaths in your own pod spec *(the paths and names are for
illustration only)*:

```yaml{5,9,13}
# Pod specs
volumeMounts:
  - name: data
    mountPath: /workspace
    subPath: workspace

  - name: data
    mountPath: /home/kloud/.ws
    subPath: ws

  - name: data
    mountPath: /home/kloud/.config/helm
    subPath: helm

volumes:
  - name: data
```

Kubernetes creates each subpath folder owned by `root`.
When a container first starts, the workspace re-owns `/workspace` for `kloud` if `root` owns it, as it does `~/.ws`
*(only the folder itself, not its contents)*. <Badge type="info" text="since v0.7.0" />
It leaves a folder owned by any other user alone.
The re-owning runs through `sudo` during startup, so in a pod with `allowPrivilegeEscalation: false`,
`/workspace` stays owned by `root` and is not writable.

## Named Volumes vs. Bind Mounts

### Named Volumes

- Managed by Docker and stored in a Docker-controlled location on the host.
- Abstracted from the host file system, offering ease of use and portability.
- The initial content of the container directory is copied to the volume automatically.

### Bind Mounts

- Directly link a specific directory or file on the host system to the container.
- Provide greater control but require explicit paths and manual host management.
- Can cause conflicting file ownership and permissions.
- When using *Windows* based mounts, all files will have an insecure mode of `777`.
- When using *Linux* based mounts, there may be an ownership discrepancy.
