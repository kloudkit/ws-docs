---
description: "Serve feature packages from a ws-feature-store registry on your own network, for air-gapped or slow links to vendor repositories."
see:
  - name: Features
    link: /tools/features
  - name: APT
    link: /tools/apt
  - name: ws-cli
    link: /tools/ws-cli
  - name: ws-feature-store Repository
    link: https://github.com/kloudkit/ws-feature-store
    target: _blank
---

# Feature Store

Install [features](/tools/features) from a store on your own network instead of from each vendor's
repository or download site.

Some features need packages from third-party repositories *(e.g. `dotnet`, `gcloud`, `php`)* or
binary releases *(e.g. `gh`, `sops`, `terraform`)*.
By default, the workspace fetches each of them from its vendor at install time.
The [ws-feature-store](https://github.com/kloudkit/ws-feature-store) image serves those packages
from one place.

::: warning
Store images built after `v2026.11.06` are package registries that Kloud Workspace `v0.7` and
earlier cannot read.
Those workspaces use the [APT store](#apt-store): `v2026.11.06` or `latest`.
:::

## Run a Feature Store

The store is a [zot](https://zotregistry.dev) registry serving two package channels, `kloudkit`
and `conda-forge`.
Anyone can read from it; nobody can push to it.

Clients reach a store as `https://<host>` with no port, so it must answer HTTPS on port `443`.
Mount a certificate the workspaces trust as `tls.crt` and `tls.key` at `/etc/zot/tls/`, and the
store serves HTTPS on port `443`:

```sh{2}
docker run -d -p 443:443 -v ./tls:/etc/zot/tls:ro \
  ghcr.io/kloudkit/ws-feature-store:v2026.12.21
```

Without a certificate it serves HTTP on port `80`, for a proxy or ingress in front that
terminates TLS.

Fetch `https://<host>/v2/` to confirm the store is live.
Its channels are `oci://<host>/kloudkit` and `oci://<host>/conda-forge`, in that order.
From any machine with [pixi](https://pixi.sh), this installs `gh` from the store alone:

```sh
pixi global install -c oci://<host>/kloudkit -c oci://<host>/conda-forge gh
```

## What the Store Carries

One file in the repository, `src/store.yaml`, pins everything the store serves:

- **Upstream packages:** each with the version lines it keeps *(e.g. `dotnet` `10.0` and
  `11.0`)*, or only the newest.
  The store holds the newest build of each line and everything it depends on.
- **KloudKIT packages:** upstream releases repacked by KloudKIT *(e.g. `cloudflared`,
  `talosctl`, Helm plugins)*, and the `php-gd` and `php-pcov` extensions built for each kept `php`
  line.
  They move to their newest release once a month.

::: details Feature Store Inventory

<!--@include: ../partials/fs-store.md -->

:::

## Build Your Own Store

A store with your own package list builds from a clone of the repository, with
[pixi](https://pixi.sh) on Linux:

```sh
STORE=my-store.yaml pixi run build
STORE=my-store.yaml pixi run build --target-platform linux-aarch64
STORE=my-store.yaml pixi run collect
pixi run publish --oci-layout store
docker build -t my-feature-store .
```

`build` builds the KloudKIT packages for the machine it runs on; the second line cross-builds
them for `linux-aarch64` without running their tests.
`collect` fails, naming the package, when a KloudKIT package was not built for a platform.

## Publish to Another Registry

The same channels can live in any registry, such as Harbor or JFrog, that:

- serves the OCI distribution API over HTTPS with a certificate the workspaces trust;
- accepts nested repository names and OCI 1.1 artifacts with the media types
  `application/vnd.conda.package.v2` and `application/vnd.conda.repodata.v1+json`;
- answers with a Bearer challenge whose realm is an absolute `https://` URL, or accepts the
  credentials directly *(JFrog needs its external base URL set)*.

The channels a workspace lists must together hold every dependency of every package in them.

```sh
oras login registry.example.com
pixi run publish registry.example.com/team/store
```

Each platform's packages are pushed one by one, then its index.
For each channel and platform *(`linux-64`, `linux-aarch64`, `noarch`)* the registry holds:

- `<channel>/<platform>/repodata.json:latest`, the index;
- `<channel>/<platform>/<package>:<version>-<build>`, with `+`, `!` and `=` written as `__p__`,
  `__e__` and `__eq__`, and a leading `_` in a package name as `zzz_`.

Publishing never deletes a tag, since older indexes may still point at it.
Clients that need credentials read them from the file `RATTLER_AUTH_FILE` names.

## Use Cases

- **Air-gapped environments:** run the feature store on a local network with no internet access.
- **High-latency on-prem:** avoid slow connections to upstream vendor CDNs by serving
  packages locally.
- **Quick caching:** reduce startup time by fetching from a nearby mirror instead of
  multiple remote sources.

## Image Tags

The feature store image is available at `ghcr.io/kloudkit/ws-feature-store`.
Each release carries the date it was built:

- **`vYYYY.MM.DD`:** a dated release *(e.g. `v2026.12.21`)*.
- **`vYYYY.MM`:** a monthly release *(e.g. `v2026.12`)*.
- **`latest`:** the APT store `v2026.11.06`, for Kloud Workspace `v0.7` and earlier.

## APT Store

Kloud Workspace `v0.7` and earlier install features from the APT store, a static-asset server
that listens on port `80`.
Run it on a host the workspace can reach, here published on port `8081`:

```sh{2}
docker run -p 8081:80 \
  ghcr.io/kloudkit/ws-feature-store:v2026.11.06
```

Browse `http://<host>:8081/manifest.json` to confirm the store is live.

### Point the Workspace at It

Set the store's URL, and the workspace fetches packages and artifacts from it:

- <EnvVar group="features" name="store_url" />

```sh{2-4}
docker run \
  -e WS_APT_DISABLED_REPOS="*" \
  -e WS_FEATURES_STORE_URL="http://feature-store.local:8081" \
  -e WS_FEATURES_ADDITIONAL="gh terraform" \
  ghcr.io/kloudkit/workspace:v0.6.2
```

Replace `feature-store.local` with the host that runs the store.

::: tip

Combine with `WS_APT_DISABLED_REPOS` set to `*`, as above, so APT installs nothing from outside
the store:

- <EnvVar group="apt" name="disabled_repos" />

Extensions, npm and pip packages and other downloads still use the network; pass
`--skip-extensions` to leave extensions out.

:::

To list what the configured store carries, run:

```sh
ws-cli feature store
```

The **Store** column in [Available Features](/tools/features#available-features) marks the features the
store carries.

### Drift Resolution

When the workspace image and the feature store are built at different times, their Debian
package versions can differ.
At install time the workspace pins or upgrades packages to close the gap where it can; when it
cannot, the install fails.
When the store is older than the image or cannot satisfy it, set this variable to `true` to turn a
disabled `debian.sources` back on for that install:

- <EnvVar group="features" name="store_allow_fallback" />
