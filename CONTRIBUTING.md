# Contributing

Thanks for helping. The dashboard is a thin client over the mergewise API, and a few rules keep it that way and keep
it safe to publish.

## Security issues

Report security issues privately through the repository's private vulnerability reporting form (Security > Report a
vulnerability), not in a public issue. Include what you did, what happened, and the dashboard commit you ran.

## Dev setup

Node 20.19+, 22.13+ or 24+.

```sh
npm install
mergewise dev-stub --port 8777                          # in another terminal: the core's stub with example data
MERGEWISE_API_URL=http://127.0.0.1:8777 npm run dev     # http://localhost:5173
```

Against a real service instead, run `mergewise serve` and plain `npm run dev` (the proxy defaults to port 8766). The
dev server is for development only; see the README for why.

## Before you push: `npm run check`

```sh
npm run check      # typecheck, every test, and the private-material scan
npm run check:api  # when the core's api/openapi.yaml changed: are src/api/schema.d.ts and the examples current?
```

Both must pass. `npm run gen:api` regenerates the types and `src/test/examples.json` from the core's contract.

## Rules

- **Tests first.** Write the failing test, watch it fail, then make it pass. Logic lives in pure view-model functions
  (`src/features/<view>/*Model.ts`) and carries the tests; components stay thin.
- **The API contract comes first.** The dashboard codes against the core's `api/openapi.yaml`. If it needs something
  the contract does not have, the contract changes in the core first; do not work around it here.
- **Tokens stay out of reach.** Host tokens are only ever sent to the service, are never kept in the query cache, and
  are never shown again. Mutations that carry a token use `useSecretMutation`.
- **Scrub rule.** No private names, internal hostnames, real tokens or local paths in any file, text or image. Use the
  example data (`acme/api`, `alice`, `bob`, `gitlab.example.com`). `npm run check` runs `scripts/scrub-check.sh`,
  which scans every tracked or new text file; it cannot read images, so you check those yourself.
- **Keep the look.** Cool slate with one highlighter yellow. Colors and type come from `src/ui/tokens.css`, which
  copies `docs/mockups/dashboard.html`; add a token there rather than a one-off color.

## Commits

[Conventional Commits](https://www.conventionalcommits.org/): `feat:`, `fix:`, `docs:`, `test:`, `chore:`, with an
optional scope such as `feat(queue):`. One change per commit, and the tests for it in the same commit. The subject
says what changes for the person using the dashboard.

## Screenshots

Screenshots in `docs/screenshots/` are part of the documentation, so they follow the scrub rule too:

- Take them from a production build (`npm run build && npx vite preview`, with `MERGEWISE_API_URL` pointing at the
  stub), never from `npm run dev`, which shows the development-origin notice.
- Use the stub's example data, or example data like it; never a real account, repo or token.
- Show what the UI really does. If the stub shows "Polling", the screenshot shows "Polling".
- Look at every image before you commit it, and retake the screenshots a change makes out of date in the same pull
  request.
- Strip metadata from generated PNGs (`magick in.png -strip out.png`); the scrub cannot see inside images.

The install icons in `public/` come from the core's `assets/icon/`: `icon-192.png` and `icon-512.png` are
`icon-1024.png` resized, and `icon-maskable-512.png` is `scripts/icons/icon-maskable.svg` rendered at 1024 in a
browser and resized. `manifest.test.ts` checks the manifest and every icon it lists.

## Code of Conduct

Everyone taking part follows the [Code of Conduct](CODE_OF_CONDUCT.md).
