#!/usr/bin/env node
/**
 * render-figures.mjs — renders every Mermaid figure used in VT_project.txt into
 * print-ready PNG, SVG, and PDF files.
 *
 * Usage (from the repository root):
 *
 *   node figures/render-figures.mjs                  # all six figures, all formats
 *   node figures/render-figures.mjs --only=2,5       # just Figure 2 and Figure 5
 *   node figures/render-figures.mjs --scale=4        # higher-resolution PNGs
 *   node figures/render-figures.mjs --theme=neutral  # greyscale-friendly for B/W printing
 *   node figures/render-figures.mjs --with-title     # bake the caption into the image
 *   node figures/render-figures.mjs --formats=png    # png | svg | pdf (comma-separated)
 *
 * Output layout:
 *
 *   figures/png/figure-1-development-sequence.png    (raster, for Word/Docs)
 *   figures/svg/figure-1-development-sequence.svg    (vector, scales without blur)
 *   figures/pdf/figure-1-development-sequence.pdf    (vector, one page per figure)
 *   figures/VT_all_figures.pdf                       (all figures, one per page)
 *
 * How it works: the diagrams are rendered by the real Mermaid library inside a
 * headless Chromium page, then captured. Chromium comes from the Playwright
 * install already used by `frontend/`'s end-to-end tests; Mermaid is the vendored
 * bundle in `figures/vendor/mermaid.min.js`, so no network access is needed once
 * that file exists.
 */

import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs/promises';
import path from 'node:path';

const FIGURES_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(FIGURES_DIR, '..');
const MERMAID_BUNDLE = path.join(FIGURES_DIR, 'vendor', 'mermaid.min.js');

/**
 * Playwright lives in `frontend/node_modules`, not next to this script, so it is
 * resolved explicitly rather than through this file's own module path.
 */
function loadChromium() {
  const require = createRequire(path.join(REPO_ROOT, 'frontend', 'package.json'));
  try {
    return require('@playwright/test').chromium;
  } catch {
    try {
      return require('playwright').chromium;
    } catch {
      throw new Error(
        'Could not load Playwright. Run `pnpm install` in frontend/, then ' +
          '`npx playwright install chromium`.',
      );
    }
  }
}

/**
 * The six figures referenced by VT_project.txt, in report order. `id` becomes the
 * output filename, `caption` is the text used in the report (and optionally baked
 * into the image with --with-title).
 */
