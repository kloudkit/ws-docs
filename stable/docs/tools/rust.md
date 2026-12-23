---
description: "Add Rust to Kloud Workspace with the opt-in rust feature: rustc, cargo, clippy, rustfmt, and the rust-analyzer extension."
see:
  - name: Features
    link: /tools/features
  - name: Go
    link: /tools/go
  - name: Settings
    link: /editor/settings
  - name: Storage
    link: /editor/storage
---

# Rust <Badge type="tip" text="installable feature" />

<!--@include: ../partials/feature-not-included.md -->

![Rust logo](/icons/rust.svg){.doc-image width=150px}

The `rust` feature adds the Rust toolchain and the rust-analyzer extension to the workspace.

## Installation

Install the Rust toolchain using the [features](/tools/features) system:

```sh
# Manual installation
ws-cli feature install rust

# Or at boot time
docker run \
  -e WS_FEATURES_ADDITIONAL="rust" \
  ghcr.io/kloudkit/workspace:v0.7.0
```

The feature installs the `rust` and `rust-src` conda packages with [pixi](/tools/features#where-features-come-from)
into `~/.local/pixi/envs/rust`, and links `rustc`, `cargo` and the other tools into `~/.local/pixi/bin`.
The toolchain is the newest `rust` in the channels, with `clippy`, which the editor's rust-analyzer runs for its
checks, and `rustfmt`.

There is no rustup, so `rustup` commands are not available and a project's `rust-toolchain.toml` does not switch
toolchains.

Cargo keeps its registry cache and `cargo install` binaries under `~/.local/cargo` *(`CARGO_HOME`)*, and
`$CARGO_HOME/bin` is on the `PATH`.
`/home/kloud` is not persistent, so a recreated container loses the toolchain and anything installed with
`cargo install`.
Reinstall it at boot through `WS_FEATURES_ADDITIONAL`, as above.

## Projects Below the Workspace Root

rust-analyzer finds a `Cargo.toml` only in the workspace root *(`/workspace`)* and the folders directly
below it.
For projects nested deeper, list each project's `Cargo.toml` in your [editor settings](/editor/settings):

```json
{
  "rust-analyzer.linkedProjects": [
    "/workspace/project/Cargo.toml",
    "/workspace/team/project/Cargo.toml"
  ]
}
```

Setting `linkedProjects` turns off discovery, so list every project you want analyzed.

A Cargo workspace at `/workspace/Cargo.toml` that lists the projects as `members` also works, but Cargo
then gives all members one shared `Cargo.lock` and one `target` directory at `/workspace`.
Use it only for projects that belong together.

## What's Included

The `rust` feature installs and configures:

- **rustc:** The Rust compiler.
- **cargo:** The Rust package manager and build system.
- **clippy:** The Rust linter, which rust-analyzer runs on save.
- **rustfmt:** The Rust code formatter.
- **rust-src:** The standard library's source, which rust-analyzer reads.
- **rust-analyzer:** Language server providing IDE features
  *(completion, go-to-definition, refactoring, inline type hints)*.

## VS Code Integration

Once installed, the **rust-analyzer** extension provides:

- IntelliSense and auto-completion.
- Inline type and parameter hints.
- Run and debug code lenses *(debugging needs a debug adapter extension such as CodeLLDB)*.
- Code actions and refactoring.
- Cargo task integration for building, testing, and running.
