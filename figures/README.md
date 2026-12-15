# Report figures

Everything visual in `../VT_project.txt`, plus the three scripts that produce it
and the one that builds the paste-ready report.

| Figures | What they are                     | Renderer                    |
| ------- | --------------------------------- | --------------------------- |
| 1-6     | Mermaid diagrams                  | `render-figures.mjs`        |
| 7, 7(b) | Technology-stack collage          | `render-tech-collage.mjs`   |
| 8-21    | Annotated mocks of every screen   | `render-screens.mjs`        |

## What's here

| Path                     | Contents                                                          |
| ------------------------ | ----------------------------------------------------------------- |
| `png/`                   | High-resolution raster (3× device scale) — paste into Word/Canva   |
| `svg/`                   | Vector, Figures 1-6 only — scales without blurring                |
| `pdf/`                   | One single-page PDF per figure                                    |
| `VT_all_figures.pdf`     | Figures 1-6, one per A4 page, with captions — annexure-ready      |
| `VT_all_screens.pdf`     | Figures 8-21, one screen per A4 page with its legend              |
| `render-figures.mjs`     | Figures 1-6; the Mermaid source for all six lives here            |
| `render-tech-collage.mjs`| Figure 7 and 7(b), built from the logo files in `logos/`          |
| `render-screens.mjs`     | Figures 8-21; the screen mocks are defined here as HTML/CSS       |
| `build-report.mjs`       | Builds `../VT_REPORT.txt` and `../VT_REPORT.html` from the master |
| `logos/`                 | Drop-in technology logos for Figure 7 — see `logos/README.md`     |
| `vendor/mermaid.min.js`  | Vendored Mermaid 11 UMD bundle, so rendering works offline         |

## Building the report itself

`../VT_project.txt` is the master you edit. It is hard-wrapped at ~76 columns,
which is comfortable to edit and awkward to paste: a canvas tool honours every
newline, so a wrapped paragraph arrives pre-broken at the wrong width. So:

```sh
node figures/build-report.mjs
```

writes two derived files at the repository root:

| File             | Use it for                                                                |
| ---------------- | ------------------------------------------------------------------------- |
| `VT_REPORT.txt`  | Copy-paste into Canva, Slides, or anything that re-flows text itself —    |
|                  | every paragraph is one single line, no hard wraps anywhere                |
| `VT_REPORT.html` | Open in a browser, select all, copy → paste into Word/Docs with the       |
|                  | formatting intact: Times New Roman 12 pt, 24 pt line spacing, justified,  |
|                  | real tables, and all 21 figures placed inline                             |

Both are regenerated from scratch on every run, so never edit them by hand —
edit `VT_project.txt` and re-run. Typography is adjustable:

```sh
node figures/build-report.mjs --font-size=12pt --line-height=24pt
node figures/build-report.mjs --letter-spacing=0.2pt   # default: normal
node figures/build-report.mjs --font="Times New Roman"
node figures/build-report.mjs --no-figures             # captions only, no images
```

Current figure sizes (logical px, before the 3× PNG scale):

| Figure | File                                | Size      |
| -----: | ----------------------------------- | --------- |
|      1 | `figure-1-development-sequence`     | 312×946   |
|      2 | `figure-2-system-architecture`      | 700×527   |
|      3 | `figure-3-data-model`               | 1335×888  |
|      4 | `figure-4-access-model`             | 1777×721  |
|      5 | `figure-5-lifecycle-states`         | 1301×709  |
|      6 | `figure-6-image-upload-sequence`    | 1196×593  |

## Regenerating the figures

Run from the repository root. Figures 1-6:

```sh
node figures/render-figures.mjs                  # all six figures, all formats
node figures/render-figures.mjs --only=2,5       # just Figure 2 and Figure 5
node figures/render-figures.mjs --scale=4        # larger PNGs (1-8, default 3)
node figures/render-figures.mjs --theme=neutral  # greyscale-friendly for B/W printing
node figures/render-figures.mjs --formats=png    # png | svg | pdf, comma-separated
node figures/render-figures.mjs --with-title     # bake the caption into the image
node figures/render-figures.mjs --no-combined    # skip VT_all_figures.pdf
```

Figure 7 (technology collage):

```sh
node figures/render-tech-collage.mjs             # both variants, png + pdf
node figures/render-tech-collage.mjs --list      # print the expected logo filenames
node figures/render-tech-collage.mjs --cols=5    # mosaic columns (default 6)
node figures/render-tech-collage.mjs --dark      # mosaic on the dark brand ground
```

Figures 8-21 (screen mocks):

```sh
node figures/render-screens.mjs                  # all fourteen screens, png + pdf
node figures/render-screens.mjs --only=10,11     # just Figure 10 and Figure 11
node figures/render-screens.mjs --scale=4        # larger PNGs (1-8, default 3)
node figures/render-screens.mjs --no-combined    # skip VT_all_screens.pdf
```

Each screen figure bakes its own numbered legend underneath the mock, so the
image explains the screen without depending on the surrounding prose. The mocks
are HTML/CSS in the application's own colour tokens — which is why they have no
`svg/` output: there is no vector source to export.

> Running `render-screens.mjs` with `--only=` also rewrites `VT_all_screens.pdf`
> with just the selected screens. Re-run it with no arguments before submitting.

## How it works

The diagrams are rendered by the real Mermaid library inside a headless Chromium
page, then captured — so what you get is exactly what Mermaid draws, not an
approximation.

- **Chromium** comes from the Playwright install in `frontend/node_modules`. If
  the script reports it cannot launch a browser, run `npx playwright install
  chromium` from `frontend/`.
- **Mermaid** is the vendored UMD bundle in `vendor/`, injected inline. Nothing
  is fetched at render time, so the script works with no network connection. To
  refresh that bundle:

  ```sh
  curl -sL -o figures/vendor/mermaid.min.js \
    https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.min.js
  ```

## Editing a figure

- **Figures 1-6:** the Mermaid source is the `FIGURES` array near the top of
  `render-figures.mjs`. Edit it there, re-run the script, and **make the same
  edit to the matching FIGURE block in `../VT_project.txt`** so the report text
  and the rendered images do not drift apart.
- **Figure 7:** edit the `GROUPS` array in `render-tech-collage.mjs` to add,
  remove, or re-describe a technology; add its logo to `logos/` under the same
  `id`.
- **Figures 8-21:** edit the `SCREENS` array in `render-screens.mjs`. Each entry
  is `{ number, id, caption, route, nav, frame, legend }` — `frame` is the mock,
  built from the small helper functions above it (`sidebar`, `topbar`,
  `pageHeader`, `toolbar`, `table`, `card`, `rows`, `tabs`, `field`, …), and
  `legend` is the numbered notes printed under the image. A callout is placed by
  dropping `${dot(n)}` inside a positioned element, or `${idot(n)}` inline where
  the element cannot be positioned.

After changing any figure, re-run `node figures/build-report.mjs` so
`../VT_REPORT.html` picks the new image up.

## Note on version control

`vendor/mermaid.min.js` is a 3.4 MB third-party bundle. Committing it keeps
rendering reproducible offline; if you would rather not have it in Git history,
add `figures/vendor/` to `.gitignore` and re-download it with the `curl` command
above when needed.
