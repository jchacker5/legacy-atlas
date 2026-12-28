# Legacy Atlas

**A family history explorer that keeps the story, the sources, and your privacy together.**

Build a richer picture of where you come from. Explore an interactive ancestry wheel, trace generations, discover dated records, and compare conflicting evidence without automatically deciding which source is true. Everything in the demo runs locally with no account or API key.

[Get started](#try-it-locally) · [Explore the screenshots](#a-look-inside) · [Contribute](CONTRIBUTING.md) · [MIT License](LICENSE)

![Animated walkthrough of the real Legacy Atlas interface using the fictional Vale sample](docs/atlas-demo.gif)

*Actual browser captures. The sample is fictional; the application does not contain anyone's real family records.*

## Try it locally

Use [Bun](https://bun.sh/) 1.4.4 or newer. The build and tests use built-in modules only. No dependency install, account, API key or remote service is required.

```sh
bun run build
bun run test
```

Open `Legacy-Atlas-offline.html` in a browser and select **Explore the family atlas**. The generated file stays outside version control. The modular version in `public/` also works on a local static server with that folder as its root.

1. Select Arthur Vale. In **Story** or **Sources**, compare the birth year given by the city directory (1924) with the one given by the marriage register (1926). Each button opens the cited quotation and locator.
2. Search for either year. Both lead to Arthur. The timeline groups the alternatives into one birth event, sorted by the earlier candidate.
3. Export the sample as JSON. Arthur’s birth field is null and `conflictingClaims` preserves both alternatives. The app chooses neither year.

## A look inside

![Landing page and family diagram](docs/screenshots/landing.png)

| Explore people and generations | Trace lineage across time |
| --- | --- |
| ![Interactive ancestry wheel and selected person](docs/screenshots/ancestry.png) | ![Lineage ribbons](docs/screenshots/ribbons.png) |
| **Timeline** | **Source library** |
| ![Timeline view](docs/screenshots/timeline.png) | ![Source library](docs/screenshots/records.png) |
| **Places** | **Family story** |
| ![Places view](docs/screenshots/places.png) | ![Family story overview](docs/screenshots/story.png) |

### Compare conflicting evidence

![Evidence comparison with actual fictional source citation](docs/screenshots/evidence.png)

## What the evidence example does

The build runs two fictional jobs through an in-memory contract. It checks that each quotation appears in the supplied text and that the locator matches. A matching quotation alone cannot establish a historical fact. The example uses invented record text, locators and workspace labels. It provides no real authentication, persistence, identity matching or archive access.

The app can read a small subset of GEDCOM locally, up to 1,000,000 bytes and 500 people. Use invented test records only. The app keeps imports in page memory and excludes the sample claims from imported exports. Downloaded files remain on disk. Keep them out of Git.

## Development and checks

- `bun run build` regenerates the checked-in fictional projection and builds the single-file preview. Review any change to `public/conflicts.mjs` alongside the source records.
- `bun run test` rebuilds only the offline preview, then checks the projection against the contract, the atlas data, navigation and comparison handlers. The preview tests use a small simulated DOM.
- `bun run test:browser` is optional. It needs a separately installed Playwright module and compatible Chromium. The script accepts an existing executable via `CHROMIUM_PATH`. It intercepts the fictional test host locally and rejects requests to other hosts. Check both desktop and mobile layouts, then verify focus and JSON downloads by hand.

See [the source inventory](PROVENANCE.md) for the origin and scope of each file.

## Contribute

We welcome contributions from designers, genealogists, local-AI researchers and developers. Help improve accessibility, family-graph exploration, GEDCOM interoperability, and private, evidence-grounded local model support. Start with a focused issue or pull request; see [CONTRIBUTING.md](CONTRIBUTING.md) for the test workflow and sample-data rules.

The core runs locally without any model or API. The experimental **evidence notes** dialog for the fictional Arthur Vale case can explicitly invoke an already available local Chrome Prompt API model to suggest relevant citations. It never receives imported family data, downloads a model, saves model output or accepts disputed facts. When a model is unavailable, the deterministic evidence notes work offline. Real model inference has not yet been verified; MLX is a research target, not included.

## License

[MIT License](LICENSE) · Copyright © 2026 Legacy.ai Atlas contributors.
