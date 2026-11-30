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

The supported way to run the dashboard is **served by the mergewise service, on the service's own origin**.
The dashboard then calls the API on the same origin: no proxy, no CORS.

1. Build it once (and again after updating):

   ```sh
   npm install
   npm run build          # writes dist/
   ```

2. Point the service at the build in its `config.toml` (`~/.config/mergewise/config.toml`, or
   `$MERGEWISE_HOME/config.toml`):

   ```toml
   [ui]
   dashboard_dir = "/path/to/mergewise-dashboard/dist"
   ```

3. Start the service and open it in a browser (default port 8766):

   ```sh
   mergewise serve
   open http://127.0.0.1:8766/
   ```

4. Paste the API token the service wrote on first start, and leave the service address empty:

   ```sh
   cat ~/.config/mergewise/api-token      # or $MERGEWISE_HOME/api-token
   ```

The API token stays in this browser's local storage for the service's origin, and is sent only to the service.
Host tokens you add on the Connections page go to the service, which keeps them in your system keyring (or in
`MERGEWISE_TOKEN_<ID>_READ/WRITE` environment variables when there is no keyring); the dashboard never shows them
again.

If something fails, the dashboard says what: no answer from the service (it isn't running, or the address is
wrong), the service failed (5xx), or it refused the request (4xx), with the service's own message.

## Development

Needs Node 20.19+, 22.13+ or 24+ (what Vite 8 and jsdom need).

```sh
npm install
npm run dev        # http://localhost:5173, proxies /api to $MERGEWISE_API_URL (default http://127.0.0.1:8766)
npm test           # Vitest
npm run check      # typecheck, tests and the private-material scan
npm run build      # static files in dist/, for the service to serve
```

`localhost:5173` is a **development origin only**. Every local Vite project uses it by default, so code from
another project running there could read a token saved by the dashboard. Development builds show a notice
saying so. Use the dashboard the service serves for everyday work.

Without a running service, start the core's stub, which serves the API examples, and point the dev proxy at it:

```sh
mergewise dev-stub --port 8777
MERGEWISE_API_URL=http://127.0.0.1:8777 npm run dev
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
