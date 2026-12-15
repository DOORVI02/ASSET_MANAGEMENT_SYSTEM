#!/usr/bin/env node
/**
 * render-screens.mjs — renders one annotated screen figure per page of the
 * application (Figures 8-21 of VT_project.txt).
 *
 * Each figure is a to-scale mock of the real screen, drawn in the application's
 * own colour tokens, with numbered callouts and a legend baked underneath — so a
 * reader who has never seen the running system can tell what the page shows and
 * what it can do without reading the surrounding prose.
 *
 * Usage (from the repository root):
 *
 *   node figures/render-screens.mjs                  # every screen, png + pdf
 *   node figures/render-screens.mjs --only=10,11     # just Figure 10 and 11
 *   node figures/render-screens.mjs --scale=4        # higher-resolution PNGs (1-8)
 *   node figures/render-screens.mjs --formats=png    # png | pdf, comma-separated
 *   node figures/render-screens.mjs --no-combined    # skip VT_all_screens.pdf
 *
 * Output layout:
 *
 *   figures/png/figure-10-screen-dashboard.png       raster, paste into Canva/Word
 *   figures/pdf/figure-10-screen-dashboard.pdf       vector-ish, one page per figure
 *   figures/VT_all_screens.pdf                       every screen, one per page
 *
 * The mocks are plain HTML/CSS rendered in headless Chromium and screenshotted,
 * which is why they carry no SVG output: there is no vector source to export.
 * Chromium comes from the Playwright install in `frontend/node_modules`, the same
 * one `render-figures.mjs` uses.
 */

import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import fs from 'node:fs/promises';
import path from 'node:path';

const FIGURES_DIR = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(FIGURES_DIR, '..');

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

/* ------------------------------------------------------------------ *
 * Small builders. Each returns an HTML string; a screen is a tree of  *
 * these, so a figure's definition stays readable as layout, not tags. *
 * ------------------------------------------------------------------ */

/** A numbered callout marker. `n` matches an entry in the screen's `legend`. */
const dot = (n) => `<span class="dot">${n}</span>`;

/** A callout marker that sits in the flow, for a block that cannot be positioned. */
const idot = (n) => `<span class="dot inline">${n}</span>`;

const NAV = [
  ['Overview', [['Dashboard', 'dashboard']]],
  [
    'Assets',
    [
      ['Machine Register', 'machines'],
      ['Installed Parts', 'parts'],
    ],
  ],
  [
    'Operations',
    [
      ['Maintenance', 'maintenance'],
      ['Repairs', 'repairs'],
    ],
  ],
  ['Analytics', [['Reports Center', 'reports']]],
  [
    'Account',
    [
      ['Notifications', 'notifications'],
      ['Profile', 'profile'],
    ],
  ],
];

/** The persistent left navigation, with `active` highlighted. */
function sidebar(active, marker = '') {
  const groups = NAV.map(
    ([group, items]) => `<div class="navgroup">
      <p class="navlabel">${group}</p>
      ${items
        .map(
          ([label, key]) =>
            `<p class="navitem ${key === active ? 'on' : ''}"><i></i>${label}</p>`,
        )
        .join('')}
    </div>`,
  ).join('');
  return `<aside class="sidebar">
    <div class="brand"><span class="mark">SAIL</span><span>Plant Maintenance</span></div>
    ${groups}
    <div class="navfoot">${marker}<span class="avatar">RS</span>
      <span><b>R. Sharma</b><br /><small>Officer</small></span>
    </div>
  </aside>`;
}

/** The top bar: department switcher, search, notification bell, theme toggle. */
function topbar(dept, marker = '') {
  return `<header class="topbar">
    <div class="deptpick">${marker}<b>${dept}</b><i class="chev"></i></div>
    <div class="grow"></div>
    <span class="iconbtn">&#9788;</span>
    <span class="iconbtn bell">&#9737;<i class="badge">3</i></span>
  </header>`;
}

/** PageHeader: the title/description/action row every page opens with. */
function pageHeader(title, description, action = '', marker = '') {
  return `<div class="pagehead">
    <div>${marker}<h2>${title}</h2><p>${description}</p></div>
    ${action ? `<div class="actions">${action}</div>` : ''}
  </div>`;
}

const btn = (label, kind = 'primary') => `<span class="btn ${kind}">${label}</span>`;

/** ListToolbar: the shared search + filter + sort strip above every list. */
function toolbar(placeholder, chips = [], marker = '') {
  return `<div class="toolbar">${marker}
    <span class="search">&#9906; ${placeholder}</span>
    <span class="btn ghost">&#9776; Filters ${chips.length ? `<i class="count">${chips.length}</i>` : ''}</span>
    <div class="grow"></div>
    <span class="btn ghost">Sort &#8597;</span>
    <span class="btn ghost">&#8681; Export CSV</span>
  </div>${
    chips.length
      ? `<div class="chiprow">${chips
          .map((c) => `<span class="chip">${c} &times;</span>`)
          .join('')}<span class="clear">Clear all</span></div>`
      : ''
  }`;
}

/** A KPI / summary tile. */
function tile(label, value, tone = '') {
  return `<div class="tile ${tone}"><p class="tlabel">${label}</p><p class="tvalue">${value}</p></div>`;
}

