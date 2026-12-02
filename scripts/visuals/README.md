# Visuals

Records the screenshots, GIFs and videos of the editor, and renders the Excalidraw diagrams, into
`docs/public`.
Each run starts a throwaway workspace container with the sample project in `fixture/`, drives it
with Playwright, and encodes the result with ffmpeg, gifski, pngquant and oxipng.
Everything runs in containers, so it only needs Docker.

```sh
pnpm visuals hero port-share
pnpm visuals ports-view --image ghcr.io/kloudkit/workspace:v0.6.2
pnpm visuals port-share --ws-cli ../ws-cli/ws-cli
pnpm visuals diagrams
```

- `--image` picks the workspace image *(default `ghcr.io/kloudkit/workspace:latest`)*.
- `--ws-cli` mounts a ws-cli binary over the image's own, to record a change before it is released.

To record on GitHub instead, run the **Record Visuals** workflow from the Actions tab.
It takes the image and the visuals to record, and opens a PR with the new files.

## Scenes

Each file in `scenes/` is one visual:

| Field             | Meaning                                                                                       |
| ----------------- | --------------------------------------------------------------------------------------------- |
| `outputs`         | Paths under `docs/public`: `.png` for a screenshot, `.gif`, `.webm` or `.mp4` for a recording |
| `viewport`        | `width`, `height` and an optional `scale`                                                     |
| `fps`, `gif`      | Frame rate, and the GIF's `width` and `quality`                                               |
| `env`, `settings` | Workspace variables and editor settings for the run                                           |
| `shell`           | Commands run in the project before the browser opens                                          |
| `setup(ed)`       | Arranges the editor; not recorded                                                             |
| `play(ed)`        | The recorded part; without it, the scene is one screenshot                                    |
| `clip(ed)`        | The region to capture; the whole viewport when absent                                         |

`ed` comes from `lib/editor.mjs`: `open`, `click`, `type`, `hold`, `toggleTerminal` and the rest.
Recordings show a drawn cursor, since a headless browser has none; set `cursor: false` to hide it.

## Diagrams

`pnpm visuals diagrams` renders every `.excalidraw` file in `docs/public` to the PNG beside it.
Edit a diagram at [excalidraw.com](https://excalidraw.com) and save it back over the `.excalidraw` file.
