---
description: "Install the .NET SDK, runtime, and ASP.NET Core runtime in Kloud Workspace with the opt-in dotnet feature for cross-platform C# development."
see:
  - name: Features
    link: /tools/features
---

# .NET <Badge type="tip" text="installable feature" />

<!--@include: ../partials/feature-not-included.md -->

![.NET logo](/icons/dotnet.svg){.doc-image width=150px}

The `dotnet` feature installs the .NET SDK, runtime, and ASP.NET Core runtime,
for building web, cloud, desktop, and service applications, mainly in C#.

## Installation

Install .NET using the [features](/tools/features) system:

```sh
# Manual installation
ws-cli feature install dotnet

# Or at boot time
docker run \
  -e WS_FEATURES_ADDITIONAL="dotnet" \
  ghcr.io/kloudkit/workspace:v0.6.2
```

## Selecting a .NET Version

By default the `dotnet` feature installs **.NET 10.0**.
Choose a different band with the [`version` opt](/tools/features#optional-variables):

```sh
# Manual installation
ws-cli feature install dotnet --opt version=11.0

# Or at boot time
docker run \
  -e WS_FEATURES_ADDITIONAL="dotnet" \
  -e WS_FEATURES_DOTNET_OPTS="version=11.0" \
  ghcr.io/kloudkit/workspace:v0.6.2
```

Supported versions are **10.0** *(default)* and **11.0**, the bands the [feature store](/tools/feature-store) carries.
Without a store, other bands install from `conda-forge` when it has them.
A band the channels do not carry fails the install with a message that names it, such as `dotnet 8.0.*`.

One band installs at a time, into `~/.local/pixi/envs/dotnet`, and a later install is skipped while that
environment exists.
To switch bands, remove it first:

```sh
pixi global uninstall dotnet
ws-cli feature install dotnet --opt version=11.0
```

## What's Included

The feature installs the `dotnet` conda package with [pixi](/tools/features#where-features-come-from), which
brings:

- **`dotnet-sdk`:** The .NET SDK, with everything needed to build and run .NET apps.
- **`dotnet-runtime`:** The .NET runtime for running console and library apps.
- **`dotnet-aspnetcore`:** The ASP.NET Core runtime for running web apps and services.

## Configuration

The workspace sets these global defaults *(in the shell environment)*:

- **Telemetry is opted out** *(`DOTNET_CLI_TELEMETRY_OPTOUT`)*
  and the first-run banner is suppressed *(`DOTNET_NOLOGO`)*.
- The ASP.NET Core development certificate is **not** generated on first run
  *(`DOTNET_GENERATE_ASPNET_CERTIFICATE`)*.
- User state is kept out of `$HOME`:
  the .NET CLI home is relocated under `~/.local` *(`DOTNET_CLI_HOME`)*
  and the NuGet package cache under `~/.cache` *(`NUGET_PACKAGES`)*.
  Global tools *(`dotnet tool install -g`)* install to `~/.local/.dotnet/tools`, which is on the `PATH`.