/** A data table. `cols` are headers; `rows` are arrays of cell HTML. */
function table(cols, rows, marker = '') {
  return `<div class="tablewrap">${marker}
    <table>
      <thead><tr>${cols.map((c) => `<th>${c}</th>`).join('')}</tr></thead>
      <tbody>${rows
        .map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`)
        .join('')}</tbody>
    </table>
  </div>`;
}

const badge = (text, tone) => `<span class="pill ${tone}">${text}</span>`;

/** A bordered card with a title and free-form body. */
function card(title, body, marker = '', cls = '') {
  return `<div class="card ${cls}">${marker}${
    title ? `<p class="cardtitle">${title}</p>` : ''
  }<div class="cardbody">${body}</div></div>`;
}

/** Label/value rows inside a detail card. */
const rows = (pairs) =>
  `<dl class="rows">${pairs
    .map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`)
    .join('')}</dl>`;

/** The tab strip on detail pages. */
function tabs(items, active, marker = '') {
  return `<div class="tabs">${marker}${items
    .map((t) => `<span class="tab ${t === active ? 'on' : ''}">${t}</span>`)
    .join('')}</div>`;
}

const field = (label, value, wide = false, marker = '') =>
  `<div class="field ${wide ? 'wide' : ''}">${marker}<label>${label}</label><span class="input">${value}</span></div>`;

const pagination = (marker = '') =>
  `<div class="pager">${marker}<span>Rows per page 25 &#8597;</span><div class="grow"></div>
   <span>1-25 of 128</span><span class="pgbtn">&#8249;</span><span class="pgbtn on">1</span>
   <span class="pgbtn">2</span><span class="pgbtn">3</span><span class="pgbtn">&#8250;</span></div>`;


/* ------------------------------------------------------------------ *
 * The screens, in report order.                                       *
 * `frame`  — the mock itself (rendered inside a browser-window chrome) *
 * `legend` — numbered notes, baked under the frame                     *
 * ------------------------------------------------------------------ */

const SCREENS = [
  {
    number: 8,
    id: 'figure-8-screen-sign-in',
    caption: 'Figure 8: Sign-in screen (/login)',
    route: '/login',
    width: 1180,
    frame: `<div class="split">
      <div class="brandpanel">
        <div class="mark big">SAIL</div>
        <p class="eyebrow">Internal operations platform</p>
        <h1>Plant Maintenance &amp; Asset Register</h1>
        <p class="lede">The central system for tracking industrial machinery, managing
          maintenance schedules, and monitoring plant operations.</p>
        <ul class="ticks"><li>&#10003; Department-scoped access</li><li>&#10003; Maintenance oversight</li>
          <li>&#10003; Audited history</li><li>&#10003; Role-based control</li></ul>
        <p class="quote">"Precision in operations. Excellence in steel."</p>
      </div>
      <div class="formpanel">
        <span class="themetoggle">&#9788;</span>
        ${card(
          '',
          `<p class="eyebrow dark">Secure sign in</p>
           <h3>Sign in to your account</h3>
           <p class="sub">Enter your credentials to access your workspace.</p>
           ${field('Email', '&nbsp;', true, dot(1))}
           ${field('Password', '••••••••&nbsp;&nbsp;&nbsp;&#128065;', true, dot(2))}
           <p class="linkrow">${dot(3)}<span class="link">Forgot your password?</span></p>
           <div class="fullbtn">${dot(4)}Sign in</div>
           <p class="note">${dot(5)}&#9432; Accounts are created by an operator. There is no
             public sign-up and no social login.</p>`,
          '',
          'authcard',
        )}
      </div>
    </div>`,
    legend: [
      'Email field — the only identifier accepted; credentials are checked by Supabase Auth, never by the page itself.',
      'Password field with a show/hide toggle; a failed attempt clears it and returns one generic message so a wrong email cannot be distinguished from a wrong password.',
      'Password-recovery link, which opens /forgot-password and sends a one-time recovery email.',
      'Submit button, disabled while the request is in flight to prevent a double sign-in.',
      'Sign-up is deliberately absent: accounts are bootstrapped by an operator script, so no visitor can create a role for themselves.',
    ],
  },
  {
    number: 9,
    id: 'figure-9-screen-department-select',
    caption: 'Figure 9: Department selection gate (/departments)',
    route: '/departments',
    width: 1180,
    frame: `<div class="plain">
      ${pageHeader(
        'Select a department',
        'Choose the department you want to work in. Every list, count, and report is scoped to it.',
        '',
        dot(1),
      )}
      <div class="deptgrid">${dot(2)}
        ${[
          ['Blast Furnace', 'BF', '42 machines'],
          ['Steel Melting Shop', 'SMS', '38 machines'],
          ['Rolling Mill', 'RM', '27 machines'],
          ['Coke Ovens', 'CO', '19 machines'],
          ['Power &amp; Blowing', 'PB', '14 machines'],
          ['Sinter Plant', 'SP', '11 machines'],
        ]
          .map(
            ([name, code, count], i) =>
              `<div class="deptcard ${i === 0 ? 'on' : ''}"><b>${name}</b>
                 <span class="code">${code}</span><small>${count}</small>
                 <span class="go">Enter &#8250;</span></div>`,
          )
          .join('')}
      </div>
      <p class="note wide">${dot(3)}&#9432; A Supervisor sees exactly one card here — the single
        department on their profile. The list is returned by the database itself, not filtered in
        the browser, so an unauthorized department cannot appear even if the URL is edited.</p>
    </div>`,
    legend: [
      'The gate explains why it exists instead of silently redirecting: scope is a deliberate choice, not an error state.',
      'One card per authorized department, each showing its code and machine count; choosing one stores it and unlocks the rest of the navigation.',
      'The card list comes straight from the RLS-protected departments query, so an Officer sees their authorized set and a Supervisor sees exactly one.',
    ],
  },
  {
    number: 10,
    id: 'figure-10-screen-dashboard',
    caption: 'Figure 10: Dashboard (/dashboard)',
    route: '/dashboard',
    nav: 'dashboard',
    frame: `
      ${pageHeader(
        'Blast Furnace dashboard',
        'BF &middot; R. Sharma. Every count below is scoped to this department.',
        '',
        dot(1),
      )}
      <div class="tilegrid">${dot(2)}
        ${tile('Total machines', '42')}
        ${tile('Active', '31', 'ok')}
        ${tile('Under maintenance', '6', 'warn')}
        ${tile('Under repair', '3', 'bad')}
      </div>
      <div class="tilegrid">${dot(3)}
        ${tile('Due soon (15d)', '7', 'warn')}
        ${tile('Overdue', '2', 'bad')}
        ${tile('Inactive', '1')}
        ${tile('Retired', '1')}
      </div>
      <p class="sectitle">${idot(4)}Quick actions</p>
      <div class="actiongrid">
        <div class="action"><i>&#43;</i>Add machine</div>
        <div class="action"><i>&#9881;</i>Log maintenance</div>
        <div class="action"><i>&#9888;</i>Report repair</div>
        <div class="action"><i>&#9707;</i>View reports</div>
      </div>
      <p class="note wide">${dot(5)}&#9432; Every tile is a link: clicking "Overdue" opens the machine
        register already filtered to overdue machines in this department, so the drill-down survives a
        refresh or a shared URL.</p>`,
    legend: [
      'Header names the department in scope and the signed-in user, so a count is never read out of context.',
      'Lifecycle counts: total machines and the active / under-maintenance / under-repair split, all derived in PostgreSQL rather than recounted in the browser.',
      'Service-window counts using the one shared 15-day due-soon rule, so the dashboard can never disagree with the maintenance list.',
      'Quick actions jump straight into the four most common tasks; the "Add machine" card is hidden for a Supervisor, who cannot create machines.',
      'Each tile pushes its filter into the URL of the machine register, making the drill-down bookmarkable.',
    ],
  },
  {
    number: 11,
    id: 'figure-11-screen-machine-register',
    caption: 'Figure 11: Machine register (/machines)',
    route: '/machines',
    nav: 'machines',
    frame: `
      ${pageHeader(
        'Machine Register',
        'Machinery and equipment in Blast Furnace (BF).',
        btn('&#43; Add Machine'),
        dot(1),
      )}
      ${toolbar('Search by code or name...', ['Status: Under repair', 'Due: Overdue'], dot(2))}
      ${table(
        ['Code &#8597;', 'Machine name', 'Type', 'Location', 'Status', 'Next service', ''],
        [
          [
            '<b>BF-CNV-014</b>',
            'Charging conveyor drive',
            'Conveyor',
            'Bay 3 &middot; Floor 1',
            badge('Under repair', 'bad'),
            '<span class="over">12 Aug 2026 &middot; overdue</span>',
            '<span class="rowact">View</span>',
          ],
          [
            '<b>BF-PMP-007</b>',
            'Cooling water pump 2',
            'Pump',
            'Bay 1 &middot; Pump house',
            badge('Under maintenance', 'warn'),
            '18 Sep 2026 &middot; due soon',
            '<span class="rowact">View</span>',
          ],
          [
            '<b>BF-MTR-021</b>',
            'Stock house drive motor',
            'Motor',
            'Bay 2 &middot; Floor 2',
            badge('Active', 'ok'),
            '04 Nov 2026',
            '<span class="rowact">View</span>',
          ],
          [
            '<b>BF-BLR-003</b>',
            'Hot blast stove blower',
            'Blower',
            'Bay 4 &middot; Ground',
            badge('Active', 'ok'),
            '27 Nov 2026',
            '<span class="rowact">View</span>',
          ],
          [
            '<b>BF-CRN-002</b>',
            'Cast house EOT crane',
            'Crane',
            'Cast house',
            badge('Inactive', 'mute'),
            '&mdash;',
            '<span class="rowact">View</span>',
          ],
        ],
        dot(3),
      )}
      ${pagination(dot(4))}
      <p class="note wide">${dot(5)}&#9432; On a phone the same rows render as stacked cards through the
        shared ResponsiveRecordList component, so no column is lost to horizontal scrolling.</p>`,
    legend: [
      'Page header states the department in scope; the "Add Machine" action renders only for a role whose permission set allows machine creation.',
      'Shared list toolbar: free-text search over code and name, a filter panel (status, due-soon, overdue, department), sort, and CSV export of exactly the rows in scope.',
      'Active filters appear as removable chips and live in the URL, so a filtered register can be refreshed, bookmarked, or shared without losing state.',
      'Server-side pagination with a stable tie-breaker in the sort order, so no row can be skipped or repeated between pages.',
      'Overdue dates are called out inline using the same 15-day rule as the dashboard.',
    ],
  },
  {
    number: 12,
    id: 'figure-12-screen-machine-detail',
    caption: 'Figure 12: Machine detail (/machines/:id)',
    route: '/machines/:id',
    nav: 'machines',
    frame: `
      ${pageHeader(
        'BF-CNV-014 &nbsp;' + badge('Under repair', 'bad'),
        'Charging conveyor drive &middot; Blast Furnace &middot; Bay 3',
        btn('Edit') + btn('Archive', 'ghost'),
        dot(1),
      )}
      <div class="statstrip">${dot(2)}
        <div><small>Installed</small><b>14 Mar 2019</b></div>
        <div><small>Last maint.</small><b>02 Jul 2026</b></div>
        <div><small>Next maint.</small><b class="over">12 Aug 2026</b></div>
        <div><small>Department</small><b>Blast Furnace</b></div>
      </div>
      ${tabs(
        ['Overview', 'Parts', 'Maintenance', 'Repairs', 'Image', 'Activity'],
        'Overview',
        dot(3),
      )}
      <div class="twocol">
        <div>
          ${card(
            'Basic information',
            rows([
              ['Machine code', 'BF-CNV-014'],
              ['Machine name', 'Charging conveyor drive'],
              ['Type', 'Conveyor'],
              ['Manufacturer', 'Elecon'],
              ['Model', 'EC-1200'],
              ['Serial number', 'ELC-2019-88431'],
            ]),
            dot(4),
          )}
          ${card(
            'Technical ratings',
            rows([
              ['Capacity', '1 200 t/h'],
              ['Power rating', '75 kW'],
              ['Voltage', '415 V'],
              ['Weight', '4 200 kg'],
            ]),
          )}
          ${card(
            'Location',
            rows([
              ['Plant area', 'Blast Furnace 7'],
              ['Bay or section', 'Bay 3'],
              ['Floor', 'Floor 1'],
              ['Room or position', 'Drive pit east'],
            ]),
          )}
        </div>
        <div>
          <div class="tilegrid three">${dot(5)}
            ${tile('Parts', '18')}${tile('Maintenance', '31')}${tile('Repairs', '6', 'warn')}
          </div>
          ${card('Machine image', `<div class="imgbox">&#128247; machine photograph</div>`, dot(6))}
          ${card(
            'Status and dates',
            rows([
              ['Status', badge('Under repair', 'bad')],
              ['Installation date', '14 Mar 2019'],
              ['Last maintenance', '02 Jul 2026'],
              ['Next maintenance', '<span class="over">12 Aug 2026 &middot; overdue</span>'],
              ['Record updated', '05 Sep 2026, 14:12'],
            ]),
          )}
        </div>
      </div>`,
    legend: [
      'Identity, live derived status, and the record-level actions; "Archive" opens a confirmation dialog and retires the machine instead of deleting it, and becomes "Restore" once archived.',
      'A four-value summary strip answering the questions asked most often about a machine, without opening a tab.',
      'Six tabs turn one machine into its whole history: overview, installed parts, maintenance, repairs, the machine photograph, and the audit activity trail.',
      'Master data grouped into identity, technical ratings, and location, matching the shape of the add/edit form.',
      'Counts of the child records attached to this machine, each linking into the corresponding tab.',
      'The machine photograph, uploaded through the signed Cloudinary flow of Figure 6 — the browser never holds an image credential.',
    ],
  },
  {
    number: 13,
    id: 'figure-13-screen-machine-form',
    caption: 'Figure 13: Add / edit machine form (/machines/add, /machines/:id/edit)',
    route: '/machines/add',
    nav: 'machines',
    frame: `
      ${pageHeader('Add machine', 'Register a new machine in Blast Furnace (BF).', btn('Save machine') + btn('Cancel', 'ghost'), dot(1))}
      ${card(
        'Identity',
        `<div class="formgrid">
          ${field('Machine code <em>*</em>', 'BF-CNV-015')}
          ${field('Machine name <em>*</em>', 'Charging conveyor drive B')}
          ${field('Department <em>*</em>', 'Blast Furnace &#8597;')}
          ${field('Machine type <em>*</em>', 'Conveyor &#8597;')}
          ${field('Manufacturer', 'Elecon')}
          ${field('Model', 'EC-1200')}
          ${field('Serial number', 'ELC-2026-11902')}
          ${field('Status <em>*</em>', 'Active &#8597;')}
        </div>`,
        dot(2),
      )}
      ${card(
        'Technical ratings and location',
        `<div class="formgrid">
          ${field('Capacity', '1 200 t/h')}
          ${field('Power rating', '75 kW')}
          ${field('Voltage', '415 V')}
          ${field('Weight', '4 200 kg')}
          ${field('Plant area', 'Blast Furnace 7')}
          ${field('Bay or section', 'Bay 3')}
          ${field('Floor', 'Floor 1')}
          ${field('Room or position', 'Drive pit west')}
        </div>`,
      )}
      ${card(
        'Dates, image and notes',
        `<div class="formgrid">
          ${field('Installation date', '08 Sep 2026 &#128197;')}
          ${field('Next maintenance due', '08 Dec 2026 &#128197;')}
        </div>
        <div class="uploader">${dot(3)}&#8679; Drag an image here, or browse &mdash; JPEG/PNG/WebP, max 5 MB</div>
        ${field('Description', 'Feeds sinter and coke to the furnace top via the charging system.', true)}
        <p class="err">${dot(4)}&#9888; Machine code must be unique within the department.</p>`,
      )}`,
    legend: [
      'One form serves both routes: /machines/add opens it empty, /machines/:id/edit opens it pre-filled, so validation rules cannot drift between creating and editing.',
      'Fields are grouped exactly as the detail page displays them — identity, ratings and location, then dates and notes — and required fields are marked; the department is fixed to the caller\'s scope.',
      'The image uploader requests a short-lived signature from an Edge Function, uploads straight to Cloudinary, then has the server re-validate the real format and size before the attachment row is written.',
      'Validation is schema-driven (Zod) and shown inline; the same uniqueness and range rules are enforced again by database constraints, so a bypassed form still cannot write a bad row.',
    ],
  },
  {
    number: 14,
    id: 'figure-14-screen-installed-parts',
    caption: 'Figure 14: Installed parts register (/parts)',
    route: '/parts',
    nav: 'parts',
    frame: `
      ${pageHeader('Installed Parts', 'Components fitted to machines in Blast Furnace (BF).', btn('&#43; Add Part'), dot(1))}
      ${toolbar('Search code, name, serial, or machine…', ['Life: Due for replacement'], dot(2))}
      ${table(
        ['Part code', 'Part name', 'Machine', 'Position', 'Category', 'Replacement due', 'State'],
        [
          [
            '<b>BRG-6208</b>',
            'Drive-end roller bearing',
            'BF-CNV-014',
            'Drive end',
            'Bearing',
            '<span class="over">21 Aug 2026</span>',
            badge('Overdue', 'bad'),
          ],
          [
            '<b>BLT-1200</b>',
            'Conveyor belt section 4',
            'BF-CNV-014',
            'Section 4',
            'Belt',
            '30 Sep 2026',
            badge('Due soon', 'warn'),
          ],
          [
            '<b>SEAL-118</b>',
            'Mechanical shaft seal',
            'BF-PMP-007',
            'Pump shaft',
            'Seal',
            '12 Feb 2027',
            badge('In service', 'ok'),
          ],
          [
            '<b>CPL-330</b>',
            'Flexible coupling',
            'BF-MTR-021',
            'Motor output',
            'Coupling',
            '&mdash;',
            badge('In service', 'ok'),
          ],
          [
            '<b>FLT-092</b>',
            'Hydraulic return filter',
            'BF-CRN-002',
            'Hydraulic pack',
            'Filter',
            '05 Sep 2026',
            badge('Replaced', 'mute'),
          ],
        ],
        dot(3),
      )}
      ${pagination(dot(4))}
      <p class="note wide">${dot(5)}&#9432; A part always belongs to a machine, so a
        department-scoped read of parts is automatically consistent with the machines the same user
        is allowed to see — the scope is never restated on the child row.</p>`,
    legend: [
      'A Supervisor can add and edit parts even though they cannot create machines: the permission split is per action, not per screen.',
      'Search covers part code, name, serial number, and parent machine; filters narrow by remaining life, category, and machine.',
      'Replacement state is derived from the fitted date and expected life through one shared utility, so "due soon" means the same thing here as on the dashboard.',
      'The same server-side pagination and CSV export as every other list.',
      'Rows link both ways — into the part\'s own detail page and back to the machine it is fitted to.',
    ],
  },
  {
    number: 15,
    id: 'figure-15-screen-part-detail',
    caption: 'Figure 15: Part detail and replacement history (/parts/:id)',
    route: '/parts/:id',
    nav: 'parts',
    frame: `
      ${pageHeader('BRG-6208 &nbsp;' + badge('Overdue', 'bad'), 'Drive-end roller bearing &middot; fitted to BF-CNV-014.', btn('Edit') + btn('Remove', 'ghost'), dot(1))}
      <div class="twocol">
        <div>
          ${card(
            'Component',
            rows([
              ['Part code', 'BRG-6208'],
              ['Part name', 'Drive-end roller bearing'],
              ['Category', 'Bearing'],
              ['Manufacturer', 'SKF'],
              ['Serial number', 'SKF-6208-77120'],
              ['Quantity', '2'],
            ]),
            dot(2),
          )}
        </div>
        <div>
          ${card(
            'Fitment',
            rows([
              ['Machine', '<span class="link">BF-CNV-014</span>'],
              ['Position', 'Drive end'],
              ['Installed on', '02 Jul 2026'],
              ['Expected life', '50 days'],
              ['Replacement due', '<span class="over">21 Aug 2026 &middot; overdue</span>'],
            ]),
            dot(3),
          )}
        </div>
      </div>
      ${card(
        'Replacement history &mdash; every time this component was replaced, newest first',
        table(
          ['Replaced on', 'Old serial', 'New serial', 'Reason', 'Replaced by', 'Cost'],
          [
            ['02 Jul 2026', 'SKF-6208-55014', 'SKF-6208-77120', 'Excessive vibration', 'A. Verma', '&#8377; 8 400'],
            ['11 Jan 2026', 'SKF-6208-33902', 'SKF-6208-55014', 'Scheduled replacement', 'M. Iqbal', '&#8377; 8 100'],
            ['19 Jun 2025', 'SKF-6208-21188', 'SKF-6208-33902', 'Seized after water ingress', 'A. Verma', '&#8377; 7 950'],
          ],
        ),
        dot(4),
      )}
      <p class="note wide">${dot(5)}&#9432; "Remove" voids the part with the acting user and a reason
        attached and offers a "Restore" action afterwards; the replacement rows above are never
        deleted, because they are the component's service evidence.</p>`,
    legend: [
      'Identity, current replacement state, and the record actions available to the caller.',
      'What the component is: code, name, category, manufacturer, serial, and quantity fitted.',
      'Where it sits and when replacement falls due, computed from the fitted date and the expected life rather than typed by hand.',
      'The append-only replacement log — old and new serial, reason, technician, and cost — which is what makes a recurring failure visible.',
      'Removal is non-destructive: the row is voided with audit metadata and can be restored, so history survives.',
    ],
  },
  {
    number: 16,
    id: 'figure-16-screen-maintenance',
    caption: 'Figure 16: Maintenance — records and plans (/maintenance)',
    route: '/maintenance',
    nav: 'maintenance',
    frame: `
      ${pageHeader('Maintenance', 'Planned and completed maintenance in Blast Furnace (BF).', btn('&#43; Log maintenance') + btn('&#43; New plan', 'ghost'), dot(1))}
      ${tabs(['Records', 'Plans'], 'Records', dot(2))}
      ${toolbar('Search machine, description, or technician…', ['Status: Scheduled', 'Due: Soon'], dot(3))}
      ${table(
        ['Scheduled &#8597;', 'Machine', 'Type', 'Description', 'Technician', 'Status'],
        [
          [
            '<span class="over">12 Aug 2026</span>',
            'BF-CNV-014',
            'Preventive',
            'Gearbox oil change and alignment check',
            'A. Verma',
            badge('Overdue', 'bad'),
          ],
          ['18 Sep 2026', 'BF-PMP-007', 'Preventive', 'Impeller inspection', 'M. Iqbal', badge('Due soon', 'warn')],
          ['21 Sep 2026', 'BF-MTR-021', 'Predictive', 'Vibration signature survey', 'S. Nair', badge('Scheduled', 'info')],
          ['02 Jul 2026', 'BF-CNV-014', 'Preventive', 'Belt tension correction', 'A. Verma', badge('Completed', 'ok')],
          ['26 Jun 2026', 'BF-BLR-003', 'Corrective', 'Damper linkage repair', 'S. Nair', badge('Cancelled', 'mute')],
        ],
        dot(4),
      )}
      <p class="note wide">${dot(5)}&#9432; The <b>Plans</b> tab lists recurring schedules instead
        — machine, task, interval in days, last run and next due — so "what should happen" is never
        mistaken for "what actually happened". Both tabs share one URL, so the chosen tab, filters,
        and page survive a refresh.</p>`,
    legend: [
      'Two entry points: log work that has happened, or create a recurring plan for work that should happen.',
      'The tab split is the core modelling decision of this module — plans and records are separate tables with separate lifecycles.',
      'Search and filters over machine, description, technician, type, status, and the due-soon / overdue window.',
      'Status is a real lifecycle, not a label: scheduled to in-progress to completed, with cancel-with-reason and reopen transitions (Figure 5).',
      'Overdue and due-soon rows are flagged with the one shared 15-day rule used across the whole application.',
    ],
  },
  {
    number: 17,
    id: 'figure-17-screen-maintenance-detail',
    caption: 'Figure 17: Maintenance record detail (/maintenance/:id)',
    route: '/maintenance/:id',
    nav: 'maintenance',
    frame: `
      ${pageHeader('Preventive maintenance &nbsp;' + badge('Overdue', 'bad'), 'BF-CNV-014 &middot; Charging conveyor drive &middot; scheduled 12 Aug 2026.', btn('Edit') + btn('Mark completed') + btn('Cancel record', 'ghost'), dot(1))}
      <div class="twocol">
        <div>
          ${card(
            'Status and due tracking',
            rows([
              ['Status', badge('Overdue', 'bad')],
              ['Type', 'Preventive'],
              ['Scheduled date', '<span class="over">12 Aug 2026</span>'],
              ['Completed date', '&mdash;'],
              ['Days past due', '27'],
              ['From plan', '<span class="link">Quarterly gearbox service</span>'],
            ]),
            dot(2),
          )}
          ${card('Assignment', rows([['Technician', 'A. Verma'], ['Duration', '4.0 h (estimated)'], ['Cost', '&#8377; 12 500']]), dot(3))}
        </div>
        <div>
          ${card(
            'Work &mdash; what was planned, found, and done',
            `${rows([['Description', 'Gearbox oil change and coupling alignment check.']])}
             ${rows([
               ['Findings', 'Not yet recorded &mdash; completed only.'],
               ['Actions taken', 'Not yet recorded &mdash; completed only.'],
               ['Parts used', '&mdash;'],
               ['Remarks', 'Requires a shutdown window; coordinate with operations.'],
             ])}`,
            dot(4),
          )}
          ${card('Activity', `<ul class="audit">
            <li><b>Rescheduled</b> 12 Aug 2026 &rarr; from 05 Aug 2026 &middot; R. Sharma &middot; 30 Jul, 09:41</li>
            <li><b>Assigned</b> to A. Verma &middot; R. Sharma &middot; 28 Jul, 16:02</li>
            <li><b>Created</b> from plan "Quarterly gearbox service" &middot; system &middot; 01 Jul, 00:05</li>
          </ul>`, dot(5))}
        </div>
      </div>`,
    legend: [
      'Header carries the record\'s type, live status, and the transitions the caller is allowed to make from the state it is in now.',
      'Due tracking, including the link back to the recurring plan that generated this record.',
      'Who is responsible, how long the job takes, and what it cost.',
      'Findings and actions are separate from the planned description, and are only expected once the record is completed — the page says so rather than showing empty fields.',
      'The append-only activity trail: every status change, reschedule, and reassignment with the acting user and a timestamp.',
    ],
  },
  {
    number: 18,
    id: 'figure-18-screen-repairs',
    caption: 'Figure 18: Repair register (/repairs)',
    route: '/repairs',
    nav: 'repairs',
    frame: `
      ${pageHeader('Repairs', 'Breakdown and corrective work in Blast Furnace (BF).', btn('&#43; Report repair'), dot(1))}
      <div class="tilegrid six">${dot(2)}
        ${tile('Reported', '3', 'warn')}${tile('In progress', '2', 'info')}${tile('Waiting parts', '1', 'warn')}
        ${tile('Completed', '24', 'ok')}${tile('Cancelled', '2', 'mute')}${tile('Downtime', '96.5 h', 'bad')}
      </div>
      ${toolbar('Search machine, fault, reporter, or assignee…', ['Status: In progress', 'Reported: last 30 days'], dot(3))}
      ${table(
        ['Reported &#8597;', 'Machine', 'Reported problem', 'Assigned to', 'Downtime', 'Status'],
        [
          ['05 Sep 2026', 'BF-CNV-014', 'Drive-end bearing running hot, abnormal noise', 'A. Verma', '18.5 h', badge('In progress', 'info')],
          ['03 Sep 2026', 'BF-PMP-007', 'Seal leakage at pump shaft', 'M. Iqbal', '6.0 h', badge('Waiting parts', 'warn')],
          ['01 Sep 2026', 'BF-CRN-002', 'Hoist brake not releasing', '&mdash;', '&mdash;', badge('Reported', 'warn')],
          ['24 Aug 2026', 'BF-MTR-021', 'Winding temperature trip', 'S. Nair', '11.0 h', badge('Completed', 'ok')],
          ['16 Aug 2026', 'BF-BLR-003', 'Damper jammed at 40 %', 'A. Verma', '4.5 h', badge('Completed', 'ok')],
        ],
        dot(4),
      )}
      ${pagination(dot(5))}`,
    legend: [
      'Anyone with operational access can report a repair; reporting is the entry point of the lifecycle, not an administrative action.',
      'Six summary tiles across the whole lifecycle plus total recorded downtime, so the operational cost of breakdowns is visible at a glance.',
      'Filters go beyond status: machine, assignee, whether downtime has been recorded, and a date range over the reported, started, or completed date.',
      '"Waiting parts" is a first-class state, because a repair blocked on a spare is a different situation from one being actively worked.',
      'The same paging, sorting, and CSV export as every other register.',
    ],
  },
  {
    number: 19,
    id: 'figure-19-screen-repair-detail',
    caption: 'Figure 19: Repair detail with photographic evidence (/repairs/:id)',
    route: '/repairs/:id',
    nav: 'repairs',
    frame: `
      ${pageHeader('Repair &mdash; BF-CNV-014 &nbsp;' + badge('In progress', 'info'), 'Charging conveyor drive &middot; reported 05 Sep 2026 by K. Das.', btn('Edit') + btn('Waiting for parts', 'ghost') + btn('Mark completed'), dot(1))}
      <div class="twocol">
        <div>
          ${card(
            'Incident',
            rows([
              ['Machine', '<span class="link">BF-CNV-014</span>'],
              ['Reported', '05 Sep 2026, 07:20 &middot; K. Das'],
              ['Assigned to', 'A. Verma'],
              ['Started', '05 Sep 2026, 09:05'],
              ['Problem', 'Drive-end bearing running hot with abnormal noise under load.'],
            ]),
            dot(2),
          )}
          ${card(
            'Diagnosis and resolution',
            rows([
              ['Diagnosis', 'Roller bearing spalled on the outer race; grease contaminated with mill scale.'],
              ['Action / resolution', 'Bearing replaced, housing cleaned, re-greased, alignment re-checked.'],
              ['Parts used', 'BRG-6208 &times; 2'],
            ]),
            dot(3),
          )}
        </div>
        <div>
          ${card(
            'Impact',
            rows([
              ['Downtime', '<b>18.5 h</b>'],
              ['Completed', '&mdash;'],
              ['Remarks', 'Recommend adding this bearing to the quarterly vibration survey.'],
            ]),
            dot(4),
          )}
          ${card(
            'Evidence images',
            `<div class="gallery">
               <div class="imgbox sm">&#128247; before</div>
               <div class="imgbox sm">&#128247; damaged race</div>
               <div class="imgbox sm">&#128247; after</div>
               <div class="imgbox sm add">&#43; Add image</div>
             </div>`,
            dot(5),
          )}
          ${card('Activity', `<ul class="audit">
            <li><b>Status</b> reported &rarr; in progress &middot; A. Verma &middot; 05 Sep, 09:05</li>
            <li><b>Assigned</b> to A. Verma &middot; R. Sharma &middot; 05 Sep, 08:11</li>
            <li><b>Reported</b> by K. Das &middot; 05 Sep, 07:20</li>
          </ul>`, dot(6))}
        </div>
      </div>`,
    legend: [
      'The transitions offered are exactly those legal from the current state, so the page cannot be used to jump a repair straight from "reported" to "completed" without a diagnosis.',
      'The incident as first reported: machine, reporter, timestamps, and the problem in the reporter\'s own words.',
      'Diagnosis, resolution, and parts consumed, kept separate from the reported symptom so a recurring root cause stays searchable.',
      'Operational impact — downtime hours — captured on the record itself, which is what feeds the downtime report.',
      'Photographic evidence, uploaded through the signed Edge Function flow; deleting an image removes both the Cloudinary asset and its attachment row.',
      'The append-only audit trail for the incident.',
    ],
  },
  {
    number: 20,
    id: 'figure-20-screen-reports',
    caption: 'Figure 20: Reports centre (/reports)',
    route: '/reports',
    nav: 'reports',
    frame: `
      ${pageHeader('Reports', 'Reports for Blast Furnace (BF).', '', dot(1))}
      <div class="tilegrid three">
        ${tile('Machines in scope', '42')}${tile('Maintenance records', '31')}${tile('Machines due or overdue', '9', 'warn')}
      </div>
      <p class="sectitle">${idot(2)}Available reports</p>
      <div class="reportgrid">
        <div class="report on"><i>&#9881;</i><b>Machine register</b><small>Every machine with status, location, and next service.</small></div>
        <div class="report"><i>&#127970;</i><b>Department assets</b><small>Machine counts per department across your scope.</small><span class="only">Officer only</span></div>
        <div class="report"><i>&#128295;</i><b>Maintenance history</b><small>Records with type, status, technician, and dates.</small></div>
        <div class="report"><i>&#9200;</i><b>Due and overdue</b><small>Open records inside the 15-day window or past due.</small></div>
        <div class="report"><i>&#9888;</i><b>Repair history</b><small>Repairs with status, assignee, and resolution dates.</small></div>
        <div class="report"><i>&#8987;</i><b>Downtime</b><small>Recorded downtime hours per machine, highest first.</small></div>
        <div class="report"><i>&#128230;</i><b>Installed parts</b><small>Components fitted, with position and replacement state.</small></div>
      </div>
      ${toolbar('Search this report…', ['From 01 Jul 2026', 'To 08 Sep 2026'], dot(3))}
      ${table(
        ['Code', 'Machine name', 'Status', 'Location', 'Next service'],
        [
          ['BF-CNV-014', 'Charging conveyor drive', badge('Under repair', 'bad'), 'Bay 3', '<span class="over">12 Aug 2026</span>'],
          ['BF-PMP-007', 'Cooling water pump 2', badge('Under maintenance', 'warn'), 'Pump house', '18 Sep 2026'],
          ['BF-MTR-021', 'Stock house drive motor', badge('Active', 'ok'), 'Bay 2', '04 Nov 2026'],
        ],
        dot(4),
      )}
      <p class="note wide">${dot(5)}&#9432; Export writes exactly the rows previewed — the same
        scope-filtered query, not a separate one — so a CSV can never contain a department the
        caller is not allowed to read.</p>`,
    legend: [
      'The centre opens on the department in scope, with three headline counts above the report list.',
      'Seven report definitions; "Department assets" is Officer-only and simply does not render for a Supervisor.',
      'Each report carries its own search and date-range filters, and the chosen report plus its filters live in the URL.',
      'The preview is the report — the table shown is the exact result set, so nothing is exported that was not on screen.',
      'CSV export runs the same scope-filtered query as the preview.',
    ],
  },
  {
    number: 21,
    id: 'figure-21-screen-account-and-guards',
    caption: 'Figure 21: Notifications, profile, and the guard screens',
    route: '/notifications, /profile, /unauthorized, 404',
    nav: 'notifications',
    width: 1320,
    frame: `<div class="quad">
      <div class="quadcell">
        <p class="quadtitle">${idot(1)}Notifications &mdash; /notifications</p>
        ${card('', `<ul class="notes">
          <li class="bad"><b>Overdue maintenance</b><small>BF-CNV-014 &middot; gearbox oil change, 27 days past due</small></li>
          <li class="warn"><b>Due soon</b><small>BF-PMP-007 &middot; impeller inspection in 10 days</small></li>
          <li class="warn"><b>Part due for replacement</b><small>BRG-6208 on BF-CNV-014</small></li>
          <li class="info"><b>Repair waiting for parts</b><small>BF-PMP-007 &middot; shaft seal on order</small></li>
        </ul>`)}
      </div>
      <div class="quadcell">
        <p class="quadtitle">${idot(2)}Profile &mdash; /profile</p>
        ${card('Personal information', `${rows([
          ['Full name', 'R. Sharma'],
          ['Email', 'r.sharma@example.plant'],
          ['Position', 'Maintenance Officer'],
          ['Department', 'Blast Furnace'],
          ['Role', 'Officer'],
        ])}<p class="note">&#128274; Read-only &mdash; identity, role, and department are managed
          from the employee roster, never self-edited.</p>
        <div class="fullbtn ghostbtn">Change password</div>`)}
      </div>
      <div class="quadcell">
        <p class="quadtitle">${idot(3)}Access denied &mdash; /unauthorized</p>
        ${card('', `<div class="guard"><i class="big">&#128274;</i><b>You do not have access to this page</b>
          <small>This area is limited to a role or department outside your scope. The database refused
          the request; the interface is only reporting it.</small>
          <span class="btn primary">Back to dashboard</span></div>`)}
      </div>
      <div class="quadcell">
        <p class="quadtitle">${idot(4)}Not found &mdash; any unmatched route</p>
        ${card('', `<div class="guard"><i class="big">&#63;</i><b>404 &mdash; page not found</b>
          <small>The address does not match any registered route. Routes are declared in one
          manifest and locked by a test, so a mistyped link fails here rather than half-loading.</small>
          <span class="btn primary">Back to dashboard</span></div>`)}
      </div>
    </div>`,
    legend: [
      'Notifications is a derived view, not an inbox: it recomputes overdue maintenance, due-soon services, parts past their replacement date, and blocked repairs from live data, scoped to the chosen department.',
      'Profile shows the signed-in identity as read-only, because role and department live in a protected row the ordinary data API will not let a user edit; only the password can be changed.',
      'The unauthorized screen explains that the refusal came from the database, which is the honest description — Row Level Security, not a hidden button, is what blocked the request.',
      'A single route manifest with a test locking static routes ahead of dynamic ones means an unmatched address lands on a real 404 instead of matching the wrong page.',
    ],
  },
];

