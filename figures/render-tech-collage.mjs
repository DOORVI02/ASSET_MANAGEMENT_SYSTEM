#!/usr/bin/env node
/**
 * render-tech-collage.mjs — builds Figure 7, the technology-stack collage, from
 * the logo files dropped into `figures/logos/`.
 *
 * Two images come out of one run:
 *
 *   figures/png/figure-7-technology-stack.png    grouped + labelled (report figure)
 *   figures/png/figure-7b-technology-collage.png logo-only mosaic (cover / divider)
 *
 * Usage (from the repository root):
 *
 *   node figures/render-tech-collage.mjs             # both images, png + pdf
 *   node figures/render-tech-collage.mjs --list      # print the expected filenames
 *   node figures/render-tech-collage.mjs --scale=4   # higher-resolution PNGs (1-8)
 *   node figures/render-tech-collage.mjs --formats=png
 *   node figures/render-tech-collage.mjs --cols=5    # mosaic columns (default 6)
 *   node figures/render-tech-collage.mjs --dark      # mosaic on the dark brand ground
 *
 * Drop each logo in `figures/logos/` named after its `id` below, in any of
 * .svg .png .webp .avif .jpg .jpeg — for example `figures/logos/react.svg`.
 * SVG is best (it scales without blurring); a transparent PNG is the next best.
 * Anything still missing renders as a labelled dashed placeholder, so the figure
 * is usable before every logo has arrived and improves as files land.
 */

import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs/promises';
import path from 'node:path';

const FIGURES_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(FIGURES_DIR, '..');
const LOGOS_DIR = path.join(FIGURES_DIR, 'logos');
const EXTS = ['.svg', '.png', '.webp', '.avif', '.jpg', '.jpeg'];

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
 * The stack as the report describes it, grouped by the layer each piece belongs
 * to. `id` is both the expected logo filename and the collage's sort key.
 */
const GROUPS = [
  {
    group: 'Interface layer',
    items: [
      ['react', 'React', '19.1', 'Component-based UI'],
      ['typescript', 'TypeScript', '5.9', 'Compile-time type safety'],
      ['vite', 'Vite', '7.3', 'Dev server and production build'],
      ['tailwindcss', 'Tailwind CSS', '4.1', 'Utility-first styling and theming'],
      ['shadcn-ui', 'shadcn/ui', '—', 'Component layer over Radix'],
      ['radix-ui', 'Radix UI', '1.x', 'Accessible dialogs, tabs, selects'],
      ['lucide', 'Lucide', '0.545', 'Icon set'],
      ['wouter', 'Wouter', '3.3', 'Client-side routing'],
    ],
  },
  {
    group: 'State, forms and data shaping',
    items: [
      ['tanstack-query', 'TanStack Query', '5.90', 'Server-state cache and invalidation'],
      ['react-hook-form', 'React Hook Form', '7.55', 'Form state'],
      ['zod', 'Zod', '3.25', 'Schema validation'],
      ['recharts', 'Recharts', '2.15', 'Dashboard charts', 'nomark'],
    ],
  },
  {
    group: 'Backend and authorization',
    items: [
      ['supabase', 'Supabase', '2.110', 'Auth, data API, hosting'],
      ['postgresql', 'PostgreSQL', '15', 'Relational store, RLS, views, triggers'],
      ['deno', 'Deno', '—', 'Runtime for the Edge Functions'],
      ['cloudinary', 'Cloudinary', '—', 'Image storage and delivery'],
    ],
  },
  {
    group: 'Tooling, quality and delivery',
    items: [
      ['nodejs', 'Node.js', '22', 'Local runtime for every script'],
      ['pnpm', 'pnpm', '9', 'Package management'],
      ['git', 'Git', '—', 'Version control'],
      ['github', 'GitHub', '—', 'Repository hosting'],
      ['eslint', 'ESLint', '10', 'Static analysis, zero-warning gate'],
      ['prettier', 'Prettier', '3.9', 'Formatting gate'],
      ['vitest', 'Vitest', '4.1', 'Unit and component tests'],
      ['testing-library', 'Testing Library', '16.3', 'Component testing from the user’s view'],
      ['playwright', 'Playwright', '1.62', 'Browser-level end-to-end tests'],
      ['vscode', 'VS Code', '—', 'Editor'],
    ],
  },
];

const ALL = GROUPS.flatMap((g) =>
  g.items.map(([id, name, version, role, mark]) => ({
    id,
    name,
    version,
    role,
    group: g.group,
    // 'nomark': the project publishes no logo, so don't chase one or report it missing.
    nomark: mark === 'nomark',
  })),
);

const MIME = {
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
};

/** Finds a logo for `id` and returns it as a data URI, or null when absent. */
async function findLogo(id) {
  for (const ext of EXTS) {
    const file = path.join(LOGOS_DIR, `${id}${ext}`);
    try {
      const buf = await fs.readFile(file);
      return { uri: `data:${MIME[ext]};base64,${buf.toString('base64')}`, ext };
    } catch {
      /* try the next extension */
    }
  }
  return null;
}

