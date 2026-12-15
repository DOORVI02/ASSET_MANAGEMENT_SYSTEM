#!/usr/bin/env node
/**
 * build-report.mjs — turns the wrapped master report (VT_project.txt) into the two
 * forms that are actually convenient to paste somewhere:
 *
 *   VT_REPORT.txt    every paragraph on ONE line, no hard wraps — paste into Canva,
 *                    Google Slides, or any editor that re-flows text itself
 *   VT_REPORT.html   the same content styled Times New Roman 12 pt with 24 pt line
 *                    spacing, tables as real tables and every figure placed inline —
 *                    open it in a browser, select all, copy, paste into Word/Docs
 *
 * VT_project.txt stays the single source you edit; re-run this after every edit.
 *
 * Usage (from the repository root):
 *
 *   node figures/build-report.mjs
 *   node figures/build-report.mjs --line-height=24pt   # 24pt is the default
 *   node figures/build-report.mjs --font-size=12pt     # 12pt is the default
 *   node figures/build-report.mjs --letter-spacing=0.2pt
 *   node figures/build-report.mjs --font="Times New Roman"
 *   node figures/build-report.mjs --no-figures         # omit the <img> tags
 *
 * Why hard wraps are a problem in the first place: a wrapped paragraph is a stack of
 * separate lines, and a canvas tool treats each newline as a line break it must
 * honour — so the text arrives pre-broken at the wrong width and every line has to be
 * rejoined by hand. One paragraph per line lets the target re-wrap it correctly.
 */

import { fileURLToPath } from 'node:url';
import fs from 'node:fs/promises';
import path from 'node:path';

const FIGURES_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(FIGURES_DIR, '..');
const SOURCE = path.join(REPO_ROOT, 'VT_project.txt');

/** Figure number -> rendered PNG, for the blocks that don't name their own file. */
const FIGURE_IMAGES = {
  1: 'figures/png/figure-1-development-sequence.png',
  2: 'figures/png/figure-2-system-architecture.png',
  3: 'figures/png/figure-3-data-model.png',
  4: 'figures/png/figure-4-access-model.png',
  5: 'figures/png/figure-5-lifecycle-states.png',
  6: 'figures/png/figure-6-image-upload-sequence.png',
};

/* ------------------------------------------------------------------ *
 * Parsing. The master file is plain text with a handful of conventions;
 * this turns it into a block list so each block can be re-emitted in the
 * form the target format wants.
 * ------------------------------------------------------------------ */

const isRule = (line) => /^(=|-){3,}\s*$/.test(line);
const isTableRow = (line) => line.trimStart().startsWith('|');
const isBullet = (line) => /^\s*([-*]|\d+\.)\s+/.test(line);
const isFigureStart = (line) => /^---\s*FIGURE\s+([\dA-Za-z()]+)/.test(line);
const isFigureEnd = (line) => /^---\s*END FIGURE/.test(line);