/* ------------------------------------------------------------------ */

const CSS = `
:root{
  --bg:hsl(210 20% 98%); --fg:hsl(215 28% 17%); --primary:hsl(213 85% 28%);
  --muted:hsl(215 16% 45%); --border:hsl(214 20% 88%); --card:#fff;
  --soft:hsl(210 40% 93%); --sidebar:hsl(215 40% 9%); --sidefg:hsl(210 20% 88%);
  --sideprim:hsl(213 85% 45%); --sideacc:hsl(215 28% 18%);
  --ok:#047857; --warn:#b45309; --bad:#b91c1c; --info:#1d4ed8;
}
*{box-sizing:border-box;margin:0;padding:0}
body{background:#fff;font:13px/1.45 Inter,"Helvetica Neue",Arial,sans-serif;color:var(--fg)}
#stage{display:block;width:fit-content;padding:26px;background:#fff}
.cap{font:700 15.5px/1.4 Inter,Arial,sans-serif;padding:0 2px 14px;color:#0f172a}
.route{font:500 11.5px/1.4 ui-monospace,Menlo,monospace;color:var(--muted);padding:0 2px 12px}

/* browser chrome around the mock */
.window{border:1px solid #cbd5e1;border-radius:10px;overflow:hidden;box-shadow:0 1px 3px rgba(15,23,42,.10)}
.chrome{display:flex;align-items:center;gap:7px;background:#e8edf3;border-bottom:1px solid #cbd5e1;padding:7px 11px}
.chrome i{width:9px;height:9px;border-radius:50%;background:#cbd5e1;display:block}
.urlbar{flex:1;background:#fff;border:1px solid #d7dee7;border-radius:5px;padding:2.5px 9px;
  font:11.5px ui-monospace,Menlo,monospace;color:var(--muted)}
.app{display:flex;background:var(--bg);min-height:640px}

/* sidebar */
.sidebar{width:196px;flex:0 0 196px;background:var(--sidebar);color:var(--sidefg);padding:13px 11px;display:flex;flex-direction:column}
.brand{display:flex;align-items:center;gap:8px;font-weight:700;font-size:12.5px;color:#fff;padding:0 4px 14px;border-bottom:1px solid var(--sideacc);margin-bottom:12px}
.mark{background:var(--sideprim);color:#fff;font-size:9.5px;font-weight:800;letter-spacing:.06em;padding:3px 5px;border-radius:4px}
.mark.big{background:var(--sideprim);font-size:15px;padding:8px 12px;border-radius:7px;display:inline-block;align-self:flex-start}
.navgroup{margin-bottom:11px}
.navlabel{font-size:9px;text-transform:uppercase;letter-spacing:.13em;color:#64748b;padding:0 6px 5px}
.navitem{display:flex;align-items:center;gap:8px;font-size:12px;padding:6px 8px;border-radius:6px;color:var(--sidefg)}
.navitem i{width:13px;height:13px;border-radius:3px;background:#475569;display:block;flex:0 0 13px}
.navitem.on{background:var(--sideprim);color:#fff;font-weight:600}
.navitem.on i{background:rgba(255,255,255,.65)}
.navfoot{margin-top:auto;display:flex;align-items:center;gap:8px;font-size:11px;border-top:1px solid var(--sideacc);padding-top:11px;position:relative}
.avatar{width:26px;height:26px;border-radius:50%;background:var(--sideprim);color:#fff;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;flex:0 0 26px}
.navfoot small{color:#94a3b8}

/* topbar + page body */
.main{flex:1;min-width:0;display:flex;flex-direction:column}
.topbar{display:flex;align-items:center;gap:10px;background:var(--card);border-bottom:1px solid var(--border);padding:9px 16px}
.deptpick{display:flex;align-items:center;gap:7px;border:1px solid var(--border);border-radius:7px;padding:5px 10px;font-size:12px;background:var(--bg);position:relative}
.chev{width:0;height:0;border:4px solid transparent;border-top-color:var(--muted);display:block;margin-top:3px}
.grow{flex:1}
.iconbtn{width:26px;height:26px;border:1px solid var(--border);border-radius:6px;display:flex;align-items:center;justify-content:center;color:var(--muted);position:relative;font-size:13px}
.bell .badge{position:absolute;top:-5px;right:-5px;background:var(--bad);color:#fff;font-size:8.5px;font-weight:700;border-radius:9px;padding:1px 4px;font-style:normal}
.body{padding:16px 18px 22px;display:flex;flex-direction:column;gap:13px}

/* page header */
.pagehead{display:flex;align-items:flex-start;gap:14px;position:relative}
.pagehead>div>.dot{top:-7px;left:-16px}
.pagehead h2{font-size:19px;font-weight:700;letter-spacing:-.01em}
.pagehead p{font-size:12px;color:var(--muted);margin-top:3px;max-width:640px}
.actions{margin-left:auto;display:flex;gap:7px;flex-shrink:0}
.sectitle{font-size:12.5px;font-weight:700;margin-top:3px;position:relative}

/* buttons, chips, badges */
.btn{display:inline-flex;align-items:center;gap:5px;font-size:11.5px;font-weight:600;border-radius:6px;padding:6px 11px;white-space:nowrap}
.btn.primary{background:var(--primary);color:#fff}
.btn.ghost{background:var(--card);border:1px solid var(--border);color:var(--fg);font-weight:500}
.btn .count{background:var(--primary);color:#fff;border-radius:9px;padding:0 5px;font-size:9.5px;font-style:normal}
.toolbar{display:flex;align-items:center;gap:8px;background:var(--card);border:1px solid var(--border);border-radius:8px;padding:8px 10px;position:relative}
.search{flex:0 1 300px;border:1px solid var(--border);border-radius:6px;padding:6px 9px;font-size:11.5px;color:var(--muted);background:var(--bg)}
.chiprow{display:flex;align-items:center;gap:7px;font-size:11px}
.chip{background:var(--soft);border:1px solid var(--border);border-radius:20px;padding:3px 9px;color:var(--fg)}
.clear{color:var(--primary);font-weight:600;text-decoration:underline}
.pill{display:inline-block;font-size:10px;font-weight:700;border-radius:20px;padding:2.5px 8px;white-space:nowrap}
.pill.ok{background:#d1fae5;color:var(--ok)} .pill.warn{background:#fef3c7;color:var(--warn)}
.pill.bad{background:#fee2e2;color:var(--bad)} .pill.info{background:#dbeafe;color:var(--info)}
.pill.mute{background:var(--soft);color:var(--muted)}
.over{color:var(--bad);font-weight:600}
.link{color:var(--primary);font-weight:600;text-decoration:underline}

/* tiles */
.tilegrid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;position:relative}
.tilegrid.three{grid-template-columns:repeat(3,1fr)}
.tilegrid.six{grid-template-columns:repeat(6,1fr)}
.tile{background:var(--card);border:1px solid var(--border);border-radius:8px;padding:10px 12px}
.tile .tlabel{font-size:10.5px;color:var(--muted);text-transform:uppercase;letter-spacing:.05em}
.tile .tvalue{font-size:22px;font-weight:700;margin-top:3px;letter-spacing:-.02em}
.tile.ok .tvalue{color:var(--ok)} .tile.warn .tvalue{color:var(--warn)}
.tile.bad .tvalue{color:var(--bad)} .tile.info .tvalue{color:var(--info)}
.tile.mute .tvalue{color:var(--muted)}

/* action cards */
.actiongrid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
.action{background:var(--card);border:1px solid var(--border);border-radius:8px;padding:14px 12px;font-size:12px;font-weight:600;display:flex;align-items:center;gap:9px}
.action i{width:26px;height:26px;border-radius:6px;background:var(--soft);color:var(--primary);display:flex;align-items:center;justify-content:center;font-style:normal;font-size:13px}

/* tables */
.tablewrap{background:var(--card);border:1px solid var(--border);border-radius:8px;position:relative}
th:first-child{border-top-left-radius:7px} th:last-child{border-top-right-radius:7px}
table{width:100%;border-collapse:collapse}
th{text-align:left;font-size:10px;text-transform:uppercase;letter-spacing:.07em;color:var(--muted);background:var(--bg);padding:8px 11px;border-bottom:1px solid var(--border);white-space:nowrap}
td{font-size:11.5px;padding:9px 11px;border-bottom:1px solid hsl(214 20% 93%);vertical-align:middle}
tr:last-child td{border-bottom:none}
.rowact{color:var(--primary);font-weight:600;font-size:11px}
.pager{display:flex;align-items:center;gap:8px;font-size:11px;color:var(--muted);position:relative}
.pgbtn{border:1px solid var(--border);border-radius:5px;padding:2px 7px;background:var(--card);color:var(--fg)}
.pgbtn.on{background:var(--primary);color:#fff;border-color:var(--primary);font-weight:700}

/* cards / detail rows */
.card{background:var(--card);border:1px solid var(--border);border-radius:8px;padding:12px 13px;position:relative}
.twocol{display:grid;grid-template-columns:1fr 1fr;gap:12px;align-items:start}
.twocol>div{display:flex;flex-direction:column;gap:12px}
.cardtitle{font-size:12px;font-weight:700;margin-bottom:8px}
.rows{display:flex;flex-direction:column}
.rows>div{display:grid;grid-template-columns:132px 1fr;gap:10px;padding:4.5px 0;border-bottom:1px dashed hsl(214 20% 92%);font-size:11.5px}
.rows>div:last-child{border-bottom:none}
dt{color:var(--muted)} dd{font-weight:500}
.statstrip{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;background:var(--card);border:1px solid var(--border);border-radius:8px;padding:11px 13px;position:relative}
.statstrip small{display:block;font-size:10px;color:var(--muted);text-transform:uppercase;letter-spacing:.05em}
.statstrip b{font-size:13px}

/* tabs */
.tabs{display:flex;gap:3px;border-bottom:1px solid var(--border);position:relative}
.tab{font-size:11.5px;font-weight:600;color:var(--muted);padding:7px 12px;border-bottom:2px solid transparent}
.tab.on{color:var(--primary);border-bottom-color:var(--primary)}

/* forms */
.formgrid{display:grid;grid-template-columns:1fr 1fr;gap:9px 12px}
.field{display:flex;flex-direction:column;gap:4px;position:relative}
.field.wide{grid-column:1/-1;margin-top:9px}
.field label{font-size:10.5px;font-weight:600;color:var(--muted)}
.field label em{color:var(--bad);font-style:normal}
.input{border:1px solid var(--border);border-radius:6px;background:var(--card);padding:6.5px 9px;font-size:11.5px;min-height:29px}
.uploader{position:relative;border:1.5px dashed var(--border);border-radius:8px;background:var(--bg);color:var(--muted);
  font-size:11.5px;text-align:center;padding:16px;margin:11px 0}
.err{position:relative;color:var(--bad);font-size:11px;font-weight:600;margin-top:9px}
.fullbtn{position:relative;background:var(--primary);color:#fff;text-align:center;font-size:12.5px;font-weight:700;border-radius:7px;padding:9px;margin-top:11px}
.ghostbtn{background:var(--card);border:1px solid var(--border);color:var(--fg);font-weight:600}
.note{font-size:11px;color:var(--muted);background:var(--bg);border:1px solid var(--border);border-left:3px solid var(--primary);border-radius:6px;padding:8px 10px;margin-top:11px;position:relative}
.note.wide{margin-top:0}

/* images */
.imgbox{background:var(--bg);border:1.5px dashed var(--border);border-radius:7px;color:var(--muted);font-size:11.5px;display:flex;align-items:center;justify-content:center;height:104px}
.imgbox.sm{height:66px;font-size:10.5px}
.imgbox.add{border-color:var(--primary);color:var(--primary);font-weight:600}
.gallery{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}
.audit{list-style:none;display:flex;flex-direction:column;gap:6px}
.audit li{font-size:11px;color:var(--muted);border-left:2px solid var(--border);padding-left:9px}
.audit b{color:var(--fg)}

/* sign-in */
.split{display:grid;grid-template-columns:0.95fr 1.05fr;min-height:540px}
.brandpanel{background:var(--sidebar);color:var(--sidefg);padding:40px 38px;display:flex;flex-direction:column;justify-content:center;gap:14px}
.brandpanel h1{color:#fff;font-size:29px;line-height:1.15;font-weight:800;letter-spacing:-.02em;max-width:360px}
.eyebrow{font-size:10px;font-weight:800;letter-spacing:.18em;text-transform:uppercase;color:var(--sideprim)}
.eyebrow.dark{color:var(--primary)}
.lede{font-size:13px;line-height:1.65;max-width:340px}
.ticks{list-style:none;display:grid;grid-template-columns:1fr 1fr;gap:7px 14px;font-size:11.5px;border-top:1px solid var(--sideacc);padding-top:14px;margin-top:6px}
.quote{font-size:11.5px;border-left:2px solid var(--sideprim);padding-left:11px;margin-top:14px}
.formpanel{background:var(--bg);padding:40px 46px;display:flex;align-items:center;justify-content:center;position:relative}
.themetoggle{position:absolute;top:14px;right:16px;width:26px;height:26px;border:1px solid var(--border);border-radius:6px;display:flex;align-items:center;justify-content:center;color:var(--muted)}
.authcard{width:100%;max-width:330px;padding:20px 22px}
.authcard h3{font-size:18px;font-weight:700;margin:5px 0 3px}
.authcard .sub{font-size:11.5px;color:var(--muted);margin-bottom:14px}
.authcard .field{margin-bottom:9px}
.linkrow{text-align:right;font-size:11px;margin-top:2px;position:relative}
.plain{padding:26px 30px;background:var(--bg);min-height:600px;display:flex;flex-direction:column;gap:16px}

/* department gate */
.deptgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:11px;position:relative}
.deptcard{background:var(--card);border:1px solid var(--border);border-radius:9px;padding:14px;display:flex;flex-direction:column;gap:4px;font-size:12.5px}
.deptcard.on{border-color:var(--primary);box-shadow:0 0 0 2px hsl(213 85% 28% / .12)}
.deptcard .code{font:700 10px ui-monospace,Menlo,monospace;color:var(--primary);letter-spacing:.06em}
.deptcard small{color:var(--muted);font-size:11px}
.deptcard .go{margin-top:7px;font-size:11px;font-weight:700;color:var(--primary)}

/* reports */
.reportgrid{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}
.report{background:var(--card);border:1px solid var(--border);border-radius:8px;padding:11px;display:flex;flex-direction:column;gap:4px;position:relative}
.report.on{border-color:var(--primary);box-shadow:0 0 0 2px hsl(213 85% 28% / .12)}
.report i{width:24px;height:24px;border-radius:6px;background:var(--soft);color:var(--primary);display:flex;align-items:center;justify-content:center;font-style:normal;font-size:12px}
.report b{font-size:11.5px} .report small{font-size:10.5px;color:var(--muted);line-height:1.4}
.report .only{position:absolute;top:9px;right:9px;font-size:8.5px;font-weight:800;text-transform:uppercase;letter-spacing:.07em;background:#dbeafe;color:var(--info);border-radius:9px;padding:1.5px 6px}

/* quad composite */
.quad{display:grid;grid-template-columns:1fr 1fr;gap:16px;background:var(--bg);padding:20px;min-height:600px}
.quadcell{display:flex;flex-direction:column;gap:8px;position:relative}
.quadtitle{font-size:12px;font-weight:800;color:var(--primary);text-transform:uppercase;letter-spacing:.06em}
.notes{list-style:none;display:flex;flex-direction:column;gap:7px}
.notes li{border:1px solid var(--border);border-left-width:3px;border-radius:6px;padding:8px 10px;font-size:11.5px;background:var(--bg)}
.notes li b{display:block} .notes li small{color:var(--muted);font-size:10.5px}
.notes li.bad{border-left-color:var(--bad)} .notes li.warn{border-left-color:var(--warn)}
.notes li.info{border-left-color:var(--info)}
.guard{display:flex;flex-direction:column;align-items:center;text-align:center;gap:7px;padding:22px 14px}
.guard .big{font-size:26px;font-style:normal}
.guard b{font-size:13.5px} .guard small{font-size:11px;color:var(--muted);max-width:290px;line-height:1.5}
.guard .btn{margin-top:7px}

/* callout markers + legend */
.dot{position:absolute;top:-9px;left:-9px;z-index:5;width:19px;height:19px;border-radius:50%;
  background:var(--bad);color:#fff;font:800 11px/19px Inter,Arial,sans-serif;text-align:center;
  box-shadow:0 0 0 2px #fff}
.field>.dot{top:-5px;left:-14px}
.dot.inline{position:static;display:inline-block;vertical-align:middle;margin:0 6px 2px 0;box-shadow:none}
.legend{margin-top:14px;border:1px solid var(--border);border-radius:8px;background:var(--bg);padding:12px 14px}
.legend p.lt{font:800 10.5px/1.4 Inter,Arial,sans-serif;text-transform:uppercase;letter-spacing:.1em;color:var(--muted);margin-bottom:8px}
.legend ol{list-style:none;display:flex;flex-direction:column;gap:6px;counter-reset:c}
.legend li{counter-increment:c;font-size:12px;line-height:1.5;padding-left:26px;position:relative}
.legend li:before{content:counter(c);position:absolute;left:0;top:1px;width:18px;height:18px;border-radius:50%;
  background:var(--bad);color:#fff;font:800 10.5px/18px Inter,Arial,sans-serif;text-align:center}
`;

