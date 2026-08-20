# Open SaaS on Railway

Deployment sources for [Open SaaS](https://github.com/wasp-lang/open-saas) — the free,
open-source SaaS starter built on [Wasp](https://wasp.sh) — packaged so it deploys on
Railway from GitHub with no manual build step.

## Layout

| Path | Purpose |
|---|---|
| `app/` | Open SaaS `template/app`, vendored from upstream with the Railway changes listed below |
| `Dockerfile.server` | Runs `wasp build`, then builds and runs the Node API server |
| `Dockerfile.client` | Runs `wasp build` + `vite build`, then serves the static React app with Caddy |
| `client/Caddyfile` | Static file serving, SPA fallback, security headers |
| `client/entrypoint.sh` | Rewrites the build-time API URL placeholder at boot |

Both services build from the repository root; each picks its Dockerfile with the
`RAILWAY_DOCKERFILE_PATH` variable.

## Changes to upstream

Every change is marked with a `RAILWAY:` comment next to it.

1. **`src/server/emailSender.wasp.ts` — provider `Dummy` → `SMTP`.** Wasp refuses to build
   for production with the `Dummy` provider. The template ships a Mailpit service, so SMTP
   works with no external mail account.
2. **Env schemas default instead of requiring.** Upstream validates Stripe, Lemon Squeezy,
   Polar, OpenAI, AWS S3, Plausible and Google Analytics credentials at server startup, so
   a fresh deploy cannot boot without accounts at seven third parties. Each is now defaulted
   and documented as an override. The Stripe and OpenAI SDK constructors reject an empty
   string, so their defaults are non-empty inert placeholders.
3. **`src/file-upload/s3Utils.ts` — optional `AWS_S3_ENDPOINT` / `AWS_S3_FORCE_PATH_STYLE`.**
   Lets file uploads use any S3-compatible store; the template points them at a Railway
   managed bucket. Leave `AWS_S3_ENDPOINT` empty for real AWS S3.
4. **`src/analytics/stats.ts` — the hourly stats job degrades instead of aborting.** Upstream
   lets a missing analytics or payment provider throw out of the whole job, which leaves the
   admin dashboard with no `DailyStats` row at all — including the user counts, which need no
   third party. Unconfigured providers now contribute zero.
5. **`src/client/head.wasp.ts` — the hardcoded Plausible scripts are removed.** Upstream
   ships two `<script src=plausible.io>` tags carrying a literal `<your-site-id>`, so every
   deployment beacons page views to a third party nobody configured — and one of the two is
   Plausible's *development* script. Add your own tag once you have a site id.
6. **`src/file-upload/fileUploading.ts` — upload via `XMLHttpRequest`, not `ky`.** Upstream's
   `onUploadProgress` makes fetch stream the request body, which Chrome will only send over
   HTTP/2; Railway's object storage speaks HTTP/1.1 only, so every upload failed at TLS with
   `ERR_ALPN_NEGOTIATION_FAILED`. XHR reports the same progress without a streaming body.
7. **`app/migrations/ — an initial Prisma migration is committed.** Upstream expects you to
   run `wasp db migrate-dev` locally, so it ships none, and `prisma migrate deploy` would
   otherwise start the server against an empty schema.

## Local build

```bash
npm install -g @wasp.sh/wasp-cli@0.25.0
cd app && wasp install && wasp build
REACT_APP_API_URL=http://localhost:3001 npx vite build
```

## Licence

Open SaaS is MIT-licensed; see `app/` and upstream for details.