const CSS = `
:root{ --fg:hsl(215 28% 17%); --muted:hsl(215 16% 45%); --border:hsl(214 20% 88%);
  --bg:hsl(210 20% 98%); --primary:hsl(213 85% 28%); --dark:hsl(215 40% 9%); }
*{box-sizing:border-box;margin:0;padding:0}
body{font:13px/1.45 Inter,"Helvetica Neue",Arial,sans-serif;color:var(--fg);background:#fff}
#stage{display:block;width:fit-content;padding:26px;background:#fff}
.cap{font:700 15.5px/1.4 Inter,Arial,sans-serif;padding:0 2px 4px}
.sub{font:12px/1.5 Inter,Arial,sans-serif;color:var(--muted);padding:0 2px 16px;max-width:900px}
.board{border:1px solid var(--border);border-radius:12px;background:var(--bg);padding:16px;display:flex;flex-direction:column;gap:14px}
.group{background:#fff;border:1px solid var(--border);border-radius:10px;padding:12px 13px}
.ghead{display:flex;align-items:center;gap:9px;margin-bottom:11px}
.ghead b{font-size:12px;font-weight:800;text-transform:uppercase;letter-spacing:.1em;color:var(--primary)}
.ghead span{flex:1;height:1px;background:var(--border)}
.ghead small{font-size:10.5px;color:var(--muted);font-weight:600}
.grid{display:grid;grid-template-columns:repeat(5,1fr);gap:10px}
.item{border:1px solid var(--border);border-radius:9px;padding:11px 10px;display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;background:#fff}
.logo{height:44px;width:100%;display:flex;align-items:center;justify-content:center}
.logo img{height:44px;width:100%;object-fit:contain}
.wordmark{height:44px;width:100%;display:flex;align-items:center;justify-content:center;
  font:700 15px/1 Georgia,"Times New Roman",serif;color:var(--fg);letter-spacing:-.01em}
.ph{height:44px;width:100%;border:1.5px dashed var(--border);border-radius:7px;display:flex;align-items:center;
  justify-content:center;font:700 10px Inter,Arial,sans-serif;color:var(--muted);background:var(--bg);letter-spacing:.03em}
.nm{font-size:11.5px;font-weight:700;line-height:1.25}
.vr{font:600 9.5px ui-monospace,Menlo,monospace;color:var(--primary);background:hsl(213 85% 28% / .08);border-radius:9px;padding:1px 6px}
.rl{font-size:10px;color:var(--muted);line-height:1.35}
.foot{font-size:10.5px;color:var(--muted);padding:12px 2px 0;max-width:900px;line-height:1.5}

/* logo-only mosaic */
.mosaic{border-radius:14px;padding:22px;display:flex;flex-wrap:wrap;justify-content:center;
  gap:14px;border:1px solid var(--border);background:var(--bg)}
.mosaic.dark{background:var(--dark);border-color:var(--dark)}
.cell{background:#fff;border:1px solid var(--border);border-radius:11px;height:96px;display:flex;
  align-items:center;justify-content:center;padding:14px;flex:0 0 var(--cell)}
.mosaic.dark .cell{background:rgba(255,255,255,.96);border-color:rgba(255,255,255,.18)}
.cell img{height:100%;width:100%;object-fit:contain}
.cell .ph{border:none;background:none;font-size:11.5px;color:var(--muted);height:auto}
`;

function itemHtml({ name, version, role, logo, nomark }) {
  const art = logo
    ? `<div class="logo"><img src="${logo.uri}" alt="${name}" /></div>`
    : nomark
      ? `<div class="wordmark">${name}</div>`
      : `<div class="ph">${name.toUpperCase()}</div>`;
  return `<div class="item">${art}
    <p class="nm">${name}</p>
    ${version && version !== '—' ? `<span class="vr">v${version}</span>` : ''}
    <p class="rl">${role}</p>
  </div>`;
}

function labelledHtml(items, missing) {
  const groups = GROUPS.map((g) => {
    const rows = g.items
      .map(([id]) => items.find((i) => i.id === id))
      .filter(Boolean)
      .map(itemHtml)
      .join('');
    return `<div class="group">
      <div class="ghead"><b>${g.group}</b><span></span><small>${g.items.length} pieces</small></div>
      <div class="grid">${rows}</div>
    </div>`;
  }).join('');

  return `<!doctype html><html><head><meta charset="utf-8" /><style>${CSS}
  #stage{width:1120px}</style></head><body><div id="stage">
    <p class="cap">Figure 7: Technology stack of the Plant Maintenance and Machine Asset Register System</p>
    <p class="sub">Every technology actually used in the build, grouped by the layer it belongs to.
      Reading the four bands top to bottom traces one request: the interface layer renders it, the
      state layer caches and validates it, the backend layer authorizes and stores it, and the
      tooling band is what keeps all three verifiable.</p>
    <div class="board">${groups}</div>
    ${
      missing.length
        ? `<p class="foot"><b>Awaiting logo files:</b> ${missing.join(', ')} — drop each as
           <code>figures/logos/&lt;name&gt;.svg</code> (or .png) and re-run
           <code>node figures/render-tech-collage.mjs</code>.</p>`
        : ''
    }
  </div></body></html>`;
}

