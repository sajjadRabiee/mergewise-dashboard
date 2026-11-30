# mergewise-dashboard

The web dashboard for mergewise, a local service that reviews the merge requests and pull requests you are
asked to review on GitHub and GitLab. The dashboard talks to the service only through its HTTP API (`/api/v1`).

![Overview](docs/screenshots/overview-light.png)

- **Overview**: what is being reviewed now, the next checks and what settles when, today's counts.
- **Queue**: change requests waiting for review, with their settle countdown and Review now.
- **Reviews**: every review with its verdict, comments, outcomes and log; retry, undo and approve.
- **Connections**: add a GitHub or GitLab token, test it, and choose which repos to watch.
- **Lessons**: rules the reviewer learned from replies, with undo.
- **Settings**: review timing, pause, theme.

Light and dark themes, keyboard shortcuts (`g` then `o q r c l s`, `?` for help), down to phone width.

## Using it

The dashboard is a static site. Open it from the service (when it serves the build) or from the dev server,
and paste the API token the service wrote on first start:

```sh
cat ~/.config/mergewise/api-token      # or $MERGEWISE_HOME/api-token
```

The token stays in your browser's local storage and is sent only to the service. Host tokens you add on the
Connections page go to the service, which keeps them in your system keyring; the dashboard never shows them
again.

## Development

Needs Node 20.19+, 22.13+ or 24+ (what Vite 8 and jsdom need).

```sh
npm install
npm run dev        # http://localhost:5173, proxies /api to $MERGEWISE_API_URL (default http://127.0.0.1:8777)
npm test           # Vitest
npm run check      # typecheck, tests and the private-material scan
npm run build      # static files in dist/ (relative paths, so any static server works)
```

Without a running service, start the core's stub, which serves the API examples:

```sh
mergewise dev-stub --port 8777
```

The API types in `src/api/schema.d.ts` are generated from the core's `api/openapi.yaml`:

```sh
npm run gen:api    # reads $MERGEWISE_OPENAPI, default ../mergewise/api/openapi.yaml
npm run check:api  # fails when the committed types are out of date
```

Code layout: `src/api` (generated types, client, event stream), `src/features/<view>` (each view's hooks and
pure view-model functions, which carry the tests), `src/ui` (design tokens and primitives). The look is defined
by `docs/mockups/dashboard.html`; `src/ui/tokens.css` copies its tokens.

## License

MIT
