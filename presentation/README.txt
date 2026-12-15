VT PRESENTATION CONTENT PACKAGE

Start with PRESENTATION_CONTENT.md: concise copy for all 19 template slides,
tables, visual placement suggestions and report-source notes. This is a content
package for assembling the supplied template, not a finished PowerPoint deck.

visuals/ contains seven PNG images copied from the project report, plus six
newly rendered SVG/PNG pairs named 01-development through 06-image-upload.
Use 01-development.svg or .png for the landscape Slide 9 diagram.
Figure 11 is an annotated interface mock, not a production screenshot.

diagrams/ contains six separately editable .mjs sources and two shared helpers.
previews/ contains generated HTML previews and editable Mermaid .mmd text.
vendor/ contains the report's existing Mermaid bundle for offline rendering.

USE A READY-MADE IMAGE
Insert a PNG from visuals/ into the matching slide listed in the content file.
The original development diagram is portrait-oriented; the generated preview
of 01-development is a condensed landscape version suitable for Slide 9.

EDIT AND REGENERATE A DIAGRAM
Requires Node.js, with no npm installation needed. From the repository root:

  node presentation/diagrams/01-development.mjs
  node presentation/diagrams/02-architecture.mjs
  node presentation/diagrams/03-data-model.mjs
  node presentation/diagrams/04-access.mjs
  node presentation/diagrams/05-lifecycles.mjs
  node presentation/diagrams/06-image-upload.mjs

Or generate every preview:

  node presentation/diagrams/build-all.mjs

Open the corresponding previews/*.html file in a modern browser, then click
Download SVG. Keep vendor/ and previews/ in their supplied relative locations.
The HTML files use local scripts, with no network requests. The generators
produce HTML and Mermaid source; SVG generation occurs in the browser.
Already-generated previews can be used without Node.js.

The five detailed diagrams preserve the report's Mermaid definitions.
01-development is a shortened landscape adaptation of report Figure 1.
This package does not edit the report, its figure generators or application code.

Before presenting, enter your actual name, roll number, branch, organization,
guide and presentation date. Avoid claiming measured savings or an official
plant deployment: those are not established by the report.

Validation: All six previews rendered successfully in Chromium. SVG and PNG
exports were visually inspected. All eight .mjs files passed Node syntax checks.
No application implementation changed; frontend tests/build were not rerun.
