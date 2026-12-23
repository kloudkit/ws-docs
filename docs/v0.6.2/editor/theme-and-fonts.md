---
description: "The Catppuccin Frappé theme and the FiraCode, MesloLGS and Victor Mono fonts in Kloud Workspace, and how to change them."
see:
  - name: Editor Settings
    link: /editor/settings
  - name: SSH
    link: /tools/ssh
  - name: Terminal
    link: /editor/terminal
---

# Theme & Fonts

![Design](/home/design.png){.doc-image width=260px}

The workspace comes with the Catppuccin Frappé theme and three fonts, one each for the editor,
the terminal and code comments, served to your browser by the workspace.

## Theme

![Catppuccin](/icons/catppuccin.svg){.doc-image width=300px}

The editor and all colored output use the [*Catppuccin Frappé*][Catppuccin] palette, a dark
pastel theme chosen for readability over long sessions.

### Change the Theme

Open the Command Palette and run `Preferences: Color Theme` to pick another theme.
The choice is saved as the `workbench.colorTheme` setting, `"Catppuccin Frappé"` by default.

To set the theme when a container is first created, merge it into the user settings:

```sh{2-3}
docker run \
  -e WS_EDITOR_SETTINGS_MERGE='{"workbench.colorTheme": "Dark Modern"}' \
  -e WS_EDITOR_COMMENTS_DISABLE_FONT=1 \
  ghcr.io/kloudkit/workspace:v0.6.2
```

The example also turns off the [comment font](#comments), which is tied to the color slot
Catppuccin Frappé uses for comments: in another theme it can land on other code.
Command-line tools with their own Catppuccin Frappé theme, such as `bat`, keep it.

## Fonts

Each font has its own place: FiraCode in the editor, MesloLGS in the terminal and Victor Mono for
comments.

### Change the Fonts

Set the font names in your user settings; run `open-settings` in a terminal to open them.
These are the defaults:

```json
{
  "editor.fontFamily": "Fira Code",
  "editor.fontLigatures": true,
  "editor.fontSize": 14,
  "terminal.integrated.fontFamily": "MesloLGS NF",
  "terminal.integrated.fontSize": 14
}
```

To set them when a container is first created, pass them in `WS_EDITOR_SETTINGS_MERGE`, as for
the theme.
The workspace serves only its three fonts, so install any other font on the computer that runs
your browser.
Keep a Nerd Font in the terminal: the prompt's icons need its glyphs.
Comments stay in Victor Mono whatever `editor.fontFamily` says, until you
[turn the comment font off](#opting-out).

### Editor

![Fira code](/editor/theme-and-fonts/fira-code.svg){.doc-image width=300px}
The editor uses the [FiraCode][] font, for its programming ligatures, which make operators and
symbols easier to read.

### Terminal

The terminal uses [MesloLGS *(nerd)*][MesloLGS], patched with the Nerd Font glyphs the prompt's
icons need.

The Nerd Fonts [cheat sheet](https://www.nerdfonts.com/cheat-sheet) lists every available glyph.

### Comments

Comments use the italic [Victor Mono][], a cursive *(handwriting)* style that sets them apart
from code.
The font follows the color Catppuccin Frappé uses for comments, so punctuation, which shares
that color, uses it too.

#### Opting Out

To disable the custom comments font, set this variable to either `1` or `true`:

- <EnvVar group="editor" name="comments_disable_font" />

```sh{2}
docker run \
  -e WS_EDITOR_COMMENTS_DISABLE_FONT=1 \
  ghcr.io/kloudkit/workspace:v0.6.2
```

The animation below shows comments in the default font and how they appear when the font
is opted out.

![Comment font toggle](/editor/theme-and-fonts/comment-font-toggle.gif){.doc-image-shadow}

## Installing on a Local Machine

A terminal on your own machine that connects to the workspace over SSH draws the prompt with its
own font, so the prompt's icons need a Nerd Font there.
Download [MesloLGS NF][MesloLGS], or any other Nerd Font, install it, and select it in your
terminal's settings:

- **Windows:** Right-click the font file and select `Install`.
- **macOS:** Double-click the font file, then click `Install Font` in the preview window.
- **Linux:** Copy the font file into `~/.local/share/fonts` *(create it if missing)*, then run
  `fc-cache -f`.

To match the workspace in a local editor, install [FiraCode][] and [Victor Mono][] the same way.

## Licenses

The table below lists the preinstalled fonts *(and themes)* and their licenses.

Thanks to the designers of these fonts.

<!--@include: ../partials/fonts.md -->

[Catppuccin]: https://github.com/catppuccin/catppuccin
[FiraCode]: https://github.com/tonsky/FiraCode
[MesloLGS]: https://github.com/romkatv/powerlevel10k-media
[Victor Mono]: https://github.com/rubjo/victor-mono
