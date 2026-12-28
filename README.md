# Legacy.ai Atlas

Explore four generations of a fictional family. The atlas includes 15 people, 17 illustrative records and 27 dated events. A research example shows how to preserve competing claims about the same person.

![Animated walkthrough of Legacy.ai Atlas using fictional records](docs/atlas-demo.gif)

*Actual desktop browser captures from the fictional sample: archive landing, source comparison, ancestry wheel, ribbons, timeline, records, places and summary.*

## Try it locally

Use Node.js 24 and its bundled npm. The build and Node tests use built-in modules only. No install step, account, API key or remote service is required.

```sh
npm run build
npm test
```

Open `Legacy-Atlas-offline.html` in a browser and select **Explore the family atlas**. The generated file stays outside version control. The modular version in `public/` also works on a local static server with that folder as its root.

1. Select Arthur Vale. In **Story** or **Sources**, compare the birth year given by the city directory (1924) with the one given by the marriage register (1926). Each button opens the cited quotation and locator.
2. Search for either year. Both lead to Arthur. The timeline groups the alternatives into one birth event, sorted by the earlier candidate.
3. Export the sample as JSON. Arthur’s birth field is null and `conflictingClaims` preserves both alternatives. The app chooses neither year.

## What the evidence example does

The build runs two fictional jobs through an in-memory contract. It checks that each quotation appears in the supplied text and that the locator matches. A matching quotation alone cannot establish a historical fact. The example uses invented record text, locators and workspace labels. It provides no real authentication, persistence, identity matching or archive access.

The app can read a small subset of GEDCOM locally, up to 1,000,000 bytes and 500 people. Use invented test records only. The app keeps imports in page memory and excludes the sample claims from imported exports. Downloaded files remain on disk. Keep them out of Git.

## Development and checks

- `npm run build` regenerates the checked-in fictional projection and builds the single-file preview. Review any change to `public/conflicts.mjs` alongside the source records.
- `npm test` rebuilds only the offline preview, then checks the projection against the contract, the atlas data, navigation and comparison handlers. The preview tests use a small simulated DOM.
- `npm run test:browser` is optional. It needs a separately installed Playwright module and compatible Chromium. The script accepts an existing executable via `CHROMIUM_PATH`. It intercepts the fictional test host locally and rejects requests to other hosts. Check both desktop and mobile layouts, then verify focus and JSON downloads by hand.

See [the source inventory](PROVENANCE.md) for the origin and scope of each file.

## Contribute

We welcome contributions from designers, genealogists, local-AI researchers and developers. Help improve accessibility, family-graph exploration, GEDCOM interoperability, and private, evidence-grounded local model support. Start with a focused issue or pull request; see [CONTRIBUTING.md](CONTRIBUTING.md) for the test workflow and sample-data rules.

The current release runs locally with no model or API required. Browser-native and MLX model integration are research targets, not implemented or verified features of this release.

## License

[MIT License](LICENSE) · Copyright © 2026 Legacy.ai Atlas contributors.