function parse(text) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  let i = 0;

  const flushParagraph = (buf) => {
    if (buf.length) blocks.push({ type: 'p', text: buf.join(' ').replace(/\s+/g, ' ').trim() });
  };

  while (i < lines.length) {
    const line = lines[i];

    if (line.trim() === '') {
      i += 1;
      continue;
    }

    // A heading is a line followed by a rule of = or - characters.
    if (i + 1 < lines.length && isRule(lines[i + 1]) && line.trim() !== '') {
      const level = lines[i + 1].trim().startsWith('=') ? 1 : 2;
      blocks.push({ type: 'h', level, text: line.trim() });
      i += 2;
      continue;
    }

    // A banner heading: rule, text, rule (used for the chapter titles).
    if (isRule(line) && i + 2 < lines.length && isRule(lines[i + 2])) {
      blocks.push({ type: 'h', level: 1, text: lines[i + 1].trim() });
      i += 3;
      continue;
    }
    if (isRule(line)) {
      i += 1;
      continue;
    }

    // Numbered section headings ("5.8.1 Sign in, and password recovery") carry no
    // underline, so they are recognised by shape instead.
    if (/^\d+(\.\d+){1,2}\s+\S/.test(line) && line.trim().length < 90) {
      blocks.push({ type: 'h', level: line.trim().split(' ')[0].split('.').length, text: line.trim() });
      i += 1;
      continue;
    }

    if (isFigureStart(line)) {
      const label = line.replace(/^---\s*/, '').replace(/\s*---\s*$/, '').trim();
      const number = (label.match(/FIGURE\s+([\d]+)/) || [])[1];
      const body = [];
      i += 1;
      while (i < lines.length && !isFigureEnd(lines[i])) {
        body.push(lines[i]);
        i += 1;
      }
      i += 1; // consume the END FIGURE line
      const joined = body.join('\n');
      const named = joined.match(/figures\/png\/[\w.-]+\.png/);
      const mermaid = (joined.match(/```mermaid\n([\s\S]*?)```/) || [])[1];
      blocks.push({
        type: 'figure',
        label,
        number: number ? Number(number) : null,
        image: named ? named[0] : number ? FIGURE_IMAGES[Number(number)] : null,
        mermaid: mermaid ? mermaid.trimEnd() : null,
      });

      // A figure block may also carry a note about the diagram. That note is report
      // prose and has to survive; the "(Place ... at this location)" lines and the
      // Mermaid source are build instructions and do not.
      const note = joined
        .replace(/```mermaid\n[\s\S]*?```/g, '')
        .split('\n')
        .map((l) => l.trim())
        .filter((l) => l !== '' && !/^\(\s*(Place|Figure 7\(b\))/i.test(l) && !/^variant/i.test(l))
        .join(' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (note) blocks.push({ type: 'p', text: note });
      continue;
    }

    if (isTableRow(line)) {
      const rows = [];
      while (i < lines.length && isTableRow(lines[i])) {
        rows.push(lines[i].trim());
        i += 1;
      }
      blocks.push({ type: 'table', rows });
      continue;
    }

    if (isBullet(line)) {
      const items = [];
      while (i < lines.length && lines[i].trim() !== '') {
        if (isBullet(lines[i])) {
          items.push(lines[i].trim());
        } else if (items.length) {
          // A wrapped continuation of the item above.
          items[items.length - 1] += ` ${lines[i].trim()}`;
        } else break;
        i += 1;
      }
      blocks.push({ type: 'list', items });
      continue;
    }

    // Anything indented and not a bullet is kept verbatim (command listings,
    // file-path notes), because re-flowing it would destroy its meaning.
    if (/^\s{2,}\S/.test(line)) {
      const pre = [];
      while (i < lines.length && (/^\s{2,}\S/.test(lines[i]) || lines[i].trim() === '')) {
        if (lines[i].trim() === '' && !/^\s{2,}\S/.test(lines[i + 1] ?? '')) break;
        pre.push(lines[i]);
        i += 1;
      }
      blocks.push({ type: 'pre', text: pre.join('\n').replace(/\s+$/, '') });
      continue;
    }

    // Otherwise: a paragraph, gathered until a blank line or a structural line.
    const buf = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !isTableRow(lines[i]) &&
      !isBullet(lines[i]) &&
      !isFigureStart(lines[i]) &&
      !isRule(lines[i]) &&
      !(buf.length > 0 && /^\s{2,}\S/.test(lines[i])) &&
      !(i + 1 < lines.length && isRule(lines[i + 1]))
    ) {
      buf.push(lines[i].trim());
      i += 1;
    }
    if (buf.length === 0) i += 1;
    flushParagraph(buf);
  }

  return blocks;
}

/* ------------------------------------------------------------------ *
 * Emitters
 * ------------------------------------------------------------------ */

