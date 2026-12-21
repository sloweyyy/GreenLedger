<p align="center">
  <a href="https://slowey.dev/videos/greenledger.mp4"><img src="docs/demo/greenledger-showcase.jpg" width="860" alt="Watch the GreenLedger tour. What does a commute add up to? The dashboard shows 279.9 kg of a 400 kg carbon budget."></a>
</p>

<p align="center">
  <a href="https://greenledger.slowey.dev/?offline"><strong>Try the demo</strong></a> ·
  <a href="https://greenledger.slowey.dev">Sign in</a> ·
  <a href="https://www.behance.net/gallery/260219937/GreenLedger-Personal-Carbon-Tracker-Web-Mobile">View on Behance</a> ·
  <a href="https://slowey.dev/videos/greenledger.mp4">Watch the 29-second tour</a>
</p>

# GreenLedger

GreenLedger tracks estimated emissions from travel, home energy and purchases. Set a carbon budget, preview an activity before you log it, and see how much of your budget remains.

The [Behance case study by Slowey](https://www.behance.net/gallery/260219937/GreenLedger-Personal-Carbon-Tracker-Web-Mobile) follows a commute from the mobile calculator to the desktop report. See the full-size [desktop dashboard](docs/demo/dashboard.png) and [mobile dashboard](docs/demo/mobile.png).

## Try a commute

Open the [interactive demo](https://greenledger.slowey.dev/?offline) without an account. A fresh sample workspace starts with **279.9 kg CO₂e** used out of a **400 kg** budget for the last 30 days.

1. Open **Calculator** and select **24 km** under **Car travel**. The estimate is **4.608 kg CO₂e**, about 1.2% of the budget. Leave this trip unsaved.
2. Switch to **Cycling**, select **12 km**, then choose **Save to activities**. The ride earns **1.2 credits**.
3. Open **Wallet** to see the balance rise from 28.4 to 29.6 credits. In **Reports**, the budget still has **120.1 kg CO₂e** left.

[![GreenLedger compares a drive with a bike ride, adds cycling credits to the wallet and shows the monthly report](docs/demo/greenledger-preview.gif)](https://slowey.dev/videos/greenledger.mp4)

[Watch the cinematic tour in 1080p at 60 fps](https://slowey.dev/videos/greenledger.mp4) · [MP4 in this repository](docs/demo/greenledger-presentation.mp4) · [English subtitles](docs/demo/greenledger-presentation.en.srt)

## Explore your footprint

| Goal | Where to start |
| --- | --- |
| Find what changed | **Overview** compares 7, 30 or 90 days with the previous period. Select **Transport** under **By category** to see the trips behind the total. |
| Set a target | **Settings** lets you set a 30-day budget. The dashboard scales it to the selected period. |
| Check an estimate | **Calculator** previews driving, flights, electricity, heating, groceries and shopping before you save. |
| Track rewards | **Activities** records cycling, walking and recycling. Use **Wallet** to transfer credits or **Certificates** to spend them. |
| Share a report | **Reports** exports CSV or JSON and prints a summary. Signed-in users can generate and download saved PDFs. |

### How the numbers work

GreenLedger measures emissions in kilograms of carbon dioxide equivalent (CO₂e). Credits are internal rewards with no cash value. Spending credits on a certificate leaves the emissions total unchanged.

The [browser demo](web/ledger.js) uses illustrative factors. The hosted app uses the [calculator’s emission factors](services/calculator/host/seed.go) and [tracker’s reward rates](services/tracker/host/seed.go). With the hosted defaults, the same 24 km drive estimates **5.04 kg CO₂e** and the 12 km ride earns **6 credits**.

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

## Credits

Design and development by [Slowey](https://slowey.dev/). The cover uses [Marek Szturc’s forest photograph](https://unsplash.com/photos/TVdimW3Vwyk). The tour uses [Kevin Charit’s aerial photograph of a road in Vietnam](https://unsplash.com/photos/tOSwnD1yd-w). Both photographs are available under the [Unsplash License](https://unsplash.com/license).
