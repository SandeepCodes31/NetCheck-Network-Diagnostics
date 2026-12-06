# NetCheck — Network Information & Diagnostic Dashboard

NetCheck is a lightweight, client-side **Network Information and Diagnostic Dashboard** built with React, Vite, and native Browser APIs. It gives developers and users an instant readout of their public IP address, ISP/ASN, approximate geolocation, HTTP request latency, live connectivity status, and browser runtime environment—with zero backend dependencies and zero API keys.

---

## Features

- **Live Connectivity Detection**: Tracks `navigator.onLine` and `online`/`offline` browser events via `useSyncExternalStore`, immediately updating the status banner and pausing network calls when offline.
- **Public IP & Geolocation**: Fetches Public IP (`IPv4`/`IPv6`), ISP provider, Autonomous System Number (ASN), city, region, country, and IP-reported timezone with automatic sequential fallbacks.
- **One-Click Copy**: Copy the detected Public IP address to the clipboard with transient confirmation feedback.
- **HTTP Request Latency Testing**: Measures round-trip HTTP request time using `performance.now()` with `cache: 'no-store'` and a unique cache-busting query nonce, classifying latency as **Low** (`< 100 ms`), **Moderate** (`100–250 ms`), or **High** (`> 250 ms`), with concurrency protection and a dedicated **Test Again** button.
- **Network Connection Telemetry**: Reads `navigator.connection` (`effectiveType`, `downlink`, `rtt`, `saveData`) where supported, updates live on `change` events, and displays `"Not supported"` in unsupported browsers.
- **Device & Browser Environment**: Detects browser name/version, operating system, `Intl` timezone + UTC offset, and User-Agent string.
- **Dark Navy & Light Themes**: Defaults to a dark navy developer palette with blue/cyan accents and includes a persistent Light/Dark theme toggle synced via `<meta name="color-scheme">` and `localStorage`.
- **Resilient UX**: Skeleton loading states, `AbortController` 8-second request timeouts, stale-response guards, inline error recovery banners with Retry, and a React `ErrorBoundary`.

---

## Tech Stack

- **UI Library**: React 19 (functional components & custom hooks)
- **Build Tool**: Vite 8
- **Language**: JavaScript (ES6+)
- **Styling**: Native CSS (Cascade Layers, Custom Properties, CSS Grid & Flexbox, `light-dark()`)
- **Browser APIs**: Fetch API, `AbortController`, Performance API (`performance.now()`), `navigator.onLine`, Network Information API (`navigator.connection`), `Intl.DateTimeFormat`, User-Agent Client Hints, Clipboard API
- **Linting & Testing**: Oxlint, Node.js built-in test runner (`node --test`)

---

## Project Structure

```text
NetCheck/
├── docs/
│   └── screenshots/
│       └── mobile-dashboard.png
├── public/
│   └── favicon.svg
├── src/
│   ├── components/
│   │   ├── ConnectionDetails.jsx
│   │   ├── DeviceInformation.jsx
│   │   ├── ErrorBoundary.jsx
│   │   ├── Footer.jsx
│   │   ├── Header.jsx
│   │   ├── Icons.jsx
│   │   ├── InfoCard.jsx
│   │   ├── NetworkGrid.jsx
│   │   ├── RefreshButton.jsx
│   │   ├── SkeletonText.jsx
│   │   └── StatusIndicator.jsx
│   ├── hooks/
│   │   ├── useConnectionInfo.js
│   │   ├── useLatency.js
│   │   ├── useNetworkInfo.js
│   │   └── useOnlineStatus.js
│   ├── services/
│   │   ├── latencyService.js
│   │   └── networkService.js
│   ├── utils/
│   │   ├── browserInfo.js
│   │   └── connectionInfo.js
│   ├── App.css
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── tests/
│   └── reliability.test.js
├── index.html
├── package.json
└── README.md
```

---

## Installation & Local Development

### Prerequisites

- Node.js `>= 20` (tested on Node `v22.16.0`)
- npm `>= 10`

### Setup

```bash
git clone https://github.com/SandeepCodes31/NetCheck-Network-Diagnostics.git
cd NetCheck-Network-Diagnostics
npm install
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`).

### Available Scripts

