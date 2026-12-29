---
description: "Add a full C and C++ compile, debug and build toolchain to Kloud Workspace with the opt-in cpp feature."
see:
  - name: Features
    link: /tools/features
---

# C/C++ <Badge type="tip" text="installable feature" />

<!--@include: ../partials/feature-not-included.md -->

![C/C++ logo](/icons/cpp.svg){.doc-image width=150px}

The `cpp` feature brings a full compile, debug and build toolchain for C and C++ into the workspace.

## Installation

Install the C/C++ toolchain using the [features](/tools/features) system:

```sh
# Manual installation
ws-cli feature install cpp

# Or at boot time
docker run \
  -e WS_FEATURES_ADDITIONAL="cpp" \
  ghcr.io/kloudkit/workspace:v0.7.0
```

## Selecting a Compiler Version

By default the `cpp` feature installs GCC **14**.
Choose a different major with the [`version` opt](/tools/features#optional-variables):

```sh
# Manual installation
ws-cli feature install cpp --opt version=15

# Or at boot time
docker run \
  -e WS_FEATURES_ADDITIONAL="cpp" \
  -e WS_FEATURES_CPP_OPTS="version=15" \
  ghcr.io/kloudkit/workspace:v0.7.0
```

Supported versions are **14** *(default)*, **15** and **16**, the lines the
[feature store](/tools/feature-store) carries.
Without a store, other lines install from `conda-forge` when it has them.
The unversioned `gcc` and `g++` commands run the version you picked.

One version installs at a time, into `~/.local/pixi/envs/cpp`, and a later install is skipped while that
environment exists.
To switch versions, remove it first:

```sh
pixi global uninstall cpp
ws-cli feature install cpp --opt version=15
```

## Conda's Toolchain

The feature installs GCC from conda with [pixi](/tools/features#where-features-come-from), into
`~/.local/pixi/envs/cpp`.
Once it is installed, conda's `gcc`, `g++` and `cc` come first on the `PATH` and take over every build in
the workspace, `cgo` and `node-gyp` included.

::: warning

Conda's compilers search only the conda environment for headers and libraries, never `/usr/include`, so
libraries from APT `-dev` packages are not found.
Add libraries from conda to the `cpp` environment instead:

```sh
pixi global add --environment cpp zlib
```

:::

A Node.js addon built with conda's `g++` can need a newer `libstdc++` than `node` loads, and then fails
to load with an error that a `GLIBCXX` version is not found.
Rebuild it with Debian's compiler:

```sh
CXX=/usr/bin/g++ npm rebuild <pkg>
```

## What's Included

The `cpp` feature installs:

- **gcc:** The GNU C compiler.
- **g++:** The GNU C++ compiler front-end.
- **gdb:** The GNU debugger for stepping through and inspecting running programs.
  It has its own `gdb` environment, so its libraries never constrain the compiler's.
- **gdbserver:** Remote debugging server, useful for debugging programs running in
  separate processes or containers.
- **make:** Classic build automation tool that drives Makefile-based builds.
- **ninja:** A fast, minimal build system often used as a CMake backend.
- **cmake:** Cross-platform build system generator, used for configuring C/C++ projects.
  It has its own `cmake` environment, which the `conan` feature shares.

## VS Code Integration

The following extensions are installed automatically:

- **CMake Tools *(`ms-vscode.cmake-tools`)*:** Full CMake workflow integration.
- **Makefile Tools *(`ms-vscode.makefile-tools`)*:** IntelliSense and build support for Makefile.
- **CMake *(`twxs.cmake`)*:** CMake language support with syntax highlighting and auto-completion.
- **Native Debug *(`webfreak.debug`)*:** GDB and LLDB debugger integration.
