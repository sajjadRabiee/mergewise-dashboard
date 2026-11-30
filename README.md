# mergewise-dashboard

The web dashboard for [mergewise](../mergewise), a local service that reviews the merge requests and pull
requests you are asked to review. The dashboard talks to the service only through its HTTP API (`/api/v1`).

Work in progress.

## Development

Needs Node 20 or newer.

```sh
npm install
npm run dev        # http://localhost:5173, proxies /api to $MERGEWISE_API_URL (default http://127.0.0.1:8777)
npm test           # Vitest
npm run check      # typecheck, tests and the private-material scan
npm run build      # static files in dist/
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

## License

MIT
