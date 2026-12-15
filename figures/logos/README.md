# Logos for Figure 7 (technology-stack collage)

Drop one image file here per technology, named after the id below. `node
figures/render-tech-collage.mjs --list` prints this same list at any time.

- Accepted extensions, in the order the renderer prefers them:
  `.svg` `.png` `.webp` `.avif` `.jpg` `.jpeg`
- **SVG is best** — it scales to any print size without blurring.
- Otherwise use a **transparent PNG** at 256 px or larger on its longest edge.
- Use each project's official mark. A wordmark (logo + name) works, but a plain
  symbol looks tidier in the grid, because the collage prints the name itself
  underneath.

| Filename                 | Technology       |
| ------------------------ | ---------------- |
| `react.svg`              | React            |
| `typescript.svg`         | TypeScript       |
| `vite.svg`               | Vite             |
| `tailwindcss.svg`        | Tailwind CSS     |
| `shadcn-ui.svg`          | shadcn/ui        |
| `radix-ui.svg`           | Radix UI         |
| `lucide.svg`             | Lucide           |
| `wouter.svg`             | Wouter           |
| `tanstack-query.svg`     | TanStack Query   |
| `react-hook-form.svg`    | React Hook Form  |
| `zod.svg`                | Zod              |
| `recharts.png`           | Recharts (org mark; no SVG published) |
| `supabase.svg`           | Supabase         |
| `postgresql.svg`         | PostgreSQL       |
| `deno.svg`               | Deno             |
| `cloudinary.svg`         | Cloudinary       |
| `nodejs.svg`             | Node.js          |
| `pnpm.svg`               | pnpm             |
| `git.svg`                | Git              |
| `github.svg`             | GitHub           |
| `eslint.svg`             | ESLint           |
| `prettier.svg`           | Prettier         |
| `vitest.svg`             | Vitest           |
| `testing-library.svg`    | Testing Library  |
| `playwright.svg`         | Playwright       |
| `vscode.svg`             | VS Code          |

## Where the current files came from

| Source                                                          | Marks |
| --------------------------------------------------------------- | ----- |
| [svglogos.dev](https://svglogos.dev) (`gilbarbara/logos`)        | 20    |
| [svgl.app](https://svgl.app)                                     | shadcn/ui, Radix UI |
| Each project's own site or repository                            | Lucide, Wouter, React Hook Form |
| Set typographically — the project publishes no logo              | Recharts |

Each mark is the property of its respective project and is reproduced here only
to identify the technology in Figure 7.

Anything still missing renders as a labelled dashed placeholder, so the figure is
usable before every logo has arrived and improves as files land. Recharts is
flagged `nomark` in `../render-tech-collage.mjs`, which renders its name as a
typographic cell instead of a placeholder. After adding files, re-run:

```sh
node figures/render-tech-collage.mjs
node figures/build-report.mjs      # so VT_REPORT.html picks up the new image
```
