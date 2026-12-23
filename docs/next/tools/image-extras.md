---
description: "An opt-in bundle of container-image tools for Kloud Workspace: generate an SBOM, scan images for vulnerabilities, and inspect layers."
see:
  - name: Features
    link: /tools/features
  - name: Docker & Podman
    link: /tools/docker
---

# Image Extras <Badge type="tip" text="installable feature" />

<!--@include: ../partials/feature-not-included.md -->

The `image-extras` feature installs four tools to generate an SBOM, scan container images for known vulnerabilities,
and inspect image layers.

## Installation

Install the bundle using the [features](/tools/features) system:

```sh
# Manual installation
ws-cli feature install image-extras

# Or at boot time
docker run \
  -e WS_FEATURES_ADDITIONAL="image-extras" \
  ghcr.io/kloudkit/workspace:v0.6.2
```

## Typical Workflow

```sh
# Generate a CycloneDX SBOM for an image
syft ghcr.io/kloudkit/workspace:dev -o cyclonedx-json=sbom.cdx.json

# Scan the SBOM against current CVE feeds
grype sbom:sbom.cdx.json --only-fixed

# Second opinion, scanning the image layer by layer
osv-scanner scan image ghcr.io/kloudkit/workspace:dev

# Inspect image layers interactively
dive ghcr.io/kloudkit/workspace:dev
```

## What's Included

The `image-extras` feature installs four CLIs with [pixi](/tools/features#where-features-come-from), linked into
`~/.local/pixi/bin`:

- **[`syft`](https://github.com/anchore/syft):** Generate a Software Bill of Materials *(SBOM)*
  for a container image, directory, or filesystem.
- **[`grype`](https://github.com/anchore/grype):** Vulnerability scanner.
  Reads an SBOM from `syft` *(or scans an image directly)*.
- **[`dive`](https://github.com/wagoodman/dive):** Interactive TUI for exploring a container image's layers
  and discovering bloat.
- **[`osv-scanner`](https://github.com/google/osv-scanner):** Layer-aware vulnerability scanner from Google.
