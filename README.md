# snip-backend

Tiny URL shortener backend for Snip.

## Requirements

- Bun 1.x
- Zero npm dependencies

## Run

```bash
bun run server.js
```

or

```bash
bun run start
```

## Environment variables

- `PORT` (default `3000`)
- `BASE_URL` used to build `shortUrl` values
- `RAILWAY_PUBLIC_DOMAIN` fallback for `BASE_URL` as `https://$RAILWAY_PUBLIC_DOMAIN`
- `PUBLIC_DIR` optional static directory (`/` serves `index.html`; existing files override same-named short codes)

## API

- `POST /api/links` with `{ "url": "https://..." }`
  - `201` with `{ code, url, shortUrl, hits, createdAt }`
  - `400` on invalid JSON or invalid/non-http(s) URL
- `GET /api/links`
  - `200` array of all links
- `GET /:code`
  - `302` redirect to original URL and increments `hits`
  - `404` when unknown

CORS is open and `OPTIONS` preflight is supported.