/** One paragraph per line, no hard wraps anywhere. */
function toPlainText(blocks) {
  const out = [];
  for (const b of blocks) {
    switch (b.type) {
      case 'h':
        out.push('', b.level === 1 ? b.text.toUpperCase() : b.text, '');
        break;
      case 'p':
        out.push(b.text, '');
        break;
      case 'list':
        out.push(...b.items.map((it) => it.replace(/\s+/g, ' ')), '');
        break;
      case 'table':
        out.push(...b.rows, '');
        break;
      case 'pre':
        out.push(b.text, '');
        break;
      case 'figure':
        out.push(
          `[${b.label.replace(/^FIGURE\s+/i, 'Figure ')}]`,
          b.image ? `[image: ${b.image}]` : '',
          '',
        );
        break;
      default:
        break;
    }
  }
  // Collapse runs of blank lines: one blank line between blocks is enough, and a
  // stack of them reads as accidental spacing once pasted.
  return `${out.join('\n').replace(/\n{3,}/g, '\n\n').trim()}\n`;
}

const esc = (s) =>
  s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/** Light inline markup: `code`, *emph*, and **strong** as written in the master. */
const inline = (s) =>
  esc(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|\s)\*([^*\s][^*]*)\*(?=\s|$|[.,;:)])/g, '$1<em>$2</em>');

function tableHtml(rows) {
  const cells = rows
    .map((r) =>
      r
        .replace(/^\|/, '')
        .replace(/\|$/, '')
        .split('|')
        .map((c) => c.trim()),
    )
    .filter((r) => !r.every((c) => /^:?-{2,}:?$/.test(c) || c === ''));
  if (cells.length === 0) return '';
  const [head, ...body] = cells;
  return `<table>
  <thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead>
  <tbody>${body
    .map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`)
    .join('\n  ')}</tbody>
</table>`;
}

function toHtml(blocks, opts) {
  const body = blocks
    .map((b) => {
      switch (b.type) {
        case 'h': {
          const tag = b.level === 1 ? 'h1' : b.level === 2 ? 'h2' : 'h3';
          return `<${tag}>${inline(b.text)}</${tag}>`;
        }
        case 'p':
          // "[12] Author, A. (2020). Title." — a numbered reference, not body copy.
          return /^\[\d+\]\s/.test(b.text)
            ? `<p class="ref">${inline(b.text)}</p>`
            : `<p>${inline(b.text)}</p>`;
        case 'list':
          return `<ul>${b.items
            .map((it) => `<li>${inline(it.replace(/^\s*([-*]|\d+\.)\s+/, ''))}</li>`)
            .join('')}</ul>`;
        case 'table':
          return tableHtml(b.rows);
        case 'pre':
          return `<pre>${esc(b.text)}</pre>`;
        case 'figure': {
          const caption = b.label.replace(/^FIGURE\s+(\d+[^:]*):?\s*/i, (m, n) => `Figure ${n}: `);
          if (!opts.figures || !b.image) return `<p class="figref">[${inline(caption)}]</p>`;
          return `<figure><img src="${b.image}" alt="${esc(caption)}" />
  <figcaption>${inline(caption)}</figcaption></figure>`;
        }
        default:
          return '';
      }
    })
    .filter(Boolean)
    .join('\n\n');

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8" />
<title>Plant Maintenance and Machine Asset Register System — VT Project Report</title>
<style>
  /* Body copy is set exactly as the submission requires: Times New Roman, ${opts.fontSize},
     ${opts.lineHeight} line spacing. Everything else is sized relative to that so a change
     here moves the whole document consistently. */
  :root{ --fs:${opts.fontSize}; --lh:${opts.lineHeight}; --ls:${opts.letterSpacing}; }
  html{background:#f1f3f6}
  body{
    font-family:${opts.font};
    font-size:var(--fs); line-height:var(--lh); letter-spacing:var(--ls);
    color:#000; background:#fff; margin:0 auto; padding:22mm 20mm;
    max-width:210mm; text-align:justify;
  }
  h1,h2,h3{font-family:inherit;line-height:1.35;letter-spacing:var(--ls);text-align:left;page-break-after:avoid}
  h1{font-size:14pt;font-weight:700;text-transform:uppercase;text-align:center;
    margin:26pt 0 14pt;padding-bottom:6pt;border-bottom:2.25pt solid #000}
  h2{font-size:12pt;font-weight:700;margin:20pt 0 8pt}
  h3{font-size:12pt;font-weight:700;font-style:italic;margin:16pt 0 6pt}
  p{margin:0 0 12pt;text-indent:0}
  /* Hanging indent: the bracketed number stands out of the block, continuation
     lines align under the text rather than under the number. */
  /* A long URL is one unbreakable word: without this it forces a short line and
     justification stretches the rest of the entry into gaps. */
  p.ref{padding-left:11mm;text-indent:-11mm;margin:0 0 10pt;overflow-wrap:break-word}
  ul{margin:0 0 12pt 18pt;padding:0}
  li{margin:0 0 5pt}
  code{font-family:"Courier New",monospace;font-size:11pt}
  pre{font-family:"Courier New",monospace;font-size:10.5pt;line-height:1.5;
    background:#f6f7f9;border:1px solid #d8dde4;border-radius:3pt;padding:8pt 10pt;
    margin:0 0 12pt;white-space:pre-wrap;text-align:left;letter-spacing:normal}
  table{border-collapse:collapse;width:100%;margin:0 0 14pt;font-size:11pt;line-height:1.45;
    page-break-inside:avoid}
  th,td{border:1px solid #000;padding:4pt 6pt;text-align:left;vertical-align:top}
  th{font-weight:700;background:#eceff3}
  figure{margin:0 0 16pt;text-align:center;page-break-inside:avoid}
  figure img{max-width:100%;height:auto;border:1px solid #c9cfd8}
  figcaption{font-size:11pt;font-style:italic;margin-top:6pt;text-align:center}
  .figref{font-style:italic;color:#333}
  @media print{
    html{background:#fff} body{padding:0;max-width:none}
    /* Each chapter, and the references, start on a fresh page — but not the very
       first heading, which would emit a blank leading page. */
    h1{break-before:page} body>h1:first-of-type{break-before:avoid}
  }
</style></head>
<body>
${body}
</body></html>
`;
}

