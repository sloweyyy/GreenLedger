<h1 align="center">
  <img src="docs/greenledger-banner.svg" width="100%" alt="GreenLedger — Personal carbon tracker">
</h1>

<p align="center">
  See how travel, energy use, and purchases affect your carbon budget.
</p>

<p align="center">
  <a href="https://greenledger.slowey.dev/?offline"><strong>Try the demo</strong></a> ·
  <a href="https://greenledger.slowey.dev">Open app</a> ·
  <a href="docs/demo/greenledger-presentation.mp4">Watch the tour</a>
</p>

<p align="center">
  <a href="docs/demo/greenledger-presentation.mp4"><img src="docs/demo/greenledger-preview.gif" width="800" alt="GreenLedger dashboard showing emissions by category, followed by a driving estimate and a cycling activity"></a>
</p>

<p align="center">
  43 seconds · <a href="docs/demo/greenledger-presentation.en.srt">English subtitles</a> ·
  <a href="docs/demo/greenledger-demo.mp4">Raw recording</a>
</p>

## Explore your footprint

Try the [sample dashboard](https://greenledger.slowey.dev/?offline) without signing up. Select **Transport** under **By category**. GreenLedger opens the activity log with that filter applied, so you can see which trips contributed to the total.

| What you want to do | Where to start |
| --- | --- |
| Find what changed | **Overview** compares the last 7, 30, or 90 days with the preceding period of the same length. |
| Set a target | **Settings** lets you set a 30-day budget. The dashboard scales it to the period you select. |
| Estimate an activity | **Calculator** shows the estimated impact of driving, flights, electricity, heating, groceries, and shopping before you save. |
| Track low-carbon habits | **Activities** records cycling, walking, and recycling. **Wallet** shows the credits you earn, spend, or transfer. |
| Share your results | **Reports** exports activity data as CSV or JSON. Print a summary or sign in to generate a PDF you can download again. |

### How the numbers work

The [recorded tour](docs/demo/greenledger-presentation.mp4) uses a test account with sample activities. A **24 km drive** at the app’s gasoline-car factor of 0.21 kg CO₂e per km adds **5.04 kg CO₂e**. A **12 km bike ride** earns **6 credits** and leaves the emissions total unchanged.

GreenLedger tracks these separately. Emissions are estimates in kilograms of carbon dioxide equivalent (CO₂e). Credits are internal rewards with no cash value. Spending them on an activity certificate does not offset emissions.

[View emission factors](services/calculator/host/seed.go) · [View activity rewards](services/tracker/host/seed.go)

## Choose a workspace

- **[Demo](https://greenledger.slowey.dev/?offline)** starts with sample records. Open **Settings → Switch to personal workspace** for an empty ledger. Both workspaces save data in this browser only.
- **[Online account](https://greenledger.slowey.dev)** saves your activities, wallet, certificates, and reports across devices. Your budget stays on each device. Refreshing the page requires signing in again.

Local records stay separate from your online account. Export them before clearing browser storage.

## Run locally

Use Node.js 24 or later. Start the dashboard from the repository root.

```sh
cd web
npm ci
npm run dev
```

Open [localhost:5193](http://localhost:5193). This mode runs without a database or API credentials.

<details>
<summary><strong>Run the Go API with PostgreSQL</strong></summary>

Use the Go toolchain specified in [go.work](go.work) and an empty PostgreSQL database. Set `GL_DSN` to the database connection URI and `GL_SECRET` to a random signing secret of at least 32 bytes. Keep both out of the browser build.

From the repository root, migrate the database and start the API.

```sh
go run ./cloud/cmd/server migrate
go run ./cloud/cmd/server
```

In a second terminal, start the dashboard with the API proxy enabled.

```sh
cd web
npm ci
VITE_GATEWAY=hosted npm run dev
```

The dashboard runs on port 5193 and forwards `/api/v1` requests to port 5194. See the [setup and testing guide](web/README.md) for database configuration, browser tests, and deployment.

</details>

## How the hosted app works

A React dashboard built with Vite calls [one Go HTTP function](cloud/api/index.go) on Vercel. It runs six service packages against a private PostgreSQL schema.

| Service | Responsibility |
| --- | --- |
| [Authentication](services/user-auth) | Registers users, signs them in, and issues access tokens. |
| [Calculator](services/calculator) | Applies emission factors and saves calculation history. |
| [Tracker](services/tracker) | Records activities and calculates rewards. |
| [Wallet](services/wallet) | Maintains balances, transfers, and transaction history. |
| [Certificates](services/certifier) | Issues activity certificates and debits the wallet in one transaction. |
| [Reporting](services/reporting) | Generates and stores PDF reports for the account owner. |

The hosted app credits the wallet in the same database transaction that saves an eligible activity. The [Docker Compose stack](docker-compose.yml) runs the services separately for development.

[Deployment guide](web/README.md#deployment) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [MIT license](LICENSE)
