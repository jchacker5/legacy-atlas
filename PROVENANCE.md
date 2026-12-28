# Source and asset inventory

The starting point was the fictional Atlas v2 demo. All five static file digests and the hosting configuration digest matched the production deployment manifest at preparation time. This candidate adds a later, locally tested evidence comparison. Hosting configuration, addresses, service metadata, archived reports, generated previews and test logs are excluded.

| Files | Origin and role |
| --- | --- |
| `public/index.html` | Original Atlas v2 markup, unchanged. Uses only local assets. |
| `public/atlas.svg` | Original fictional Vale diagram, unchanged. Vector geometry, text and local patterns only. No embedded images, fonts, scripts or external references. |
| `public/style.css` | Atlas v2 styles with the comparison panel. Uses system font names. No bundled fonts. |
| `public/app.mjs` | Atlas v2 browser interface with evidence comparison, timeline, search, import and export changes. |
| `public/data.mjs` | Atlas v2 fictional people and records with revised directory and register excerpts for one deliberately disputed date. |
| `public/review.mjs` | Local evidence review functions for the demo. |
| `public/local.mjs`, `public/study.mjs`, `public/study.css`, `tests/local.test.mjs` | Experimental opt-in local Chrome evidence-notes adapter and tests using only the fictional sample. No model weights or remote provider. |
| `public/conflicts.mjs` | Generated from the two fictional records by the fixture build. The two digests identify the invented text. |
| `evidence/contract.mjs`, `evidence/contract.test.mjs` | Unchanged code and tests from the separate fictional evidence contract prototype. |
| `evidence/atlas-fixture.mjs` | Local build adapter from the evidence comparison revision. Only the demonstration projection goes to the browser. |
| `preview.mjs` | Local offline builder from the comparison revision. Inlines the same SVG, CSS, markup and browser modules. |
| `tests/data.test.mjs` | Unchanged Atlas v2 data and GEDCOM cases. |
| `tests/browser.cjs` | Atlas v2 browser checks extended for the comparison revision. Optional Playwright and Chromium are separate tools. |
| `tests/review.test.mjs`, `tests/preview.test.mjs` | Local comparison and offline preview checks with invented data. |
| `package.json`, `.gitignore`, `README.md`, `PROVENANCE.md` | New project packaging, instructions and inventory. |
| `LICENSE` | MIT license with project attribution. |
| `docs/atlas-demo.gif`, `docs/screenshots/*.png` | Actual Chromium screenshots of the fictional sample; no external records or personal data. |
| `CONTRIBUTING.md` | Contribution instructions and privacy guardrails. |

No third-party libraries, binaries, font files, external records or downloaded media are included. This release is licensed under the [MIT License](LICENSE).