| Script | Description |
| :--- | :--- |
| `npm run dev` | Start the Vite development server with HMR |
| `npm run build` | Create the production bundle in `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run Oxlint across the project |
| `npm test` | Run automated unit & reliability tests (`node --test`) |

---

## Screenshots

| Mobile Dashboard (Dark Navy Theme) |
| :---: |
| ![NetCheck Mobile Dashboard](docs/screenshots/mobile-dashboard.png) |

---

## API Documentation

NetCheck requires **no API keys** and **no backend server**. All lookups run client-side over HTTPS with CORS support and an 8-second `AbortController` timeout.

### 1. Public IP & Geolocation (`src/services/networkService.js`)

`getNetworkInfo({ signal, timeoutMs })` queries providers sequentially—moving to the next provider **only** when the previous provider fails (so normal page loads execute only 1 request):

| Priority | Endpoint | Fields Used | Notes |
| :--- | :--- | :--- | :--- |
| Primary | `https://ipinfo.io/json` | `ip`, `city`, `region`, `country`, `org`, `timezone` | Splits `org` (e.g. `AS45271 Vodafone Idea Ltd`) into `asn` and `isp` |
| Fallback 1 | `https://ipapi.co/json/` | `ip`, `version`, `city`, `region`, `country_name`, `org`, `asn`, `timezone` | Validates `data.error` flag |
| Fallback 2 | `https://api.ipify.org?format=json` | `ip` | IP + IPv4/IPv6 fallback when geolocation providers are blocked or rate-limited |

**Normalized Return Shape:**

```js
{
  ip: '49.15.230.3',
  ipVersion: 'IPv4',
  city: 'Pimpri',
  region: 'Maharashtra',
  country: 'India',
  countryCode: 'IN',
  isp: 'Vodafone Idea Ltd',
  asn: 'AS45271',
  timezone: 'Asia/Kolkata',
  source: 'ipinfo.io',
}
```

### 2. HTTP Latency Probe (`src/services/latencyService.js`)

`measureHttpLatency({ signal, timeoutMs })` sends a `GET` request with `cache: 'no-store'` and a unique `?_nc=<timestamp>-<random>` query string:

| Priority | Endpoint | Purpose |
| :--- | :--- | :--- |
| Primary | `https://cloudflare.com/cdn-cgi/trace?_nc=...` | Lightweight edge trace endpoint |
| Fallback | `https://api.ipify.org?format=json&_nc=...` | Secondary CORS-enabled JSON endpoint |

**Latency Classification:**
- **Low**: `< 100 ms`
- **Moderate**: `100–250 ms`
- **High**: `> 250 ms`

---

## Known Limitations

- **HTTP Latency vs. ICMP Ping**: Browsers cannot send raw ICMP echo packets. NetCheck measures HTTP round-trip time (including TLS/HTTP overhead on cold connections), which is typically higher than ICMP `ping`.
- **Network Information API (`navigator.connection`)**: Supported in Chromium-based browsers (Chrome, Edge, Opera, Android WebView). **Not supported** in Safari and disabled/partial in Firefox; unsupported fields explicitly render `"Not supported"`.
- **IP Geolocation Accuracy**: Location is approximate (city/region level) based on ISP routing and will reflect VPN, corporate proxy, or mobile carrier gateway exit nodes.
- **Dual-Stack IPv4/IPv6**: A single browser `fetch()` uses whichever address family (`A` or `AAAA` record) the OS/network prefers for that endpoint.
- **`navigator.onLine`**: Indicates local network interface availability rather than guaranteed end-to-end internet access (captive portals can still report `true`).
- **Ad Blockers & Rate Limits**: Privacy extensions or strict firewalls may block third-party IP lookup domains, and free API tiers enforce per-IP rate limits (`HTTP 429`).

---

## Future Improvements

- Multi-sample HTTP latency averaging (e.g. median + jitter across 3 warm requests).
- Dual-stack IPv4 + IPv6 concurrent lookup (`api.ipify.org` + `api6.ipify.org`).
- Export diagnostics report as JSON or Markdown for bug/support tickets.
- Optional diagnostic history log across manual refreshes during a session.

---

## Deployment (Vercel)

1. Push the repository to GitHub (`main` branch).
2. Import the repository in [Vercel](https://vercel.com/).
3. Vercel automatically detects **Vite**:
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - **Environment Variables**: None required.
4. Deploy and verify the live HTTPS URL in both desktop and mobile browsers.