const FIGURES = [
  {
    number: 1,
    id: 'figure-1-development-sequence',
    caption: 'Figure 1: Frontend-first, backend-later development sequence',
    code: `flowchart TD
    A[Build every page against<br/>in-memory mock data] --> B[Review and accept<br/>the frontend UI]
    B --> C[Freeze the data contracts<br/>the UI actually needs]
    C --> D[Design PostgreSQL schema<br/>+ RLS policies]
    D --> E[Replace mock calls with<br/>real Supabase queries]
    E --> F[Add Cloudinary Edge Functions<br/>for image handling]
    F --> G[Security review and<br/>live verification]`,
  },
  {
    number: 2,
    id: 'figure-2-system-architecture',
    caption: 'Figure 2: System architecture and request boundaries',
    code: `flowchart TB
    subgraph Browser
        SPA[React + TypeScript SPA<br/>Vite build]
    end
    SPA -- "email/password" --> AUTH[Supabase Auth]
    SPA -- "queries under user JWT" --> API[Supabase Data API]
    API --> PG[(PostgreSQL<br/>constraints + RLS + audit)]
    SPA -- "signed request" --> EF[Edge Functions<br/>sign / finalize / delete]
    EF --> PG
    EF -- "server-side only" --> CLOUD[Cloudinary]`,
  },
  {
    number: 3,
    id: 'figure-3-data-model',
    caption: 'Figure 3: Machine-centred data model',
    code: `erDiagram
    DEPARTMENTS ||--o{ MACHINES : "owns"
    MACHINES ||--o{ MACHINE_PARTS : "has installed"
    MACHINE_PARTS ||--o{ PART_REPLACEMENTS : "replaced via"
    MACHINES ||--o{ MAINTENANCE_PLANS : "scheduled under"
    MACHINES ||--o{ MAINTENANCE_RECORDS : "serviced via"
    MACHINES ||--o{ REPAIRS : "repaired via"
    MACHINES ||--o{ ATTACHMENTS : "illustrated by"
    REPAIRS ||--o{ ATTACHMENTS : "documented by"
    PROFILES ||--o{ AUDIT_LOGS : "recorded by"
    PROFILES }o--o{ DEPARTMENTS : "scoped to"`,
  },
  {
    number: 4,
    id: 'figure-4-access-model',
    caption: 'Figure 4: Officer vs. Supervisor access model',
    code: `flowchart TD
    U[Signed-in profile] --> ROLE{Role?}
    ROLE -- Officer --> OD[Authorized set of departments]
    ROLE -- Supervisor --> SD[Exactly one assigned department]
    OD --> O1[View active + archived machines]
    OD --> O2[Create / edit / archive / retire machines]
    OD --> O3[Operate parts, maintenance, repairs, reports]
    SD --> S1[View active records in own department]
    SD --> S2[Operate parts, maintenance, repairs]
    SD -.-> S3[No machine creation, no archived view]
    O1 --> RLS[(PostgreSQL RLS policy check)]
    O2 --> RLS
    O3 --> RLS
    S1 --> RLS
    S2 --> RLS`,
  },
  {
    number: 5,
    id: 'figure-5-lifecycle-states',
    caption: 'Figure 5: Maintenance and repair lifecycle states',
    // The two lifecycles are kept as separate composite states with distinct node
    // ids: they genuinely share state *names* ("In progress", "Completed"), and if
    // the same ids were reused Mermaid would merge them into one graph, implying a
    // maintenance record and a repair share a single state machine. They do not.
    code: `stateDiagram-v2
    state "Maintenance record lifecycle" as MAINT {
        direction TB
        state "Scheduled" as MSch
        state "In progress" as MProg
        state "Completed" as MDone
        state "Cancelled" as MCanc
        [*] --> MSch
        MSch --> MProg : start
        MSch --> MDone : log work directly
        MProg --> MDone : record findings/actions
        MSch --> MCanc : cancel with reason
        MProg --> MCanc : cancel with reason
        MDone --> MProg : reopen
    }
    state "Repair record lifecycle" as REP {
        direction TB
        state "Reported" as RRep
        state "In progress" as RProg
        state "Waiting for parts" as RWait
        state "Completed" as RDone
        state "Cancelled" as RCanc
        [*] --> RRep
        RRep --> RProg : begin repair
        RProg --> RWait : parts unavailable
        RWait --> RProg : parts arrive
        RProg --> RDone : diagnosis + resolution logged
        RRep --> RCanc : cancel
        RWait --> RCanc : cancel
    }`,
  },
  {
    number: 6,
    id: 'figure-6-image-upload-sequence',
    caption: 'Figure 6: Cloudinary image upload sequence',
    code: `sequenceDiagram
    participant Browser
    participant EdgeFn as Edge Function
    participant DB as PostgreSQL (RLS)
    participant Cloudinary

    Browser->>EdgeFn: request a signed upload
    EdgeFn->>DB: verify JWT, profile, role, department, parent record
    DB-->>EdgeFn: authorized / denied
    EdgeFn-->>Browser: short-lived upload signature
    Browser->>Cloudinary: upload (within allowed type/size)
    Cloudinary-->>Browser: public id + upload result
    Browser->>EdgeFn: finalize this attachment
    EdgeFn->>Cloudinary: re-fetch authoritative metadata
    Cloudinary-->>EdgeFn: real format, size, URL
    EdgeFn->>DB: write/replace the attachment row`,
  },
];

function parseArgs(argv) {
  const opts = {
    scale: 3,
    theme: 'default',
    formats: ['png', 'svg', 'pdf'],
    only: null,
    withTitle: false,
    combined: true,
  };
  for (const arg of argv) {
    if (arg === '--with-title') opts.withTitle = true;
    else if (arg === '--no-combined') opts.combined = false;
    else if (arg.startsWith('--scale=')) opts.scale = Number(arg.slice(8));
    else if (arg.startsWith('--theme=')) opts.theme = arg.slice(8);
    else if (arg.startsWith('--formats=')) opts.formats = arg.slice(10).split(',');
    else if (arg.startsWith('--only=')) opts.only = arg.slice(7).split(',').map(Number);
    else throw new Error(`Unknown option: ${arg}`);
  }
  if (!Number.isFinite(opts.scale) || opts.scale < 1 || opts.scale > 8) {
    throw new Error('--scale must be a number between 1 and 8');
  }
  return opts;
}