function mosaicHtml(items, cols, dark) {
  const cells = items
    .map(({ name, logo, nomark }) =>
      logo
        ? `<div class="cell"><img src="${logo.uri}" alt="${name}" /></div>`
        : `<div class="cell"><span class="${nomark ? 'wordmark' : 'ph'}">${name}</span></div>`,
    )
    .join('');
  return `<!doctype html><html><head><meta charset="utf-8" /><style>${CSS}
  #stage{width:${cols * 150 + 96}px}
  .mosaic{--cell:${Math.floor((cols * 150 - 2 - (cols - 1) * 14) / cols)}px}</style></head><body><div id="stage">
    <p class="cap">Figure 7(b): Technology stack &mdash; logo collage</p>
    <div class="mosaic ${dark ? 'dark' : ''}">${cells}</div>
  </div></body></html>`;
}

function parseArgs(argv) {
  const opts = { scale: 3, formats: ['png', 'pdf'], cols: 6, dark: false, list: false };
  for (const arg of argv) {
    if (arg === '--list') opts.list = true;
    else if (arg === '--dark') opts.dark = true;
    else if (arg.startsWith('--scale=')) {
      const n = Number(arg.slice(8));
      if (!Number.isFinite(n) || n < 1 || n > 8) throw new Error('--scale must be 1-8');
      opts.scale = n;
    } else if (arg.startsWith('--cols=')) {
      const n = Number(arg.slice(7));
      if (!Number.isFinite(n) || n < 3 || n > 10) throw new Error('--cols must be 3-10');
      opts.cols = n;
    } else if (arg.startsWith('--formats=')) {
      opts.formats = arg.slice(10).split(',').map((f) => f.trim().toLowerCase());
      const bad = opts.formats.filter((f) => !['png', 'pdf'].includes(f));
      if (bad.length) throw new Error(`Unknown format(s): ${bad.join(', ')} (png | pdf)`);
    } else throw new Error(`Unknown argument: ${arg}`);
  }
  return opts;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));

  if (opts.list) {
    console.log(`Drop these into ${path.relative(REPO_ROOT, LOGOS_DIR)}/ — .svg preferred, .png fine:\n`);
    for (const g of GROUPS) {
      console.log(`  ${g.group}`);
      for (const [id, name] of g.items) console.log(`    ${(id + '.svg').padEnd(24)} ${name}`);
      console.log('');
    }
    console.log(`${ALL.length} logo files in total.`);
    return;
  }

  await fs.mkdir(LOGOS_DIR, { recursive: true });
  const items = [];
  for (const tech of ALL) items.push({ ...tech, logo: await findLogo(tech.id) });
  const missing = items.filter((i) => !i.logo && !i.nomark).map((i) => `${i.id}.svg`);
  const found = items.filter((i) => i.logo).length;
  const nomark = items.filter((i) => i.nomark).length;
  console.log(
    `Logos found: ${found}/${items.length - nomark}` +
      (nomark ? ` (${nomark} set typographically — no logo is published)` : ''),
  );
  if (missing.length) console.log(`Missing: ${missing.join(', ')}\n`);

  const wantPng = opts.formats.includes('png');
  const wantPdf = opts.formats.includes('pdf');
  if (wantPng) await fs.mkdir(path.join(FIGURES_DIR, 'png'), { recursive: true });
  if (wantPdf) await fs.mkdir(path.join(FIGURES_DIR, 'pdf'), { recursive: true });

  const chromium = loadChromium();
  const browser = await chromium.launch();
  const context = await browser.newContext({
    deviceScaleFactor: opts.scale,
    viewport: { width: 1400, height: 1200 },
  });
  const page = await context.newPage();

  for (const [id, html] of [
    ['figure-7-technology-stack', labelledHtml(items, missing)],
    ['figure-7b-technology-collage', mosaicHtml(items, opts.cols, opts.dark)],
  ]) {
    await page.setContent(html, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    const size = await page.evaluate(() => {
      const el = document.getElementById('stage');
      return { width: Math.ceil(el.scrollWidth), height: Math.ceil(el.scrollHeight) };
    });
    if (wantPng) {
      await page.locator('#stage').screenshot({
        path: path.join(FIGURES_DIR, 'png', `${id}.png`),
        scale: 'device',
      });
    }
    if (wantPdf) {
      await page.pdf({
        path: path.join(FIGURES_DIR, 'pdf', `${id}.pdf`),
        printBackground: true,
        width: `${size.width + 2}px`,
        height: `${size.height + 2}px`,
        pageRanges: '1',
        margin: { top: '0px', right: '0px', bottom: '0px', left: '0px' },
      });
    }
    console.log(`  ${String(size.width).padStart(4)}x${String(size.height).padEnd(4)} px  ->  ${id}`);
  }

  await browser.close();
  console.log('\nDone.');
}

main().catch((err) => {
  console.error(`\nrender-tech-collage.mjs failed: ${err.message}`);
  process.exitCode = 1;
});
