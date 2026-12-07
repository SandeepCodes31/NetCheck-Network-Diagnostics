<div align="center">

# NetCheck – Advanced Network Information & Diagnostics Dashboard

**Know Your Network. Understand Your Connection.**

A modern, client-side network intelligence, performance testing, and diagnostics platform built with React, Vite, and native Browser APIs—delivering real-time IP telemetry, interactive geolocation mapping, HTTP speed & latency benchmarks, quality scoring, historical analytics, DNS-over-HTTPS inspection, website reachability checks, privacy exposure insights, and downloadable PDF reports with zero backend dependencies.

[![React](https://img.shields.io/badge/React-19-149eca?logo=react&logoColor=white)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)](https://vite.dev/)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES6%2B-f7df1e?logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![Leaflet](https://img.shields.io/badge/Leaflet-1.9-199900?logo=leaflet&logoColor=white)](https://leafletjs.com/)
[![Recharts](https://img.shields.io/badge/Recharts-3.11-22b5bf)](https://recharts.org/)
[![jsPDF](https://img.shields.io/badge/jsPDF-4.2-c0392b)](https://github.com/parallax/jsPDF)
[![Oxlint](https://img.shields.io/badge/Oxlint-0%20Warnings-0f766e)](https://oxc.rs/)

**[GitHub Repository](https://github.com/SandeepCodes31/NetCheck-Network-Diagnostics)** &nbsp;•&nbsp; **Live Demo:** *Not yet deployed (run locally via `npm run preview`)*

</div>

---

## Table of Contents

- [Application Preview](#application-preview)
- [Features](#features)
- [Technology Stack](#technology-stack)
- [Project Architecture](#project-architecture)
- [Installation and Setup](#installation-and-setup)
- [API Integration](#api-integration)
- [Privacy and Technical Limitations](#privacy-and-technical-limitations)
- [Future Roadmap](#future-roadmap)
- [Contribution Guidelines](#contribution-guidelines)
- [License and Acknowledgements](#license-and-acknowledgements)

---

## Application Preview

All screenshots below were captured directly from a running NetCheck build with live browser and network telemetry.

### 1. Main Dashboard Overview

![NetCheck Main Dashboard](screenshots/dashboard.png)

> Full desktop dashboard featuring connectivity status, core public network cards, persistent theme switcher, **Download PDF Report** export, and global **Refresh** trigger.

### 2. Network, Connection & Device Information

![Network and Device Information](screenshots/network-information.png)

> Displays `navigator.connection` telemetry (`effectiveType`, `downlink`, `rtt`, `saveData`) alongside detected browser name/version, operating system, `Intl` timezone with UTC offset, and raw User-Agent string.

### 3. Internet Speed Test

![Internet Speed Test](screenshots/speed-test.png)

> Real multi-stage HTTP download (`0.5 MB – 5 MB`), upload (`256 KB – 2 MB`), median latency (6 probes), and jitter gauges executed against `speed.cloudflare.com` with Start, Cancel, and Retest controls.

### 4. Network Quality Analyzer

![Network Quality Analyzer](screenshots/network-quality.png)

> Weighted 0–100 scoring breakdown across Download (`30%`), Latency (`25%`), Upload (`20%`), Jitter (`15%`), and Stability (`10%`), surfacing detected bottlenecks and practical troubleshooting steps.

### 5. Network History & Analytics

![Network History & Analytics](screenshots/network-analytics.png)

> Interactive **Recharts** trend charts for throughput, latency, jitter, and quality score with Today / Last 7 Days / Last 30 Days filters, summary metrics, and per-session deletion backed by `localStorage`.

### 6. DNS Lookup & Analyzer

![DNS Lookup & Analyzer](screenshots/dns-lookup.png)

> Client-side DNS-over-HTTPS query tool supporting `A`, `AAAA`, `MX`, `NS`, `TXT`, and `CNAME` records (individually or via **Lookup All**) with TTL, priority, validation states, and one-click copy actions.

### 7. Website Connectivity Checker

![Website Connectivity Checker](screenshots/website-checker.png)

> Sequential website reachability inspector reporting HTTP status codes, response latency, timestamps, and transparent separation between CORS-readable endpoints and opaque CORS-restricted responses.

### 8. Live Network Monitor

![Live Network Monitor](screenshots/live-monitor.png)

> Real-time listener for browser `online`, `offline`, and `navigator.connection` `change` events with accumulated online/offline session timers, Start/Stop controls, and an activity timeline.

### 9. Location Intelligence (IP Geolocation Map)

![Location Intelligence Map](screenshots/location-intelligence.png)

> Interactive **Leaflet** + **OpenStreetMap** visualization plotting approximate IP coordinates with a 15 km radius overlay, popup metadata, postal code, timezone, and explicit approximate-location disclaimer.

### 10. Privacy & Diagnostic PDF Export

| Privacy & Network Information Panel | Diagnostic PDF Report Export |
| :---: | :---: |
| ![Privacy & Network Information Panel](docs/screenshots/privacy-panel.png) | ![Diagnostic PDF Report Export](screenshots/diagnostic-report.png) |

> **Left:** Privacy & exposure panel testing DoH resolver availability (`AD` DNSSEC flags), transport security, and browser sandbox limits. **Right:** Header confirmation state (`PDF Downloaded`) after exporting a multi-section A4 diagnostic PDF (`netcheck-diagnostic-report-YYYY-MM-DD_HH-mm.pdf`) via `jsPDF` and `jspdf-autotable`. *(Optional: you may replace `screenshots/diagnostic-report.png` with an opened PDF viewer capture if you wish to showcase the rendered pages directly.)*

### Screenshot Coverage Checklist

- [x] `screenshots/dashboard.png` — Main Dashboard
- [x] `screenshots/network-information.png` — Network, Connection & Device Information
- [x] `screenshots/speed-test.png` — Internet Speed Test
- [x] `screenshots/network-quality.png` — Network Quality Analyzer
- [x] `screenshots/network-analytics.png` — Network History & Analytics
- [x] `screenshots/dns-lookup.png` — DNS Lookup & Analyzer
- [x] `screenshots/website-checker.png` — Website Connectivity Checker
- [x] `screenshots/live-monitor.png` — Live Network Monitor
- [x] `screenshots/location-intelligence.png` — Location Intelligence Map
- [x] `screenshots/diagnostic-report.png` — PDF Export Confirmation *(swap with an open PDF viewer capture optionally)*

---

## Features

### Network Intelligence

- **Public IP Address Detection**: Resolves your active external IPv4 or IPv6 address from HTTPS endpoints with sequential multi-provider fallback and one-click clipboard copy.
- **ISP & Organization Identification**: Splits ASNs (e.g., `AS45271`) and ISP organization names for clear routing attribution.
- **Approximate IP Geolocation**: Extracts city, region, country name/code, postal code (when returned), coordinates, and IP-reported timezone.
- **Privacy & Exposure Diagnostics**: Explains what information standard HTTP requests expose (IP, headers, runtime hints, DNS/SNI path visibility) and distinguishes tested DoH/browser signals from sandbox-restricted OS data.

### Browser and Device Information

- **Browser & OS Detection**: Identifies browser brand/version via User-Agent Client Hints (`navigator.userAgentData`) with User-Agent string fallback.
- **Timezone & Locale Telemetry**: Resolves client IANA timezone and UTC offset using `Intl.DateTimeFormat`.
- **Network Information API (`navigator.connection`)**: Reads live `effectiveType`, `downlink` (Mbps), `rtt` (ms), and `saveData` preference where supported, falling back to `"Not supported"` on unsupported browsers.
- **Browser Security Signals**: Audits HTTPS transport protocol, `window.isSecureContext`, `crypto.subtle`, `navigator.cookieEnabled`, Global Privacy Control (`GPC`), Do Not Track (`DNT`), and `RTCPeerConnection` interface presence.

### Connectivity Monitoring

- **Real-Time Online/Offline Tracking**: Subscribes to `window` `online`/`offline` events via `useSyncExternalStore` to reflect connectivity state immediately and halt network calls when offline.
- **Live Network Monitor & Activity Timeline**: Tracks connection state transitions, `navigator.connection` profile changes, accumulated online/offline session durations, and Start/Stop/Clear controls with full listener cleanup on unmount.

### Network Performance

- **HTTP Latency Probe**: Measures uncached HTTPS round-trip latency (`performance.now()` + `cache: 'no-store'` + unique query nonce), classifying latency as **Low** (`< 100 ms`), **Moderate** (`100–250 ms`), or **High** (`> 250 ms`).
- **Download, Upload & Jitter Speed Test**: Runs sequential HTTP latency probes (median + consecutive jitter variation), progressive download streams, and upload POST payloads with animated SVG gauges, phase progress, cancellation, and retesting.
- **Network Quality Analyzer**: Scores overall quality (`0–100`: `Excellent`, `Good`, `Fair`, `Poor`) from actual measured metrics, re-normalizing weights when optional metrics are missing and generating specific diagnostic warnings and remediation advice.

### Advanced Diagnostic Tools

- **DNS Lookup & Analyzer**: Validates public domain names (`normalizeAndValidateDomain`), queries `A`, `AAAA`, `MX`, `NS`, `TXT`, and `CNAME` records via Cloudflare DoH / Google Public DNS, displays TTL and MX priority, and flags `NXDOMAIN` or API errors cleanly.
- **DoH Resolver & DNSSEC Check**: Independently probes Cloudflare DoH (`cloudflare-dns.com`) and Google Public DNS (`dns.google`) for reachability, latency, and `AD` (DNSSEC Authenticated Data) flags.
- **Website Connectivity Checker**: Validates/normalizes URLs (`http:`/`https:`, rejects unsafe schemes and credentials) and differentiates CORS-readable HTTP status responses from CORS-restricted `opaque` reachability, timeouts, and network errors.

### Location Intelligence

- **Interactive IP Geolocation Map**: Renders OpenStreetMap tiles via **Leaflet**, displays a custom marker pin and a 15 km approximate uncertainty circle, provides formatted `N/S` and `E/W` coordinates, handles missing/partial coordinates gracefully, and supports manual **Refresh Location**.

### Analytics and Reporting

- **Network History & Analytics**: Automatically saves completed speed tests into `localStorage`, recovers safely from corrupted JSON payloads, filters across Today / Last 7 Days / Last 30 Days, plots interactive **Recharts** trend graphs, summarizes average/best metrics, and lets users delete single records or clear all history.
- **Downloadable PDF Diagnostic Reports**: Compiles live IP, ISP, geolocation, IPv4/IPv6, speed/latency/jitter results, quality scores, diagnostic recommendations, and client environment metadata into a structured, multi-section A4 PDF downloaded directly in the browser.

---

## Technology Stack

| Category | Technologies Verified in Repository |
| :--- | :--- |
| **Frontend** | React 19 (`react`, `react-dom`), JavaScript (ES6+ Modules), Vite 8 (`vite`, `@vitejs/plugin-react`), Native CSS (`@layer`, custom properties, `light-dark()`, Grid/Flexbox) |
| **Visualization & Reporting** | `leaflet` (`^1.9.4`) + OpenStreetMap tiles, `recharts` (`^3.11.3`), `jspdf` (`^4.2.1`) + `jspdf-autotable` (`^5.0.9`) |
| **Browser APIs** | Fetch API, `AbortController`, Performance API (`performance.now()`), Network Information API (`navigator.connection`), `navigator.onLine`, `window.isSecureContext`, Web Crypto (`crypto.subtle`), `Intl.DateTimeFormat`, User-Agent Client Hints, Clipboard API, `localStorage` |
| **External APIs** | `ipinfo.io`, `ipapi.co`, `get.geojs.io`, `api.ipify.org`, `cloudflare.com/cdn-cgi/trace`, `speed.cloudflare.com`, `cloudflare-dns.com/dns-query`, `dns.google/resolve`, `tile.openstreetmap.org` |
| **Backend** | None — 100% client-side SPA architecture |
| **Storage** | Browser `localStorage` via modular adapter (`src/services/historyRepository.js`) |
| **Tooling & Testing** | Git, GitHub, Oxlint (`oxlint`), Node.js built-in test runner (`node --test`) |

---

## Project Architecture

NetCheck separates presentation components, reactive hook orchestration, external API transport, and pure domain utilities:

- **Components (`src/components/`)**: Stateless/presentational UI panels (`NetworkGrid`, `SpeedTestSection`, `QualityAnalyzerSection`, `HistoryAnalyticsSection`, `DnsLookupSection`, `WebsiteCheckerSection`, `LiveMonitorSection`, `IpGeolocationMapSection`, `PrivacyNetworkPanel`, `DownloadReportButton`), shared UI primitives (`CopyButton`, `InfoCard`, `SkeletonText`, `Header`, `Footer`, `Icons`), and a top-level `ErrorBoundary`.
- **Custom Hooks (`src/hooks/`)**: Stateful lifecycle hooks (`useNetworkInfo`, `useLatency`, `useSpeedTest`, `useNetworkHistory`, `useDnsLookup`, `useWebsiteChecker`, `useNetworkMonitor`, `usePrivacyDiagnostics`, `useConnectionInfo`, `useOnlineStatus`) that manage loading/error states, concurrency locks, and `AbortController`/listener cleanup on unmount.
- **Service Layer (`src/services/`)**: Framework-agnostic async clients (`networkService`, `latencyService`, `speedTestService`, `dnsService`, `websiteCheckerService`, `pdfReportService`, `historyRepository`) handling provider fallbacks, payload normalization, and timeout enforcement.
- **Utilities (`src/utils/`)**: Pure deterministic logic for request timeouts (`requestSignal`), quality scoring (`networkQualityAnalyzer`), analytics aggregation (`historyAnalytics`), domain/URL validation (`dnsUtils`, `urlUtils`), privacy posture (`privacyInfo`), monitor durations (`networkMonitorUtils`), and device/connection detection (`browserInfo`, `connectionInfo`).

```mermaid
flowchart LR
  User["User / Browser Events"] --> UI["React Dashboard Components (App.jsx)"]
  UI --> Hooks["Custom Hooks (src/hooks/*)"]
  Hooks --> Utils["Pure Utilities (Scoring, Validation, Signal, Privacy)"]
  Hooks --> Services["API & Export Services (src/services/*)"]
  Services --> External["Public HTTPS Endpoints (ipinfo, Cloudflare, Google DoH, OSM)"]
  Hooks --> Storage["localStorage Adapter (historyRepository.js)"]
  Services --> PDF["Client PDF Builder (jsPDF + autotable)"]
```

### Repository Structure

```text
NetCheck/
├── docs/
│   └── screenshots/
│       ├── mobile-dashboard.png
│       └── privacy-panel.png
├── public/
│   └── favicon.svg
├── screenshots/
│   ├── dashboard.png
│   ├── diagnostic-report.png
│   ├── dns-lookup.png
│   ├── live-monitor.png
│   ├── location-intelligence.png
│   ├── network-analytics.png
│   ├── network-information.png
│   ├── network-quality.png
│   ├── speed-test.png
│   └── website-checker.png
├── src/
│   ├── components/
│   │   ├── ConnectionDetails.jsx
│   │   ├── CopyButton.jsx
│   │   ├── DeviceInformation.jsx
│   │   ├── DnsLookupSection.jsx
│   │   ├── DownloadReportButton.jsx
│   │   ├── ErrorBoundary.jsx
│   │   ├── Footer.jsx
│   │   ├── Header.jsx
│   │   ├── HistoryAnalyticsSection.jsx
│   │   ├── Icons.jsx
│   │   ├── InfoCard.jsx
│   │   ├── IpGeolocationMapSection.jsx
│   │   ├── LiveMonitorSection.jsx
│   │   ├── NetworkGrid.jsx
│   │   ├── PrivacyNetworkPanel.jsx
│   │   ├── QualityAnalyzerSection.jsx
│   │   ├── RefreshButton.jsx
│   │   ├── SkeletonText.jsx
│   │   ├── SpeedometerGauge.jsx
│   │   ├── SpeedTestSection.jsx
│   │   ├── StatusIndicator.jsx
│   │   └── WebsiteCheckerSection.jsx
│   ├── hooks/
│   │   ├── useConnectionInfo.js
│   │   ├── useDnsLookup.js
│   │   ├── useLatency.js
│   │   ├── useNetworkHistory.js
│   │   ├── useNetworkInfo.js
│   │   ├── useNetworkMonitor.js
│   │   ├── useOnlineStatus.js
│   │   ├── usePrivacyDiagnostics.js
│   │   ├── useSpeedTest.js
│   │   └── useWebsiteChecker.js
│   ├── services/
│   │   ├── dnsService.js
│   │   ├── historyRepository.js
│   │   ├── latencyService.js
│   │   ├── networkService.js
│   │   ├── pdfReportService.js
│   │   ├── speedTestService.js
│   │   └── websiteCheckerService.js
│   ├── utils/
│   │   ├── browserInfo.js
│   │   ├── connectionInfo.js
│   │   ├── dnsUtils.js
│   │   ├── historyAnalytics.js
│   │   ├── networkMonitorUtils.js
│   │   ├── networkQualityAnalyzer.js
│   │   ├── privacyInfo.js
│   │   ├── requestSignal.js
│   │   └── urlUtils.js
│   ├── App.css
│   ├── App.jsx
│   ├── index.css
│   └── main.jsx
├── tests/
│   └── reliability.test.js
├── .oxlintrc.json
├── index.html
├── package.json
├── README.md
└── vite.config.js
```

---

## Installation and Setup

### Prerequisites

- **Node.js** `>= 20`
- **npm** `>= 10`
- **Git**

### Local Development

```bash
git clone https://github.com/SandeepCodes31/NetCheck-Network-Diagnostics.git
cd NetCheck-Network-Diagnostics
npm install
npm run dev
```

Open the local development URL printed by Vite (typically `http://localhost:5173`).

### Production Build & Verification Scripts

Verified scripts from `package.json`:

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Start Vite dev server with Hot Module Replacement |
| `npm run build` | Bundle optimized production assets into `dist/` |
| `npm run preview` | Serve the `dist/` production build locally |
| `npm run lint` | Run Oxlint static checks across the project |
| `npm test` | Run automated unit tests via `node --test` |

### Environment Variables & API Configuration

NetCheck requires **no environment variables, backend proxies, or API keys**. All public diagnostic endpoints are accessed directly from the client over HTTPS.

---

## API Integration

All remote requests share timeout and abort coordination via `createRequestSignal` (`src/utils/requestSignal.js`).

### External Network & Diagnostic APIs

| Service & File | Endpoint(s) | Purpose & Data Retrieved | API Key / Limits | Error Handling |
| :--- | :--- | :--- | :--- | :--- |
| **IP & Geolocation**<br>`networkService.js` | `ipinfo.io/json` *(primary)*<br>`ipapi.co/json/`<br>`get.geojs.io/v1/ip/geo.json`<br>`api.ipify.org?format=json` | Public IP, IPv4/IPv6, ASN, ISP, city, region, country, postal code, latitude/longitude, IP timezone | None; public free-tier rate limits (`HTTP 429`) & possible tracker-blocker interference | 8s `AbortController` timeout, HTTP status & payload validation, sequential fallback only on failure |
| **HTTP Latency**<br>`latencyService.js` | `cloudflare.com/cdn-cgi/trace` *(primary)*<br>`api.ipify.org?format=json` | Measures uncached HTTP round-trip time with `cache: 'no-store'` and `_nc` query nonce | None; edge-server proximity and cold TLS handshakes affect timings | 8s timeout, body-read completion check, fallback endpoint, stale-request guard |
| **Speed Test**<br>`speedTestService.js` | `speed.cloudflare.com/__down`<br>`speed.cloudflare.com/__up` | Multi-stage download throughput, upload throughput, warm HTTP latency, and consecutive jitter | None; depends on Cloudflare edge proximity and congestion | 15s stage timeout, clean AbortController cancellation, skips escalation if initial stage exceeds slow threshold |
| **DNS-over-HTTPS**<br>`dnsService.js` | `cloudflare-dns.com/dns-query` *(primary)*<br>`dns.google/resolve` | Resolves `A`, `AAAA`, `MX`, `NS`, `TXT`, `CNAME` records and probes DoH reachability + `AD` DNSSEC flags | None; resolves cached public recursive records only (no AXFR / split-horizon internal DNS) | 8s timeout, JSON `Status` validation (`NOERROR`/`NXDOMAIN`), sequential DoH fallback |
| **Website Checker**<br>`websiteCheckerService.js` | User-supplied normalized `http:` / `https:` URLs | Tests server reachability and response latency (`GET` with CORS probe, falling back to `no-cors`) | None; target servers without CORS headers hide HTTP status codes (`opaque` responses) | URL sanitization, 8s timeout, distinguishes `Reachable`, `Reachable (CORS Restricted)`, `Timeout`, and `Failed` |
| **Map Tiles**<br>`IpGeolocationMapSection.jsx` | `tile.openstreetmap.org/{z}/{x}/{y}.png` | Renders interactive street map tiles around detected IP coordinates via Leaflet | OpenStreetMap tile usage policy applies | Falls back cleanly to a coordinate/missing-location state when coordinates are unavailable |

### Browser-Native APIs & Compatibility

- **`navigator.onLine` & Window Events**: Supported across all modern browsers; detects local link status.
- **Network Information API (`navigator.connection`)**: Supported primarily in Chromium browsers (Chrome, Edge, Opera, Android WebView); unsupported properties gracefully render `"Not supported"` in Safari and desktop Firefox.
- **Web Crypto (`crypto.subtle`), Clipboard API, & `window.isSecureContext`**: Full feature-set unlocked over `https://` or `http://localhost`; components feature-detect before use.
- **User-Agent Client Hints (`navigator.userAgentData`)**: Used in Chromium browsers with User-Agent string fallback for Firefox and Safari.
- **`localStorage`**: Used in a `try/catch` wrapper (`historyRepository.js`, theme persistence) so restricted storage contexts or corrupted JSON never crash the app.

---

## Privacy and Technical Limitations

1. **IP Geolocation Is Approximate**: IP location databases resolve to ISP routing gateways or regional POPs rather than your physical address or GPS location; VPNs and mobile carrier gateways often map to distant cities.
2. **Browser GPS Is Not Currently Integrated**: NetCheck currently relies on IP-based coordinates; browser GPS (`navigator.geolocation`) and IP-vs-GPS distance comparisons are planned on the roadmap (requiring explicit user permission when implemented, with accuracy dependent on device hardware).
3. **`navigator.onLine` Does Not Guarantee Internet Access**: It only reflects whether the OS reports an active network adapter; captive portals or upstream outages can still report `Online`.
4. **Network Information API Support Varies**: `navigator.connection` telemetry may be unavailable (`"Not supported"`) or omit `connection.type` on desktop platforms and non-Chromium browsers.
5. **HTTP Latency Is Not ICMP Ping**: Browsers cannot emit raw ICMP echo requests; NetCheck measures HTTP/HTTPS round-trip timing, which includes TLS negotiation and browser scheduling overhead.
6. **CORS Affects Website Reachability Checks**: When a remote website omits `Access-Control-Allow-Origin`, NetCheck uses a `no-cors` fallback to detect whether a server responded (`opaque`), without claiming a failed CORS preflight means the site is offline.
7. **Speed Test Variance**: Browser throughput measurements depend on Cloudflare edge routing, ISP peering, Wi-Fi interference, and tab throttling.
8. **Client-Side Storage & Honest Audit Scope**: Speed-test history (`netcheck-history-v1`) and theme preference (`netcheck-color-scheme`) remain strictly local inside browser `localStorage` and are never uploaded to a NetCheck backend. NetCheck's Privacy panel informs users about visible request metadata and public DoH availability—it does **not** perform a full system security audit, read OS DNS settings (`/etc/resolv.conf`), inspect TLS certificate chains, or detect every DNS or VPN leak.

---

## Future Roadmap

- [ ] **Browser GPS & IP-vs-GPS Comparison**: Optional permission-gated `navigator.geolocation` check to plot device coordinates, report meter-level accuracy radius, and compute distance from IP geolocation.
- [ ] **Dual-Stack Concurrent IPv4 & IPv6 Detection**: Query `api.ipify.org` and `api6.ipify.org` in parallel to surface dual-stack connectivity status simultaneously.
- [ ] **Optional Backend Diagnostic Companion (Node.js / Express)**: Server-side HTTP status checking without browser CORS limits, TCP port reachability checks, and authoritative wildcard DNS leak testing.
- [ ] **Cloud Sync & Cross-Device History**: Replace or extend the modular `historyRepository.js` adapter with an authenticated cloud database for multi-device benchmarking.
- [ ] **Enhanced Diagnostics & Bundle Code-Splitting**: Dynamic `import()` splitting for `recharts`, `leaflet`, and `jspdf` chunks plus exportable JSON/CSV diagnostic snapshots.

---

## Contribution Guidelines

Contributions, bug reports, and documentation improvements are welcome:

1. **Fork** the repository on GitHub.
2. **Clone** your fork locally:
   ```bash
   git clone https://github.com/YOUR_USERNAME/NetCheck-Network-Diagnostics.git
   cd NetCheck-Network-Diagnostics
   npm install
   ```
3. **Create a feature branch**:
   ```bash
   git checkout -b feat/your-improvement
   ```
4. **Make your changes**, following existing modular hooks/services patterns.
5. **Test and lint your implementation** before committing:
   ```bash
   npm test
   npm run lint
   npm run build
   ```
6. **Commit and push** your branch, then open a **Pull Request**:
   ```bash
   git add .
   git commit -m "feat: describe your change cleanly"
   git push origin feat/your-improvement
   ```

---

## License and Acknowledgements

### License

No `LICENSE` file has been added to this repository yet (the license terms have not yet been selected by the maintainer).

### Acknowledgements

- **Open-Source Libraries**: [React](https://react.dev/), [Vite](https://vite.dev/), [Leaflet](https://leafletjs.com/), [Recharts](https://recharts.org/), [jsPDF](https://github.com/parallax/jsPDF), [jsPDF-AutoTable](https://github.com/simonbengtsson/jsPDF-AutoTable), [Oxlint](https://oxc.rs/)
- **Map Data & Public Diagnostic Services**: [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, [Cloudflare Speed Test](https://speed.cloudflare.com/) & [Cloudflare DoH](https://developers.cloudflare.com/1.1.1.1/encryption/dns-over-https/), [Google Public DNS](https://developers.google.com/speed/public-dns), [ipinfo.io](https://ipinfo.io/), [ipapi.co](https://ipapi.co/), [GeoJS](https://www.geojs.io/), and [ipify](https://www.ipify.org/)
