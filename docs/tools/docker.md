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
  - name: Kubernetes User Namespaces
    link: https://kubernetes.io/docs/concepts/workloads/pods/user-namespaces/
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

## Run in Kubernetes

The same nesting works in a Kubernetes pod.
Pick the setup that matches your nodes:

| Setup | Docker inside | Rootful Podman inside | Rootless Podman inside | kind | Pod Security |
| --- | --- | --- | --- | --- | --- |
| [Privileged pod](#privileged-pod) | yes | yes, outside the pod's limits | yes | yes | `privileged` |
| [Sysbox pod](#sysbox-pod) | yes | yes | no | with `SYS_ADMIN` | `baseline` |
| [User namespace pod](#user-namespace-pod) | yes | yes | yes | no | `privileged` |

::: info
These setups were tested on k3s `v1.35.10+k3s1` and RKE2 `v1.35.10+rke2r1`, on Ubuntu 24.04 nodes.
The node examples use k3s paths: on RKE2, replace `/var/lib/rancher/k3s` with `/var/lib/rancher/rke2`.
:::

::: warning
Leave `allowPrivilegeEscalation` unset or `true`.
With `false`, the workspace stops before any service starts, and its log reads
`/run belongs to uid 0 instead of 1000`.
:::

### Privileged Pod

Run the workspace privileged, with `emptyDir` volumes for Docker's and Podman's storage:

```yaml{12,13}
apiVersion: v1
kind: Pod
metadata:
  name: workspace
spec:
  containers:
    - name: workspace
      image: ghcr.io/kloudkit/workspace:v0.6.2
      env:
        - name: WS_DOCKER_ENABLE_CLIENT
          value: "1"
      securityContext:
        privileged: true
      volumeMounts:
        - name: docker
          mountPath: /var/lib/docker
        - name: containers
          mountPath: /var/lib/containers
  volumes:
    - name: docker
      emptyDir: {}
    - name: containers
      emptyDir: {}
```

A privileged pod shares the node's cgroup namespace, so the workspace keeps Docker's containers
under the pod's own cgroup, where the pod's CPU and memory limits cover them.

::: warning Rootful Podman
Rootful Podman *(`sudo podman`)* puts its containers in `/libpod_parent` at the node's cgroup root,
outside the pod.
The pod's CPU and memory limits do not cover them, though they still stop with the pod.
Use Docker or rootless Podman, give the pod a [private cgroup namespace](#private-cgroup-namespace),
or use a [user namespace pod](#user-namespace-pod).
:::

::: danger
A privileged pod has full access to its node.
Prefer Sysbox or a user namespace pod where you can set one up.
:::

#### Private Cgroup Namespace

A containerd runtime handler can give privileged pods their own cgroup namespace, which keeps every
engine inside the pod, rootful Podman included.
On each node, write a base runtime spec that adds the namespace:

```sh
k3s ctr oci spec \
  | jq '.linux.namespaces += [{"type": "cgroup"}]' \
  > /var/lib/rancher/k3s/agent/etc/containerd/privns-spec.json
```

On RKE2, run `/var/lib/rancher/rke2/bin/ctr oci spec` instead of `k3s ctr oci spec`.
Then register the handler with a drop-in file and restart k3s or RKE2:

```toml
# /var/lib/rancher/k3s/agent/etc/containerd/config-v3.toml.d/runc-privns.toml
version = 3

[plugins.'io.containerd.cri.v1.runtime'.containerd.runtimes.runc-privns]
  runtime_type = "io.containerd.runc.v2"
  base_runtime_spec = "/var/lib/rancher/k3s/agent/etc/containerd/privns-spec.json"

[plugins.'io.containerd.cri.v1.runtime'.containerd.runtimes.runc-privns.options]
  SystemdCgroup = true
```

Create a RuntimeClass for it, and set `runtimeClassName: runc-privns` in the pod's `spec`:

```yaml
apiVersion: node.k8s.io/v1
kind: RuntimeClass
metadata:
  name: runc-privns
handler: runc-privns
```

### Sysbox Pod

[Sysbox](https://github.com/nestybox/sysbox) runs the workspace in its own user namespace, without
privileged mode.
Install the `sysbox-ce` package on each node *(version 0.7.2 supports Kubernetes up to 1.35)*, then
register its runtime with a drop-in file and restart k3s or RKE2:

```toml
# /var/lib/rancher/k3s/agent/etc/containerd/config-v3.toml.d/sysbox-runc.toml
version = 3

[plugins.'io.containerd.cri.v1.runtime'.containerd.runtimes.sysbox-runc]
  runtime_type = "io.containerd.runc.v2"

[plugins.'io.containerd.cri.v1.runtime'.containerd.runtimes.sysbox-runc.options]
  BinaryName = "/usr/bin/sysbox-runc"
  SystemdCgroup = true
```

Create a RuntimeClass named `sysbox-runc` with handler `sysbox-runc`, then run the pod with it:

```yaml{6,7}
apiVersion: v1
kind: Pod
metadata:
  name: workspace
spec:
  runtimeClassName: sysbox-runc
  hostUsers: false
  containers:
    - name: workspace
      image: ghcr.io/kloudkit/workspace:v0.6.2
      env:
        - name: WS_DOCKER_ENABLE_CLIENT
          value: "1"
      volumeMounts:
        - name: containers
          mountPath: /var/lib/containers
  volumes:
    - name: containers
      emptyDir: {}
```

Docker needs no volume under Sysbox.
To create kind clusters inside, add the `SYS_ADMIN` capability, which moves the pod to the
`privileged` Pod Security level:

```yaml
securityContext:
  capabilities:
    add: [SYS_ADMIN]
```

As with Sysbox on a host, rootless Podman fails with `error mounting "proc" to rootfs at "/proc"`.

### User Namespace Pod

With [user namespaces](https://kubernetes.io/docs/concepts/workloads/pods/user-namespaces/), root in
the pod is not root on the node, and the workspace runs as `kloud`.
The nodes need Linux 6.3 or later.

Docker needs a writable cgroup, which containerd 2.1 and later allow per runtime handler.
Register one with a drop-in file and restart k3s or RKE2:

```toml
# /var/lib/rancher/k3s/agent/etc/containerd/config-v3.toml.d/runc-cgw.toml
version = 3

[plugins.'io.containerd.cri.v1.runtime'.containerd.runtimes.runc-cgw]
  runtime_type = "io.containerd.runc.v2"
  cgroup_writable = true

[plugins.'io.containerd.cri.v1.runtime'.containerd.runtimes.runc-cgw.options]
  SystemdCgroup = true
```

Create a RuntimeClass named `runc-cgw` with handler `runc-cgw`.
Podman also needs `/dev/fuse` and `/dev/net/tun`, which a device plugin such as
[generic-device-plugin](https://github.com/squat/generic-device-plugin) provides.
The pod below requests them under that plugin's `squat.ai` names:

```yaml{6,7,14-25}
apiVersion: v1
kind: Pod
metadata:
  name: workspace
spec:
  runtimeClassName: runc-cgw
  hostUsers: false
  containers:
    - name: workspace
      image: ghcr.io/kloudkit/workspace:v0.6.2
      env:
        - name: WS_DOCKER_ENABLE_CLIENT
          value: "1"
      securityContext:
        procMount: Unmasked
        capabilities:
          add: [SYS_ADMIN, NET_ADMIN, SYS_PTRACE, SYS_RESOURCE]
        seccompProfile:
          type: Unconfined
        appArmorProfile:
          type: Unconfined
      resources:
        limits:
          squat.ai/fuse: 1
          squat.ai/tun: 1
      volumeMounts:
        - name: docker
          mountPath: /var/lib/docker
        - name: containers
          mountPath: /var/lib/containers
  volumes:
    - name: docker
      emptyDir: {}
    - name: containers
      emptyDir: {}
```

At startup, the workspace hands the pod's cgroup to the `kloud` group so `sudo` can use it, and logs
`Cgroup shared with root`.
kind does not run in a user namespace pod.

### Network MTU

Pods on k3s and RKE2 get an MTU of 1450, while Docker inside defaults to 1500.
Both work, but in tests large downloads ran two to four times faster with the daemon at the pod's MTU:

```yaml
env:
  - name: WS_DOCKER_DAEMON_CONFIG
    value: '{"mtu": 1450}'
```

Networks you create with `docker network create` keep 1500 even then.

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

### Memory Limit

When the workspace has a memory limit, Docker's containers get a lower one, and the log shows both:

```text
Docker containers limited to 1536MiB of the workspace's 2048MiB
```

Without the cap, in Kubernetes, a container that uses up the pod's memory restarts the whole workspace.
Set the gap between the two limits with:

- <EnvVar group="docker" name="memory_headroom" />

It takes a percentage *(`10%` by default, at least 512 MiB)*, a size such as `1Gi`, or `none` to
turn the cap off.
Podman's containers are not capped.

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