function screenHtml(screen, withCaption) {
  const width = screen.width ?? 1240;
  const inner = screen.nav
    ? `<div class="app">${sidebar(screen.nav)}
         <div class="main">${topbar('Blast Furnace (BF)')}
           <div class="body">${screen.frame}</div>
         </div>
       </div>`
    : `<div class="app">${screen.frame}</div>`;

  return `<!doctype html>
<html><head><meta charset="utf-8" /><style>${CSS}
#stage{width:${width + 52}px}</style></head>
<body><div id="stage">
  ${withCaption ? `<p class="cap">${screen.caption}</p>` : ''}
  <p class="route">Route: ${screen.route}</p>
  <div class="window">
    <div class="chrome"><i></i><i></i><i></i>
      <span class="urlbar">https://plant-maintenance.internal${screen.route.split(',')[0]}</span>
    </div>
    ${inner}
  </div>
  <div class="legend"><p class="lt">What this screen does</p>
    <ol>${screen.legend.map((l) => `<li>${l}</li>`).join('')}</ol>
  </div>
</div></body></html>`;
}

function parseArgs(argv) {
  const opts = { scale: 3, formats: ['png', 'pdf'], combined: true, only: null, withTitle: true };
  for (const arg of argv) {
    if (arg.startsWith('--only=')) {
      opts.only = arg
        .slice(7)
        .split(',')
        .map((n) => Number(n.trim()))
        .filter(Number.isFinite);
    } else if (arg.startsWith('--scale=')) {
      const n = Number(arg.slice(8));
      if (!Number.isFinite(n) || n < 1 || n > 8) throw new Error('--scale must be 1-8');
      opts.scale = n;
    } else if (arg.startsWith('--formats=')) {
      opts.formats = arg.slice(10).split(',').map((f) => f.trim().toLowerCase());
      const bad = opts.formats.filter((f) => !['png', 'pdf'].includes(f));
      if (bad.length) throw new Error(`Unknown format(s): ${bad.join(', ')} (png | pdf)`);
    } else if (arg === '--no-combined') {
      opts.combined = false;
    } else if (arg === '--no-title') {
      opts.withTitle = false;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  return opts;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const selected = opts.only ? SCREENS.filter((s) => opts.only.includes(s.number)) : SCREENS;
  if (selected.length === 0) throw new Error('--only matched no screens (valid: 8-21)');

  const wantPng = opts.formats.includes('png');
  const wantPdf = opts.formats.includes('pdf');
  if (wantPng) await fs.mkdir(path.join(FIGURES_DIR, 'png'), { recursive: true });
  if (wantPdf) await fs.mkdir(path.join(FIGURES_DIR, 'pdf'), { recursive: true });

  const chromium = loadChromium();
  const browser = await chromium.launch();
  const context = await browser.newContext({
    deviceScaleFactor: opts.scale,
    viewport: { width: 1500, height: 1100 },
  });
  const page = await context.newPage();
  page.on('pageerror', (err) => console.error('  ! page error:', err.message));

  const combined = [];
  console.log(`Rendering ${selected.length} screen figure(s) at PNG scale ${opts.scale}x\n`);

  for (const screen of selected) {
    const html = screenHtml(screen, opts.withTitle);
    await page.setContent(html, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    const size = await page.evaluate(() => {
      const el = document.getElementById('stage');
      return { width: Math.ceil(el.scrollWidth), height: Math.ceil(el.scrollHeight) };
    });

    const written = [];
    if (wantPng) {
      await page
        .locator('#stage')
        .screenshot({ path: path.join(FIGURES_DIR, 'png', `${screen.id}.png`), scale: 'device' });
      written.push('png');
    }
    if (wantPdf) {
      await page.pdf({
        path: path.join(FIGURES_DIR, 'pdf', `${screen.id}.pdf`),
        printBackground: true,
        width: `${size.width + 2}px`,
        height: `${size.height + 2}px`,
        pageRanges: '1',
        margin: { top: '0px', right: '0px', bottom: '0px', left: '0px' },
      });
      written.push('pdf');
      combined.push({ screen, html });
    }

    console.log(
      `  Figure ${screen.number}  ${String(size.width).padStart(4)}x${String(size.height).padEnd(4)} px  ->  ${written.join(', ')}  (${screen.id})`,
    );
  }

  // One A4-portrait exhibit holding every screen, for the annexure.
  if (wantPdf && opts.combined && combined.length > 0) {
    const sections = combined
      .map(({ screen }) => {
        const inner = screen.nav
          ? `<div class="app">${sidebar(screen.nav)}<div class="main">${topbar('Blast Furnace (BF)')}<div class="body">${screen.frame}</div></div></div>`
          : `<div class="app">${screen.frame}</div>`;
        return `<section>
            <p class="cap">${screen.caption}</p>
            <p class="route">Route: ${screen.route}</p>
            <div class="shrink"><div class="window">
              <div class="chrome"><i></i><i></i><i></i><span class="urlbar">https://plant-maintenance.internal${screen.route.split(',')[0]}</span></div>
              ${inner}
            </div></div>
            <div class="legend"><p class="lt">What this screen does</p>
              <ol>${screen.legend.map((l) => `<li>${l}</li>`).join('')}</ol></div>
          </section>`;
      })
      .join('\n');

    const doc = `<!doctype html>
<html><head><meta charset="utf-8" /><style>${CSS}
  @page{size:A4 portrait;margin:12mm}
  body{background:#fff}
  section{page-break-after:always;break-after:page}
  section:last-child{page-break-after:auto}
  /* One screen mock is wider than an A4 text block, so each page scales its own
     mock down rather than clipping it; the legend stays at full reading size. */
  .shrink{width:1300px;transform:scale(0.573);transform-origin:top left;height:auto}
  .shrink+.legend{margin-top:0}
</style></head><body>${sections}</body></html>`;

    const doc2 = await context.newPage();
    await doc2.setContent(doc, { waitUntil: 'load' });
    await doc2.evaluate(() => document.fonts.ready);
    const out = path.join(FIGURES_DIR, 'VT_all_screens.pdf');
    await doc2.pdf({ path: out, printBackground: true, format: 'A4' });
    await doc2.close();
    console.log(`\n  Combined  ->  ${path.relative(REPO_ROOT, out)}`);
  }

  await browser.close();
  console.log('\nDone.');
}

main().catch((err) => {
  console.error(`\nrender-screens.mjs failed: ${err.message}`);
  process.exitCode = 1;
});
