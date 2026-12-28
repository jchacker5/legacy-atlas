# Contributing to Legacy.ai Atlas

Thank you for helping make family-history research more useful and private.

- Pick a focused improvement: graph navigation, accessible interactions, GEDCOM handling, source comparison, or optional local model research.
- Use the fictional Vale sample or other invented test data only. Never commit private family records, imported archives, credentials, or identifying screenshots.
- Preserve conflicting evidence and cited provenance; an AI suggestion must never silently resolve a historical dispute. Keep offline, no-account core functionality independent of models and remote services.
- Include a short explanation and a regression check with your pull request. If you change the interface, capture the actual fictional sample before and after at desktop and mobile widths.

Run Bun 1.4.4 or newer and `bun run test`; use `bun run build` to regenerate the offline preview. Optional browser checks are described in the README. For locally executed model contributions, document the runtime, model/weight license, resource requirements, privacy boundary, and real inference verification separately from mocks.
