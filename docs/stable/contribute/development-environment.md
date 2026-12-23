---
description: "Set up a local checkout of the Kloud Workspace docs, ws-cli or the feature store, and run their checks."
see:
  - name: Contribute
    link: /contribute/
  - name: Contribution Workflow
    link: /contribute/contribution-workflow
---

# Development Environment

Each public repository builds on its own.
Every one of them lints with [prek](https://prek.j178.dev), so install it once *(the workspace image ships it)*:

```sh
pip install prek
```

## Documentation *(ws-docs)*

Use Node.js 24 or later and pnpm.

```sh
git clone https://github.com/kloudkit/ws-docs
cd ws-docs
pnpm install --frozen-lockfile

# Generate the tables that come from other repositories, then start the dev server
pnpm docs:generate-dynamic
pnpm docs:dev
```

Pages for the next release live in `docs/`, and pages for the current release in `stable/docs/`.
The site config lives in `.vitepress/` and the table generators in `scripts/`.
Files in `.vitepress/data/` and `stable/data/` are synced from other repositories; don't edit them by hand.

::: tip
`pnpm docs:dev` does not regenerate the generated tables.
Run `pnpm docs:generate-dynamic` again after you pull new data.
:::

Before you push:

```sh
pnpm test
pnpm build
prek run --all-files
```

## CLI *(ws-cli)*

Use Go 1.27.1 or later.

```sh
git clone https://github.com/kloudkit/ws-cli
cd ws-cli
go mod download
go build -o ws-cli .
```

After you change a command under `cmd/`, regenerate the command manifest; a test fails until it matches:

```sh
go run ./tools/gen-commands
```

Before you push:

```sh
go test ./...
go vet ./...
prek run --all-files
```

## Feature Store *(ws-feature-store)*

Every version the store serves is pinned in `src/store.yaml`.
The repository's [pixi](https://pixi.sh) tasks build, collect and test it on Linux:

```sh
pixi run build
pixi run collect
pixi run publish --oci-layout store
pixi run test
```

`pixi run test` builds the store image and tests it with Docker, offline.
To try a build in a workspace, run the image as in [Run a Feature Store](/tools/feature-store#run-a-feature-store)
and list its channels in [`WS_FEATURES_STORES`](/tools/feature-store#point-the-workspace-at-it).
`pixi run update` moves the KloudKIT packages to their newest releases and rewrites their
checksums; CI runs it once a month.
