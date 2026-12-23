---
description: "Build and run containers in Kloud Workspace with Docker or Podman: the run flags each setup needs, both tools inside, and daemons elsewhere."
see:
  - name: Kind
    link: /tools/kind
  - name: SSH
    link: /tools/ssh
  - name: Sysbox
    link: https://github.com/nestybox/sysbox
    target: _blank
  - name: Rootless Podman Tutorial
    link: https://github.com/containers/podman/blob/main/docs/tutorials/rootless_tutorial.md
    target: _blank
  - name: Docker Engine Security
    link: https://docs.docker.com/engine/security/
    target: _blank
---

# Docker & Podman

![Docker logo](/icons/docker.svg){.doc-image}

The workspace comes with Docker and Podman, so you can build and run containers from its terminal.

Both run inside the workspace's own container, so the engine that starts the workspace has to
allow nesting: with Sysbox, in privileged mode or, for rootless Podman, with a few devices and
security options.
Docker runs as a daemon you turn on with one variable, while Podman needs no daemon.
Without nesting, the workspace can still use a Docker daemon on the host or on another machine.

## Run the Workspace

Pick the setup that matches your host:

| Setup | Docker inside | Rootful Podman inside | Rootless Podman inside |
| --- | --- | --- | --- |
| [Sysbox](#with-sysbox) | yes, kind with `SYS_ADMIN` | yes | no |
| [Privileged](#privileged) | yes, kind included | yes | yes |
| [No privileges](#without-privileges) | no | no | yes |

![Workspace nesting](/tools/docker/nesting.png)

::: warning
These setups are written for a Linux host with cgroup v2.
On a Windows host, they may not work as described.
:::

### With Sysbox

[Sysbox](https://github.com/nestybox/sysbox) runs the workspace like a virtual machine, without
privileged mode.
Once Sysbox is installed on the host, run the workspace with its runtime:

```sh{2,3}
docker run \
  --runtime=sysbox-runc \
  -e WS_DOCKER_ENABLE_CLIENT=1 \
  ghcr.io/kloudkit/workspace:v0.6.2
```

To create [kind](/tools/kind) clusters inside, also add `--cap-add SYS_ADMIN`.

For Podman inside, add the TUN device and a volume for its storage:

```sh{3,4}
docker run \
  --runtime=sysbox-runc \
  --device /dev/net/tun \
  -v /var/lib/containers \
  ghcr.io/kloudkit/workspace:v0.6.2
```

Only rootful Podman *(`sudo podman`)* works under Sysbox.
Rootless Podman fails with `error mounting "proc" to rootfs at "/proc"`, a Sysbox limit.

To run the workspace with Podman and Sysbox, give it its own range of user IDs and the
`AUDIT_WRITE` capability, which `sudo` needs:

```sh{2-4}
podman run \
  --runtime /usr/bin/sysbox-runc \
  --userns=auto:size=65536 \
  --cap-add AUDIT_WRITE \
  -e WS_DOCKER_ENABLE_CLIENT=1 \
  ghcr.io/kloudkit/workspace:v0.6.2
```

The host's `/etc/subuid` and `/etc/subgid` need an entry for the `containers` user, which
`--userns=auto` takes its IDs from.

### Privileged

In privileged mode, everything works inside, including kind and rootless Podman.
Mount a volume on `/var/lib/docker`:

```sh{2,3}
docker run \
  --privileged \
  -v /var/lib/docker \
  -e WS_DOCKER_ENABLE_CLIENT=1 \
  ghcr.io/kloudkit/workspace:v0.6.2
```

Without the volume, Docker's storage sits on the container's own overlay filesystem, the daemon
starts, but every container it runs fails.
The workspace log then warns:

```text
/var/lib/docker is on overlayfs, so inner containers cannot start: mount a volume at /var/lib/docker
```

A named volume, a bind mount or `--tmpfs /var/lib/docker` all work.
The same flags work with `podman run`, rootful or rootless.

::: danger
A privileged container has full access to the host.
Prefer Sysbox where you can install it.
:::

### Without Privileges

Rootless Podman runs in an unprivileged workspace with these devices and security options:

```sh{2-6}
docker run \
  --device /dev/fuse \
  --device /dev/net/tun \
  --security-opt seccomp=unconfined \
  --security-opt apparmor=unconfined \
  --security-opt systempaths=unconfined \
  ghcr.io/kloudkit/workspace:v0.6.2
```

With `podman run`, use `--security-opt unmask=ALL` in place of `systempaths=unconfined`.
Docker does not start in this setup: its daemon needs the `NET_ADMIN` capability, and the
workspace log says so.

### Storage Volumes

Each anonymous volume above stays on the host after the workspace stops.
Remove the container with `docker rm -v` *(or `podman rm -v`)* to remove its volumes too.

A volume mounted on `/home/kloud/.local/share/containers`, where rootless Podman keeps its
images, is handed to `kloud` at startup.

## Docker

### Enable Docker

The Docker daemon inside the workspace starts only when this variable is set:

- <EnvVar group="docker" name="enable_client" />

It stays off when the host's socket is mounted *(see [Mount the Host Socket](#mount-the-host-socket))*.
It also stays off, with a warning in the workspace log, when `sudo` is disabled or the workspace
lacks the `NET_ADMIN` capability.

### Daemon Options

Pass extra options to the daemon with either of these:

- <EnvVar group="docker" name="daemon_args" />
- <EnvVar group="docker" name="daemon_config" />

```sh{3,4}
docker run \
  --privileged -v /var/lib/docker \
  -e WS_DOCKER_ENABLE_CLIENT=1 \
  -e WS_DOCKER_DAEMON_CONFIG='{"mtu": 1400}' \
  ghcr.io/kloudkit/workspace:v0.6.2
```

The workspace checks the options with `dockerd --validate` before it starts the daemon.
An unknown option, or one set in both variables, leaves the daemon down with one error in the
log:

```text
Docker daemon not started: <dockerd's first error line>
```

### Daemon Logs

The daemon's output goes to its own log, which [`ws-cli`](/tools/ws-cli) reads:

```sh
ws-cli logs --target docker
```

### Reach a Daemon Elsewhere

Instead of running a daemon inside, the workspace can use one on the host or on another machine.
Paths and ports then refer to that machine, not to the workspace.

::: info
From a running workspace, you can use the `docker context` command instead of the `DOCKER_HOST`
environment variable.
:::

#### Mount the Host Socket

![Host mount](/tools/docker/host-mount.png)

Mount the host's Docker socket into the workspace and add the socket's group with `--group-add`, so the
workspace can use it:

```sh{2,3}
docker run \
  --group-add=8888 \
  -v /var/run/docker.sock:/var/run/docker.sock:ro \
  -e WS_DOCKER_ENABLE_CLIENT=1 \
  ghcr.io/kloudkit/workspace:v0.6.2
```

Replace `8888` with the group ID of `docker.sock` on your host.
To find it, list the socket with numeric IDs and read the fourth column:

```sh
ls -ln /var/run/docker.sock
```

In Kubernetes, add the group with `supplementalGroups`:

```yaml{3,4}
# ...
securityContext:
  supplementalGroups:
    - 8888
# ...
```

With `WS_DOCKER_ENABLE_CLIENT` set, the workspace checks at startup that the socket's group ID is one of
your user's groups, as it is after `--group-add`.
When it is not, the workspace log warns and names the fix: restart with `--group-add`, or give the
`docker` group the socket's ID:

```sh
sudo groupmod -g 8888 docker
```

A Podman socket works the same way:

- Rootful, `/run/podman/podman.sock` belongs to `root`, so add `--group-add 0`.
  `docker build` then needs `DOCKER_BUILDKIT=0`.
- Rootless, the socket belongs to your user, so run the workspace with `--userns=keep-id`.
  `docker build` with BuildKit fails.

#### Connect Over TCP

![TCP](/tools/docker/tcp.png)

Set `DOCKER_HOST` to a host that runs Docker *(replace `<remote>` with its IP)*:

```sh{2}
docker run \
  -e DOCKER_HOST=tcp://<remote>:2375 \
  ghcr.io/kloudkit/workspace:v0.6.2
```

To connect [securely][protect-tls] instead, use port `2376` with pregenerated key pairs.

#### Connect Over SSH

![SSH](/tools/docker/ssh.png)

With SSH access to a [remote host that runs Docker][protect-ssh], set `DOCKER_HOST`
*(replace `<remote>` and `<user>` with its IP and your username)*:

```sh{2}
docker run \
  -e DOCKER_HOST=ssh://<user>@<remote> \
  ghcr.io/kloudkit/workspace:v0.6.2
```

The workspace's SSH client reuses each connection for 10 minutes *(`ControlPersist 10m`)*,
so repeated Docker commands over SSH connect quickly.

#### Use `docker:dind`

![DIND](/tools/docker/dind.png)

Run the [`docker:dind`][dind] image next to the workspace:

1. Create a shared network for both containers:

    ```sh
    docker network create dind
    ```

2. Run the *dind* container without TLS *(`DOCKER_TLS_CERTDIR=""`)*.
    To use TLS, follow these [instructions][protect-tls] instead.

    ```sh
    docker run \
      --privileged \
      --name dind \
      --net dind \
      -v workspace:/workspace:ro \
      -e DOCKER_TLS_CERTDIR="" \
      docker:dind
    ```

3. Run the workspace container on the same network:

    ```sh
    docker run \
      -e DOCKER_HOST=tcp://dind:2375 \
      -v workspace:/workspace \
      --net dind \
      ghcr.io/kloudkit/workspace:v0.6.2
    ```

## Podman

Podman needs no daemon and no variable: run it from the terminal once the workspace has one of the
setups in [Run the Workspace](#run-the-workspace).
Run `sudo podman` for rootful Podman, or `podman` for rootless Podman as `kloud`.

### Rootless Podman Without Sudo

With `WS_AUTH_DISABLE_SUDO=1`, rootless Podman maps container IDs only onto the workspace IDs
`1001` to `65535`, so a container cannot reach the workspace's system IDs.
That leaves containers the IDs `0` to `64535`, and an image that needs ID `65534` *(`nobody`)*, for
example a build that runs `chown 65534`, fails.

### Network Subnet

Podman's default network uses `10.87.0.0/16`, so it does not clash with a Podman on the host, which
uses `10.88.0.0/16`.
To use another subnet, add a drop-in file:

```toml
# /etc/containers/containers.conf.d/subnet.conf
[network]
default_subnet = "10.42.0.0/16"
```

For rootless Podman, put it in `~/.config/containers/containers.conf.d/` instead.

### User ID Helpers

Rootless Podman maps IDs with `newuidmap` and `newgidmap`, which the workspace runs through file
capabilities instead of the setuid bit.
After every `apt` install or upgrade, the workspace restores those capabilities.
If you install `uidmap` with `dpkg -i` directly, restore them yourself:

```sh
sudo setcap cap_setuid+ep /usr/bin/newuidmap && sudo chmod u-s /usr/bin/newuidmap
sudo setcap cap_setgid+ep /usr/bin/newgidmap && sudo chmod u-s /usr/bin/newgidmap
```

[dind]: https://hub.docker.com/_/docker/tags?page=1&name=dind
[protect-tls]: https://docs.docker.com/engine/security/protect-access/#use-tls-https-to-protect-the-docker-daemon-socket
[protect-ssh]: https://docs.docker.com/engine/security/protect-access/#use-ssh-to-protect-the-docker-daemon-socket
