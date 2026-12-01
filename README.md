<p align="center"><img src="public/icon-512.png" width="128" height="128" alt="mergewise icon"></p>

<h1 align="center">mergewise dashboard</h1>

<p align="center">See what <a href="https://github.com/sajjadRabiee/mergewise">mergewise</a> is reviewing, what comes next, and what it said, in one browser tab.</p>

<p align="center">
  <img src="docs/badges/license.svg" alt="license: MIT">
  <img src="docs/badges/node.svg" alt="node: 20.19+, 22.13+ or 24+">
  <img src="docs/badges/react.svg" alt="react: 19">
  <img src="docs/badges/typescript.svg" alt="typescript: 5">
  <img src="docs/badges/vite.svg" alt="vite: 8">
  <img src="docs/badges/api.svg" alt="mergewise API: v1">
</p>

mergewise is a local service that reviews the GitLab merge requests and GitHub pull requests you are asked to review.
This is its web dashboard. It talks to the service only through the service's HTTP API (`/api/v1`) and never sees
your code-host tokens after you hand them over.

![The Overview in the light theme: the review running now, the next 20 minutes, latest reviews and connections](docs/screenshots/overview-light.png)

## What it shows

- **Overview**: what is being reviewed now, the next checks and what settles when, today's counts.
- **Queue**: change requests waiting for review, with their settle countdown. **Review now** starts at once;
  rows with new commits since their last review offer **Review changes**, which reviews only what changed.
- **Reviews**: every review with its verdict, comments, outcomes and log; retry, undo and approve.
- **Connections**: add a GitHub or GitLab token, test it, and choose which repos to watch.
- **Lessons**: rules the reviewer learned from replies, with undo.
- **Settings**: review timing, pause, theme.

Light and dark themes, keyboard shortcuts (`g` then `o q r c l s`, `?` for help), live updates from the service's
event stream, and a layout that works down to phone width. Chrome and Edge can install it as an app.

| Dark theme | Phone |
| --- | --- |
| ![The Overview in the dark theme](docs/screenshots/overview-dark.png) | ![The Overview on a phone, dark theme](docs/screenshots/overview-phone-dark.png) |

**The queue**, with two change requests that have new commits since their last review:

![The Queue: one review running, two rows marked "New changes since last review" with a Review changes button](docs/screenshots/review-changes-queue.png)

**Adding a connection**: pick the host, paste a read token (and optionally a write token), choose the repos.

![Adding a connection: GitHub or GitLab, the address and a name](docs/screenshots/add-connection-light.png)

All screenshots show example data from the service's development stub.

## Run it

The supported way is **served by the mergewise service, on the service's own origin**. The dashboard then calls the
API on that same origin: no proxy and no CORS.

1. Build it (again after each update):

   ```sh
   git clone https://github.com/sajjadRabiee/mergewise-dashboard.git
   cd mergewise-dashboard
   npm install
   npm run build          # writes dist/
   ```

2. Point the service at the build in its `config.toml` (`~/.config/mergewise/config.toml`, or
   `$MERGEWISE_HOME/config.toml`):

   ```toml
   [ui]
   dashboard_dir = "/path/to/mergewise-dashboard/dist"
   ```

3. Start the service and open it (default port 8766):

   ```sh
   mergewise serve
   open http://127.0.0.1:8766/
   ```

4. Paste the API token the service wrote on first start, and leave the service address empty:

   ```sh
   cat ~/.config/mergewise/api-token      # or $MERGEWISE_HOME/api-token
   ```

To use it as an app, click the install icon in the address bar of Chrome or Edge (or find the install item in the
browser's menu). It opens in its own window with the mergewise icon.

The API token stays in this browser's local storage for the service's origin and is sent only to the service. Host
tokens you add on the Connections page go to the service, which keeps them in your system keyring (or in
`MERGEWISE_TOKEN_<ID>_READ/WRITE` environment variables when there is no keyring); the dashboard never shows them
again.

If something fails, the dashboard says what: no answer from the service (it isn't running, or the address is
wrong), the service failed (5xx), or it refused the request (4xx), with the service's own message.

## Development mode

Needs Node 20.19+, 22.13+ or 24+ (what Vite 8 and jsdom need).

```sh
npm install
npm run dev        # http://localhost:5173, proxies /api to $MERGEWISE_API_URL (default http://127.0.0.1:8766)
npm test           # Vitest
npm run check      # typecheck, tests and the private-material scan
npm run build      # static files in dist/, for the service to serve
```

`localhost:5173` is a **development origin only**. Every local Vite project uses it by default, so code from another
project running there could read a token saved by the dashboard. Development builds show a notice saying so. Use the
dashboard the service serves for everyday work.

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

Code layout: `src/api` (generated types, client, event stream), `src/features/<view>` (each view's hooks and pure
view-model functions, which carry the tests), `src/ui` (design tokens and primitives). The look is defined by
`docs/mockups/dashboard.html`; `src/ui/tokens.css` copies its tokens.

## The mergewise family

- [**mergewise**](https://github.com/sajjadRabiee/mergewise): the service. It does the reviewing, owns the API this
  dashboard uses, and serves this dashboard.
- [**mergewise-herdr**](https://github.com/sajjadRabiee/mergewise-herdr): a [Herdr](https://herdr.dev) mod with the
  status, the queue and the main actions in a small window over your terminals.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Everyone taking part follows the [Code of Conduct](CODE_OF_CONDUCT.md).
Report security issues privately through the repository's private vulnerability reporting form (Security > Report a
vulnerability), not in a public issue.

## License

[MIT](LICENSE)
