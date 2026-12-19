# GreenLedger web

[Open the deployed UI](https://greenledger-ui-three.vercel.app)

Use Node 24 and run these commands from `web/`.

```sh
npm ci
npm run dev
```

Open http://localhost:5193. Run `npm run build` for a static bundle in `dist/`.
Run `npm test` with the dev server running and Google Chrome installed.
Pass a deployed URL with `npm test -- https://greenledger-ui-three.vercel.app`.
Tests use fresh, isolated browser contexts. Only run the smoke suite in demo mode.

## Workspaces

The public build has no server connection. It opens with rolling sample data.
Use **Settings → Switch to personal workspace** for a separate empty ledger.
Both workspaces use localStorage. Clearing site data clears the ledger.
Exports include activities in the selected period. PDF uses the browser print dialog.

All local emission factors in `ledger.js` are illustrative. Flight distance is user-supplied.
Actions earn simulated credits. Transfers and certificates are local examples with no external effect.
The budget scales from the 30-day setting. Comparison periods are consecutive windows of equal length.

## Optional Go service integration

The integration is experimental. It requires all six running services, initialized databases,
matching JWT configuration and suitable emission factors. Do not publish development credentials.

- Run `VITE_GATEWAY=local npm run dev` to use Vite's development proxy. The proxy maps
  calculator, tracker, wallet, auth, reports and certificates to localhost ports 8081 through 8086.
- For a gateway matching `../api-gateway/nginx.conf`, set `VITE_GATEWAY` to its HTTPS origin
  without a trailing slash before building. The client repeats service prefixes because
  that config strips the first one. The reporting service uses the inner path `/reports/`.
  Compose uses different Traefik routing. The local proxy bypasses it.
- API mode starts on sign-in. Tokens stay in memory. Reload to start another session.
  The UI reads account history at login and after writes. Browser exports remain available.
  Server-side PDF requests appear in the reports list. Sign-out clears the client session.
- Keep the public deployment in demo mode until testing the full stack and reviewing authentication,
  credit settlement, emission factors and certificate issuance. Never put secrets in VITE variables.
