# GreenLedger web and hosted API

[Open the app](https://greenledger.slowey.dev) or use the [offline workspace](https://greenledger.slowey.dev/?offline).
Sign in to use persistent service data. Refreshing the tab requires signing in again.
The browser keeps the budget preference per account and device. The offline demo and
personal data remain separate in localStorage. Nothing imports those records automatically. Records created on the [original offline workspace](https://greenledger-ui-three.vercel.app/?offline) remain on that origin.

## Architecture

The Vercel project serves Vite and one Go function, which mounts six existing service
packages. The public surface is limited to the routes used by the UI under `/api/v1`.
All six use PostgreSQL in a dedicated schema. Auth issues bearer tokens. The tracker
calls the wallet within the activity transaction. PostgreSQL serializes wallet writes
with an advisory lock. The certifier spends internal points in the same transaction
as issuance. Activity certificates record zero carbon offset. Reports render synchronously
and the authenticated owner can download the stored PDF. This deployment does not need
Kafka, Redis, or a persistent local filesystem.

The emission factors come from the repository's initial data and are estimates.
Self-reported actions, transfers and certificates have no cash value or registry backing.
The public build does not verify ownership of an email address. Use a unique password.

## Local development

Use the Go workspace from the repository root, Node 24 or later, and an empty private
PostgreSQL database. Set `GL_DSN` to the PostgreSQL connection URI with a dedicated
schema in the role's search path. Set `GL_SECRET` to a random signing secret of at
least 32 bytes. Keep both outside the checkout and out of the browser build.

```sh
go run ./cloud/cmd/server migrate
go run ./cloud/cmd/server
```

In another terminal run the following from the repository root.

```sh
cd web
npm ci
VITE_GATEWAY=hosted npm run dev
```

Open http://localhost:5193. The Vite proxy sends calls to port 5194.
Omit VITE_GATEWAY for an offline build. The separate Docker services remain available
through VITE_GATEWAY=local for development, without the hosted transaction adapters.

## Verification

Run from the repository root with the local server running. Chrome is required for
the browser suites. The first two commands each create two independent test accounts
using random passwords and reserved example.invalid addresses. They write records,
including an internal transfer and an activity certificate. Use an isolated database
unless intentionally testing the deployment. Remove CHECK_PDF if pdftotext is absent.

```sh
CHECK_PDF=1 node cloud/check.mjs http://localhost:5194
node web/live.mjs http://localhost:5193
node web/smoke.mjs 'http://localhost:5193/?offline'
go test ./cloud/... ./services/calculator/... ./services/certifier/... ./services/reporting/... ./services/tracker/... ./services/user-auth/... ./services/wallet/... ./shared/...
```

The live suites use 56.51 kWh from Hébrail and Bérard's
[UCI household power dataset](https://doi.org/10.24432/C58K54).
For 17 December 2006, sum all 1,440 one-minute Global_active_power values (kW)
and divide by 60. The tests replay that daily input at the current timestamp.
The expected 25.43 kg is an estimate using the application's global factor of
0.45 kg/kWh. Other activity inputs are fixtures.

## Deployment

Link `web/` to the existing Vercel project. Configure GL_DSN and GL_SECRET as
sensitive production environment variables. Migrate the target using the Go
command above before deploying. The staging script copies an allowlist of browser
files and Go packages into a new directory, resolving the workspace as a single
Go module for the Vercel builder. It excludes local environment files.

```sh
stage="$(mktemp -d)/app"
python3 cloud/stage.py "$stage"
(cd "$stage" && vercel deploy --prod --skip-domain)
```

Check the staged /api/v1/health endpoint, then promote the checked deployment using
`vercel promote`. Deploying only the web directory would remove the API.
