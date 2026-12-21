# @firsttris/design

The CSS design tokens, fonts and base styles shared by [haul](https://github.com/firsttris/haul),
[namarr](https://github.com/firsttris/namarr), [spielstand](https://github.com/firsttris/spielstand) and
[stellwerk](https://github.com/Speicherstadt/stellwerk): one set of neutral surfaces, lines and text in a dark and a light
theme, two accents (amber for haul and namarr, cyan for spielstand and stellwerk), Geist and Geist Mono, and WCAG AA
contrast checked in CI for both palettes and both themes. CSS only, no components, no build step.

| File | What it holds |
|---|---|
| `tokens.css` | Custom properties on `:root`: colours (each a `light-dark()` pair) with the amber accent, radii, focus ring, font stacks, and `color-scheme` from `data-theme` |
| `cyan.css` | `tokens.css` with the cyan accent: imports it, then overrides only the accent and what is tinted with it. Import it in place of `tokens.css` |
| `fonts.css` | Geist Variable and Geist Mono Variable, self-hosted through Fontsource |
| `base.css` | Optional base styles in `@layer base`: page, links (colour only), focus ring, shadcn-style checkboxes and radios, native selects with their own arrow (and `appearance: base-select` where supported), `.sr-only` |

## Install

The package is not on npm. Install it from GitHub by its release tag:

```json
"dependencies": {
  "@firsttris/design": "github:firsttris/design#v0.2.0"
}
```

Renovate sees the tag (datasource `github-tags`) and opens a pull request for each new release, `bun.lock` included.
Each release also carries the packed tarball (`…/releases/download/v0.2.0/firsttris-design-0.2.0.tgz`), but Renovate
cannot update a plain tarball URL.

`bun install` (or npm, pnpm) then also installs `@fontsource-variable/geist` and `@fontsource-variable/geist-mono`.

## Theme

Every colour is `light-dark(light, dark)`. The browser resolves it by `color-scheme`, which `tokens.css` sets from
`data-theme` on `<html>`:

| `<html data-theme>` | Theme |
|---|---|
| missing or `"dark"` | dark (the default) |
| `"light"` | light |
| `"auto"` | `color-scheme: light dark`: follows the system, live, without script |

Either resolve Auto in script and set `light`/`dark` (haul, `ui/src/theme.ts`), or set `auto` and let the browser do it
(namarr, from a cookie on the server). `light-dark()` needs Chrome 123, Firefox 120, Safari 17.5; Vite's and Tailwind's
Lightning CSS turn it into a fallback for older targets. Images cannot take `light-dark()`: for those, use the
`[data-theme="light"]` selector plus `@media (prefers-color-scheme: light) { [data-theme="auto"] … }`, as `base.css` does
for the select arrow.

## Palettes

`tokens.css` carries amber, the accent of haul and namarr. `cyan.css` carries cyan, the accent of spielstand and
stellwerk: it imports `tokens.css`, overrides only `--accent*`, `--on-accent`, `--brand`, `--on-brand`, `--selected` and
`--info`, and adds a warning (`--warn`, `--warn-bg`, `--warn-line`). Everything else (surfaces, lines, text, status, shape, type) is the same in all four apps. A cyan app imports
`@firsttris/design/cyan.css` wherever the examples below import `tokens.css`.

The amber values are pinned by a snapshot (`test/__snapshots__`): a palette for another app goes into a file of its own,
and a change to `tokens.css` that is meant for haul and namarr updates the snapshot on purpose
(`bun test --update-snapshots`).

## Use with plain CSS (like haul)

```css
@import "@firsttris/design/fonts.css";
@import "@firsttris/design/tokens.css";
@import "@firsttris/design/base.css"; /* optional */

.card {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius);
}
```

The bundler (Vite) resolves the bare imports. `base.css` sits in `@layer base`, so any unlayered rule of the app wins
over it, whatever its specificity.

## Use with Tailwind v4 (like namarr)

Map the tokens to Tailwind's theme variables under the names the app uses; utilities like `bg-panel` or
`text-muted/60` then work as usual:

```css
@import "tailwindcss";
@import "@firsttris/design/fonts.css";
@import "@firsttris/design/tokens.css";
/* After tailwindcss: its layer order (theme, base, components, utilities) stays, utilities win over base */
@import "@firsttris/design/base.css";

@theme {
  --color-bg: var(--bg);
  --color-panel: var(--surface);
  --color-ink: var(--text);
  --color-muted: var(--muted);
  --color-accent: var(--accent);
  /* … */
  --font-sans: var(--font);
  --font-mono: var(--mono);
}
```

No token takes a name from Tailwind's default theme (`--radius-md`, `--shadow-sm`, `--text-xs` …), so importing
`tokens.css` changes no utility; the test checks it. A role the app maps to different tokens per theme can nest them: `--color-danger: light-dark(var(--err-text), var(--err));`.

## Tokens

Text tokens reach 4.5:1 on every surface, `--control-line` 3:1 on every surface (rows under the pointer, active, chosen and failed
rows and notes included), in both themes
(`test/contrast.test.ts`; this table is checked against `tokens.css` there too).

**Surfaces, from the page up**

| Token | Light | Dark | Use |
|---|---|---|---|
| `--bg` | `#f5f6f8` | `#0f1113` | The page |
| `--sidebar` | `#eceef1` | `#14171a` | The sidebar or navigation bar |
| `--surface` | `#ffffff` | `#15181b` | Cards, panels and fields |
| `--surface-2` | `#fafbfc` | `#181b1f` | Raised boxes inside a surface: buttons, boxes in the sidebar, the options of a select |
| `--table` | `#ffffff` | `#131619` | The body of a table |
| `--table-head` | `#f2f3f5` | `#171a1e` | The head row of a table |
| `--pkg-row` | `#f7f8fa` | `#15181c` | The head row of a group inside a table (haul: a package) |
| `--dialog` | `#ffffff` | `#14171a` | Dialogs and popovers |
| `--chip` | `#e8eaee` | `#1f2328` | Chips, tags, small badges |
| `--active` | `#dde0e5` | `#22262b` | The chosen item: a nav entry, a segment, an option |
| `--hover` | `#e2e5e9` | `#1b1e22` | A row or entry under the pointer |
| `--btn-hover` | `#f0f2f4` | `#1d2025` | A button under the pointer |
| `--selected` | `#fbeed8` | `#2a2418` | Chosen rows (a selection), tinted with the accent |
| `--info-bg` | `#f0f2f5` | `#1b1f24` | The background of a neutral note |
| `--err-bg` | `#fdecea` | `#2a1b18` | The background of an error note |
| `--err-row` | `#fdf1ef` | `#1c1414` | A table row that failed |
| `--code-bg` | `rgb(0 0 0 / 0.06)` | `rgb(0 0 0 / 0.3)` | Inline code and code blocks, over any surface |
| `--backdrop` | `rgb(20 24 30 / 0.35)` | `rgb(5 6 8 / 0.7)` | Behind a modal dialog |
| `--shadow` | `rgb(20 24 30 / 0.18)` | `rgb(0 0 0 / 0.55)` | The colour of shadows under popovers and dialogs |
| `--dialog-shadow` | `0 12px 32px rgb(20 24 30 / 0.18)` | none (transparent) | A dialog's whole shadow: lifted off the page in light, none in dark |

**Lines**

| Token | Light | Dark | Use |
|---|---|---|---|
| `--line` | `#dde0e4` | `#22262b` | Dividers and frames of cards |
| `--line-2` | `#d6dae0` | `#23272c` | Frames of the sidebar and of boxes in it |
| `--line-3` | `#c6ccd3` | `#2d3238` | Frames of buttons and menus: quieter than a field's frame, a button names itself by its text |
| `--line-soft` | `#e8eaed` | `#1d2125` | Lines between rows |
| `--line-hover` | `#a9b0b9` | `#3a4048` | A frame under the pointer |
| `--control-line` | `#79808a` | `#6b727c` | The frame of a field, checkbox or radio: 3:1 on every surface, hovered, active and chosen rows included, so it is seen without its text (WCAG 1.4.11) |
| `--err-line` | `#f3c4bc` | `#4a2a24` | An error frame |

**Bars and meters**

| Token | Light | Dark | Use |
|---|---|---|---|
| `--track` | `#e1e4e8` | `#262a30` | The empty part of a progress bar |
| `--wait-bar` | `#b9bfc7` | `#3a3f46` | A bar that waits |
| `--bar-2` | `#737c8a` | `#7a8494` | A second series in a bar or chart |

**Text, from strongest to faintest (each 4.5:1 on every surface, WCAG 1.4.3)**

| Token | Light | Dark | Use |
|---|---|---|---|
| `--text-strong` | `#0e1013` | `#f5f6f7` | Headings, hover and the chosen item |
| `--text` | `#1c1f23` | `#e7e9ec` | Body text |
| `--text-2` | `#262a2f` | `#dfe2e6` | Text in tables |
| `--text-3` | `#3b4148` | `#c3c8cf` | Secondary text, text on chips |
| `--muted` | `#4f5660` | `#aab0b8` | Labels, navigation |
| `--muted-2` | `#59606a` | `#9aa1ab` | Hints, column heads |
| `--dim` | `#5c636d` | `#8b929c` | The faintest text: versions, timestamps |

**Accent: amber**

| Token | Light | Dark | Use |
|---|---|---|---|
| `--accent` | `#965200` | `#f0a43a` | The accent as text, links, frames and focus: darker in light, so it reads on white |
| `--accent-hover` | `#7a4300` | `#ffc36e` | The accent under the pointer |
| `--accent-fill` | `#e8952f` | `#f0a43a` | The accent as a fill: primary buttons, checked boxes; a shade deeper in light |
| `--accent-fill-hover` | `#d9831c` | `#ffc36e` |  |
| `--on-accent` | `#1a1208` | `#16130e` | Text and icons on --accent-fill |
| `--brand` | `#f0a43a` | same | The logo: the same amber in both themes, with dark ink on it |
| `--on-brand` | `#14171a` | same |  |

**Accent: cyan (cyan.css)**

| Token | Light | Dark | Use |
|---|---|---|---|
| `--accent` | `#0a6a8e` | `#7fd0ee` | The accent as text, links, frames and focus |
| `--accent-hover` | `#085874` | `#a9e1f5` | The accent under the pointer |
| `--accent-fill` | `#0a6a8e` | `#7fd0ee` | The accent as a fill: primary buttons, checked boxes |
| `--accent-fill-hover` | `#085874` | `#a9e1f5` |  |
| `--on-accent` | `#ffffff` | `#0c1418` | Text and icons on --accent-fill |
| `--brand` | `#7fd0ee` | same | The logo: the same cyan in both themes, with dark ink on it |
| `--on-brand` | `#0c1418` | same |  |
| `--selected` | `#dbeff7` | `#11272f` | Chosen rows, tinted with cyan |
| `--info` | `#0a6a8e` | `#7fd0ee` | Information takes the accent: one accent colour, no extra blue |
| `--warn` | `#7d5200` | `#f0b65a` | Added: warning text and icons, 4.5:1 on every surface. In amber the accent says "look here"; with cyan a warning needs its own colour |
| `--warn-bg` | `#fbf0d8` | `#2b2212` | Added: the background of a warning note |
| `--warn-line` | `#e2c684` | `#5c4722` | Added: the frame of a warning note |

**Status (text and icons; each 4.5:1 on every surface)**

| Token | Light | Dark | Use |
|---|---|---|---|
| `--ok` | `#186b3b` | `#6fcf97` | Done, healthy |
| `--err` | `#b8321f` | `#f07a6a` | Failed: text, icons, frames |
| `--err-text` | `#a12c1b` | `#f5b3a8` | Error text on --err-bg and on tints of --err (4.5:1 where --err in light falls short) |
| `--info` | `#1a5dab` | `#5fb3ff` | Information, links to help |

**Shape**

| Token | Light | Dark | Use |
|---|---|---|---|
| `--radius` | `12px` | same | Cards, panels, dialogs |
| `--radius-control` | `8px` | same | Fields, buttons, menus, nav entries |
| `--radius-item` | `6px` | same | Options in a list, small boxes |
| `--radius-check` | `4px` | same | Checkboxes |

**Focus**

| Token | Light | Dark | Use |
|---|---|---|---|
| `--focus-ring` | `2px solid var(--accent)` | same | The ring around the element with keyboard focus: outline: var(--focus-ring) |
| `--focus-offset` | `2px` | same |  |

**Type (fonts.css loads both faces)**

| Token | Light | Dark | Use |
|---|---|---|---|
| `--font` | `"Geist Variable", "Geist", system-ui, sans-serif` | same |  |
| `--mono` | `"Geist Mono Variable", "Geist Mono", ui-monospace, monospace` | same |  |

## Development

Requires [Bun](https://bun.sh/) 1.4.

```sh
bun install
bun run lint   # Biome
bun test       # contrast of every pair in both themes, README table in sync
```

Releases: bump `version` in `package.json`, merge, then push a tag `v<version>`. The release workflow runs the checks,
packs the tarball with `npm pack` and attaches it to a GitHub release.

## License

[AGPL-3.0-only](LICENSE), like haul and namarr. The Geist fonts come from their Fontsource packages under the SIL Open
Font License 1.1.