function parseArgs(argv) {
  const opts = {
    fontSize: '12pt',
    lineHeight: '24pt',
    letterSpacing: 'normal',
    font: '"Times New Roman", Times, serif',
    figures: true,
  };
  for (const arg of argv) {
    if (arg.startsWith('--font-size=')) opts.fontSize = arg.slice(12);
    else if (arg.startsWith('--line-height=')) opts.lineHeight = arg.slice(14);
    else if (arg.startsWith('--letter-spacing=')) opts.letterSpacing = arg.slice(17);
    else if (arg.startsWith('--font=')) opts.font = `"${arg.slice(7)}", Times, serif`;
    else if (arg === '--no-figures') opts.figures = false;
    else throw new Error(`Unknown argument: ${arg}`);
  }
  return opts;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const text = await fs.readFile(SOURCE, 'utf8');
  const blocks = parse(text);

  const txtOut = path.join(REPO_ROOT, 'VT_REPORT.txt');
  const htmlOut = path.join(REPO_ROOT, 'VT_REPORT.html');
  await fs.writeFile(txtOut, toPlainText(blocks), 'utf8');
  await fs.writeFile(htmlOut, toHtml(blocks, opts), 'utf8');

  const counts = blocks.reduce((acc, b) => ({ ...acc, [b.type]: (acc[b.type] ?? 0) + 1 }), {});
  console.log(`Parsed ${blocks.length} blocks:`);
  for (const [k, v] of Object.entries(counts)) console.log(`  ${k.padEnd(7)} ${v}`);
  console.log(`\n  ${path.relative(REPO_ROOT, txtOut)}   one paragraph per line, no hard wraps`);
  console.log(
    `  ${path.relative(REPO_ROOT, htmlOut)}  ${opts.font.split(',')[0].replace(/"/g, '')} ${opts.fontSize} / ${opts.lineHeight} line spacing, figures inline`,
  );
}

main().catch((err) => {
  console.error(`\nbuild-report.mjs failed: ${err.message}`);
  process.exitCode = 1;
});
