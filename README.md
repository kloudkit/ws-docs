<!-- markdownlint-disable-next-line MD041 -->
![Kloud Workspace: configured development by KloudKIT](https://raw.githubusercontent.com/kloudkit/ws-meta/main/shared/brand/banner-strip-wordmark-blue.png)

# Kloud Workspace • Documentation

> Documentation for **Kloud Workspace**

[![Stars](https://img.shields.io/github/stars/kloudkit?style=for-the-badge&logo=data%3Aimage%2Fsvg%2Bxml%3Bbase64%2CPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNTYgMjU2Ij4KPHBhdGggZD0iTTIzNS4yNCw4NC4zOGwtMjguMDYsMjMuNjgsOC41NiwzNS4zOWExMy4zNCwxMy4zNCwwLDAsMS01LjA5LDEzLjkxLDEzLjU0LDEzLjU0LDAsMCwxLTE1LC42OUwxNjQsMTM5bC0zMS42NSwxOS4wNmExMy41MSwxMy41MSwwLDAsMS0xNS0uNjksMTMuMzIsMTMuMzIsMCwwLDEtNS4xLTEzLjkxbDguNTYtMzUuMzlMOTIuNzYsODQuMzhhMTMuMzksMTMuMzksMCwwLDEsNy42Ni0yMy41OGwzNi45NC0yLjkyLDE0LjIxLTMzLjY2YTEzLjUxLDEzLjUxLDAsMCwxLDI0Ljg2LDBsMTQuMjEsMzMuNjYsMzYuOTQsMi45MmExMy4zOSwxMy4zOSwwLDAsMSw3LjY2LDIzLjU4Wk04OC4xMSwxMTEuODlhOCw4LDAsMCwwLTExLjMyLDBMMTguMzQsMTcwLjM0YTgsOCwwLDAsMCwxMS4zMiwxMS4zMmw1OC40NS01OC40NUE4LDgsMCwwLDAsODguMTEsMTExLjg5Wm0tLjUsNjEuMTlMMzQuMzQsMjI2LjM0YTgsOCwwLDAsMCwxMS4zMiwxMS4zMmw1My4yNi01My4yN2E4LDgsMCwwLDAtMTEuMzEtMTEuMzFabTczLTEtNTQuMjksNTQuMjhhOCw4LDAsMCwwLDExLjMyLDExLjMybDU0LjI4LTU0LjI4YTgsOCwwLDAsMC0xMS4zMS0xMS4zMloiIHN0eWxlPSJmaWxsOiAjQ0FEM0Y1OyIvPgo8L3N2Zz4%3D&logoColor=c6d0f5&labelColor=414559&color=yellow)](https://github.com/kloudkit/ws-meta/stargazers)
[![Docker](https://img.shields.io/badge/v0.6.2-dockertag?style=for-the-badge&logo=docker&logoColor=c6d0f5&label=docker&labelColor=414559&color=ef9f76)](https://github.com/orgs/kloudkit/packages/container/package/workspace)
[![Documentation](https://img.shields.io/badge/Browse-a?style=for-the-badge&logo=readthedocs&logoColor=c6d0f5&label=Documentation&labelColor=414559&color=85c1dc)](https://ws.kloudkit.com)
[![License](https://img.shields.io/github/license/kloudkit/ws-docs?style=for-the-badge&logo=opensourceinitiative&logoColor=c6d0f5&labelColor=414559&color=8caaee)](https://github.com/kloudkit/ws-docs/blob/main/LICENSE)

---

```sh
# TL;DR: run the workspace
docker run -p 127.0.0.1:8080:8080 ghcr.io/kloudkit/workspace:v0.6.2
```

## Documentation

The full guide is at <https://ws.kloudkit.com>.

### Offline Documentation

To browse the docs offline, run them with Docker:

```sh
docker run -p 8088:80 ghcr.io/kloudkit/ws-docs
```

Then open `http://localhost:8088` in your browser.

The image holds the stable docs only.

On a network that pulls from your own mirrors, point the docs at them when the container starts:

```sh
docker run -p 8088:80 \
  -e WS_DOCS_WORKSPACE_IMAGE=registry.corp.example/kloudkit/workspace \
  -e WS_DOCS_HELM_CHART=oci://registry.corp.example/kloudkit/charts/workspace \
  ghcr.io/kloudkit/ws-docs
```

| Variable                      | Replaces on every page                    |
| ----------------------------- | ----------------------------------------- |
| `WS_DOCS_WORKSPACE_IMAGE`     | `ghcr.io/kloudkit/workspace`              |
| `WS_DOCS_FEATURE_STORE_IMAGE` | `ghcr.io/kloudkit/ws-feature-store`       |
| `WS_DOCS_HELM_CHART`          | `oci://ghcr.io/kloudkit/charts/workspace` |
| `WS_DOCS_HELM_REPO`           | `https://charts.kloudkit.com`             |
| `WS_DOCS_URL`                 | `https://ws.kloudkit.com`                 |

Image values carry no tag: the pages keep their own, so mirror the tags you use.
Links to GitHub stay as they are.
A value may use only letters, digits and `.` `_` `:` `/` `-`; an empty value or any other character stops the
container at startup.
Browsers keep the site's scripts for up to 3 days, so a changed value can take that long to reach a returning visitor.

The rewrite rules are written to `/var/cache/nginx` at startup.
With `--read-only`, mount writable `/var/cache/nginx` and `/var/run` *(e.g. `--tmpfs /var/cache/nginx --tmpfs /var/run`)*.

### Versions

The site serves these versions, all built from `main` on every push:

| Version  | Address    | Pages          | Data                      | Sidebar                             |
| -------- | ---------- | -------------- | ------------------------- | ----------------------------------- |
| `stable` | `/`        | `docs/stable/` | `.vitepress/data/stable/` | `.vitepress/data/stable/sidebar.ts` |
| `next`   | `/next/`   | `docs/next/`   | `.vitepress/data/`        | `.vitepress/_sidebar.ts`            |
| `vX.Y.Z` | `/vX.Y.Z/` | `docs/vX.Y.Z/` | `.vitepress/data/vX.Y.Z/` | `.vitepress/data/vX.Y.Z/sidebar.ts` |

They share the theme, the scripts and `docs/public/`.
An archived version keeps its generated tables as committed partials, and only `env.json` as data.

- Document unreleased changes in `docs/next/`.
- Fix the released docs in `docs/stable/`, and in `docs/next/` too when the fix still applies there.
- Leave `docs/vX.Y.Z/` alone, except to fix what breaks its build. To stop serving a version, delete its two folders.
- Keep an image in `docs/public/` while any version uses it.
- Run `pnpm docs:dev` for `next` and `pnpm docs:dev:stable` for `stable`.

When a workspace version ships, copy `next` over `stable`:

```sh
pnpm docs:release 0.8.0
```

It keeps the previous `stable` as `docs/vX.Y.Z/`, freezes its tables and takes the data from the `ws-meta` tag of that version.
It stops if a fix exists only in `stable`.
For a patch release, when `docs/next/` already describes the version after it, add `--data-only` to keep the stable pages.

The offline image, `ghcr.io/kloudkit/ws-docs`, holds `stable` only.
It is tagged `latest` and with the workspace version it describes, such as `v0.8.0`.
CI publishes it when that version first reaches `main`, and refreshes it monthly.

## Issues & Project Management

All bug reports, feature requests, discussions and project planning live in the central
[`kloudkit/ws-meta`](https://github.com/kloudkit/ws-meta) repository.

Search or open issues there, not in the individual project repositories.

## License

Released under the [**MIT License**](https://github.com/kloudkit/ws-docs/blob/main/LICENSE),
**except** the brand assets listed in [`docs/public/brand/LICENSE`](docs/public/brand/LICENSE).

KloudKIT logos, icons and other brand assets are proprietary and **all rights reserved**;
see [`docs/public/brand/LICENSE`](docs/public/brand/LICENSE).
