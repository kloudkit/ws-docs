---
description: "Serve feature packages and binaries from a ws-feature-store mirror on your own network, for air-gapped or slow links to vendor repositories."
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

Install [features](/tools/features) from a mirror on your own network instead of from each vendor's
APT repository or download site.

Some features need packages from third-party APT repositories *(e.g. `dotnet`, `gcloud`, `php`)* or
binary artifacts *(e.g. `gh`, `sops`, `terraform`)*.
By default, the workspace enables each vendor repository and downloads each artifact at install time.
The [ws-feature-store](https://github.com/kloudkit/ws-feature-store) image serves those packages and
artifacts from one place.

## Run a Feature Store

The feature store is a static-asset server that listens on port `80`.
Run it on a host the workspace can reach, here published on port `8081`:

```sh{2}
docker run -p 8081:80 \
  ghcr.io/kloudkit/ws-feature-store:v2026.11.06
```

Browse `http://<host>:8081/manifest.json` to confirm the store is live.

## Point the Workspace at It

Set the store's URL, and the workspace fetches packages and artifacts from it:

- <EnvVar group="features" name="store_url" />

```sh{2-4}
docker run \
  -e WS_APT_DISABLE_REPOS="*" \
  -e WS_FEATURES_STORE_URL="http://feature-store.local:8081" \
  -e WS_FEATURES_ADDITIONAL_FEATURES="gh terraform" \
  ghcr.io/kloudkit/workspace:v0.6.2
```

Replace `feature-store.local` with the host that runs the store.

::: tip

Combine with `WS_APT_DISABLE_REPOS` set to `*`, as above, so APT installs nothing from outside
the store:

- <EnvVar group="apt" name="disable_repos" />

Extensions, npm and pip packages and other downloads still use the network; pass
`--skip-extensions` to leave extensions out.

:::

To list what the configured store carries, run:

```sh
ws-cli feature store
```

The **Store** column in [Available Features](/tools/features#available-features) marks the features the
store carries.

## Use Cases

- **Air-gapped environments:** run the feature store on a local network with no internet access.
- **High-latency on-prem:** avoid slow connections to upstream vendor CDNs by serving
  packages locally.
- **Quick caching:** reduce startup time by fetching from a nearby mirror instead of
  multiple remote sources.

## Image Tags

The feature store image is available at `ghcr.io/kloudkit/ws-feature-store`.
Each release carries the date it was built:

- **`vYYYY.MM.DD`:** a dated release *(e.g. `v2026.11.06`)*.
- **`vYYYY.MM`:** a monthly release *(e.g. `v2026.11`)*.
- **`latest`:** the most recent release.

Features installed as static binaries need a store image that ships their artifacts,
so update older store images before pointing a newer Kloud Workspace at them.

## Drift Resolution

When the workspace image and the feature store are built at different times, their Debian
package versions can differ.
At install time the workspace pins or upgrades packages to close the gap where it can; when it
cannot, the install fails.
When the store is older than the image or cannot satisfy it, set this variable to `true` to turn a
disabled `debian.sources` back on for that install:

- <EnvVar group="features" name="store_allow_fallback" />

::: details Feature Store Inventory

<!--@include: ../partials/fs-manifest.md -->

:::