/**
 * The page shell. Mermaid is injected inline as a classic script (the UMD build is
 * self-contained), so the page never makes a network request and renders identically
 * with or without an internet connection.
 */
function pageHtml(mermaidSource, theme) {
  return `<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
    <style>
      /* A block stage sized to fit-content keeps its box exactly as tall as its
         contents. An inline-block stage adds a few pixels of baseline gap, which is
         enough to push a per-figure PDF onto a blank second page. */
      html, body { margin: 0; padding: 0; background: #ffffff; overflow: hidden; }
      #stage { display: block; width: fit-content; padding: 24px; background: #ffffff; }
      #caption {
        font: 600 15px/1.4 Inter, "Helvetica Neue", Arial, sans-serif;
        color: #0f172a; padding: 0 24px 18px; text-align: center;
      }
      svg { display: block; }
    </style>
    <script>${mermaidSource}</script>
  </head>
  <body>
    <div id="stage"><div id="caption" hidden></div><div id="diagram"></div></div>
    <script>
      window.__ready = (async () => {
        mermaid.initialize({
          startOnLoad: false,
          theme: ${JSON.stringify(theme)},
          securityLevel: 'strict',
          fontFamily: 'Inter, "Helvetica Neue", Arial, sans-serif',
          flowchart: { htmlLabels: true, curve: 'basis', padding: 12, nodeSpacing: 45, rankSpacing: 55 },
          sequence: { useMaxWidth: false, boxMargin: 10, mirrorActors: false },
          er: { useMaxWidth: false, layoutDirection: 'TB', entityPadding: 14 },
          state: { useMaxWidth: false },
        });
        return true;
      })();

      window.__render = async (code, caption) => {
        const target = document.getElementById('diagram');
        const { svg } = await mermaid.render('gen-' + Date.now(), code);
        target.innerHTML = svg;

        const el = target.querySelector('svg');
        // Mermaid emits a responsive svg (width:100%); pin it to its intrinsic
        // viewBox size so the captured bitmap and PDF page are exactly diagram-sized.
        const box = el.viewBox.baseVal;
        el.removeAttribute('style');
        el.setAttribute('width', String(box.width));
        el.setAttribute('height', String(box.height));
        el.style.maxWidth = 'none';

        if (caption) {
          const node = document.getElementById('caption');
          node.textContent = caption;
          node.hidden = false;
        }

        await document.fonts.ready;
        const stage = document.getElementById('stage');
        return {
          svg: el.outerHTML,
          width: Math.ceil(Math.max(stage.scrollWidth, stage.getBoundingClientRect().width)),
          height: Math.ceil(Math.max(stage.scrollHeight, stage.getBoundingClientRect().height)),
        };
      };
    </script>
  </body>
</html>`;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const selected = opts.only
    ? FIGURES.filter((f) => opts.only.includes(f.number))
    : FIGURES;
  if (selected.length === 0) throw new Error('--only matched no figures (valid: 1-6)');

  let mermaidSource;
  try {
    mermaidSource = await fs.readFile(MERMAID_BUNDLE, 'utf8');
  } catch {
    throw new Error(
      `Missing ${path.relative(REPO_ROOT, MERMAID_BUNDLE)}. Download it once with:\n` +
        '  curl -sL -o figures/vendor/mermaid.min.js ' +
        'https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.min.js',
    );
  }

  const wantPng = opts.formats.includes('png');
  const wantSvg = opts.formats.includes('svg');
  const wantPdf = opts.formats.includes('pdf');
  for (const [want, dir] of [
    [wantPng, 'png'],
    [wantSvg, 'svg'],
    [wantPdf, 'pdf'],
  ]) {
    if (want) await fs.mkdir(path.join(FIGURES_DIR, dir), { recursive: true });
  }

  const chromium = loadChromium();
  const browser = await chromium.launch();
  const context = await browser.newContext({
    deviceScaleFactor: opts.scale,
    viewport: { width: 1600, height: 1200 },
  });
  const page = await context.newPage();
  page.on('pageerror', (err) => console.error('  ! page error:', err.message));

  await page.setContent(pageHtml(mermaidSource, opts.theme), { waitUntil: 'load' });
  await page.waitForFunction('window.__ready !== undefined');
  await page.evaluate('window.__ready');

  const combinedPages = [];
  console.log(
    `Rendering ${selected.length} figure(s) — theme "${opts.theme}", PNG scale ${opts.scale}x\n`,
  );

  for (const figure of selected) {
    const label = opts.withTitle ? figure.caption : '';
    const result = await page.evaluate(
      ([code, caption]) => window.__render(code, caption),
      [figure.code, label],
    );

    const stage = page.locator('#stage');
    const written = [];

    if (wantSvg) {
      const file = path.join(FIGURES_DIR, 'svg', `${figure.id}.svg`);
      await fs.writeFile(file, `${result.svg}\n`, 'utf8');
      written.push('svg');
    }

    if (wantPng) {
      const file = path.join(FIGURES_DIR, 'png', `${figure.id}.png`);
      await stage.screenshot({ path: file, scale: 'device' });
      written.push('png');
    }

    if (wantPdf) {
      const file = path.join(FIGURES_DIR, 'pdf', `${figure.id}.pdf`);
      await page.pdf({
        path: file,
        printBackground: true,
        // +2px of slack absorbs Chromium's px-to-inch rounding; pageRanges then
        // guarantees a single-page file even if a diagram still measures long.
        width: `${result.width + 2}px`,
        height: `${result.height + 2}px`,
        pageRanges: '1',
        margin: { top: '0px', right: '0px', bottom: '0px', left: '0px' },
      });
      written.push('pdf');
      combinedPages.push({ figure, ...result });
    }

    console.log(
      `  Figure ${figure.number}  ${String(result.width).padStart(4)}x${String(
        result.height,
      ).padEnd(4)} px  ->  ${written.join(', ')}  (${figure.id})`,
    );

    // Reset the stage so the next figure's caption/diagram starts clean.
    await page.evaluate(() => {
      document.getElementById('diagram').innerHTML = '';
      const caption = document.getElementById('caption');
      caption.textContent = '';
      caption.hidden = true;
    });
  }

  // One combined PDF, A4 portrait, one figure per page — convenient as a single
  // annexure exhibit rather than six separate files.
  if (wantPdf && opts.combined && combinedPages.length > 0) {
    const sections = combinedPages
      .map(
        ({ figure, svg }) => `<section>
            <div class="wrap">${svg}</div>
            <p class="cap">${figure.caption}</p>
          </section>`,
      )
      .join('\n');

    const combined = `<!doctype html>
<html><head><meta charset="utf-8" /><style>
  @page { size: A4 portrait; margin: 18mm 14mm; }
  html, body { margin: 0; background: #fff;
    font-family: Inter, "Helvetica Neue", Arial, sans-serif; }
  section { page-break-after: always; break-after: page; text-align: center; }
  section:last-child { page-break-after: auto; break-after: auto; }
  .wrap { display: flex; justify-content: center; }
  .wrap svg { max-width: 100%; height: auto; }
  .cap { margin-top: 14px; font-size: 12px; font-weight: 600; color: #0f172a; }
</style></head><body>${sections}</body></html>`;

    const combinedFile = path.join(FIGURES_DIR, 'VT_all_figures.pdf');
    const combinedPage = await context.newPage();
    await combinedPage.setContent(combined, { waitUntil: 'load' });
    await combinedPage.pdf({ path: combinedFile, format: 'A4', printBackground: true });
    await combinedPage.close();
    console.log(`\n  Combined  ${combinedPages.length} page(s)  ->  VT_all_figures.pdf`);
  }

  await browser.close();
  console.log(`\nDone. Output in ${path.relative(REPO_ROOT, FIGURES_DIR)}/`);
}

main().catch((error) => {
  console.error(`\nrender-figures failed: ${error.message}`);
  process.exitCode = 1;
});
