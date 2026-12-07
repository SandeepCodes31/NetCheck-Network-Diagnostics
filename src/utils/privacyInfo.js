const NOT_AVAILABLE = 'Unavailable'

/**
 * Normalizes navigator / window runtime privacy & transport security indicators.
 * Accepts optional overrides for deterministic Node unit testing.
 */
export function getBrowserPrivacySnapshot(env = {}) {
  const win =
    'window' in env
      ? env.window
      : typeof window !== 'undefined'
        ? window
        : undefined
  const nav =
    'navigator' in env
      ? env.navigator
      : typeof navigator !== 'undefined'
        ? navigator
        : undefined
  const cryptoObj =
    'crypto' in env
      ? env.crypto
      : typeof crypto !== 'undefined'
        ? crypto
        : undefined

  const protocol =
    typeof win?.location?.protocol === 'string' ? win.location.protocol : null
  const hostname =
    typeof win?.location?.hostname === 'string' ? win.location.hostname : null
  const origin =
    typeof win?.location?.origin === 'string' ? win.location.origin : null

  const isHttps = protocol === 'https:'
  const isLocalhost =
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '[::1]'

  const isSecureContext =
    typeof win?.isSecureContext === 'boolean' ? win.isSecureContext : null

  const webCryptoAvailable = Boolean(
    cryptoObj && typeof cryptoObj.subtle === 'object' && cryptoObj.subtle !== null,
  )

  const cookiesEnabled =
    typeof nav?.cookieEnabled === 'boolean' ? nav.cookieEnabled : null

  const rawDnt = nav?.doNotTrack ?? win?.doNotTrack ?? nav?.msDoNotTrack ?? null
  let doNotTrackLabel = 'Not set'
  let doNotTrackBadge = 'Unset'
  let doNotTrackTone = 'neutral'
  if (rawDnt === '1' || rawDnt === 'yes') {
    doNotTrackLabel = 'Enabled (DNT: 1)'
    doNotTrackBadge = 'Sent'
    doNotTrackTone = 'info'
  } else if (rawDnt === '0' || rawDnt === 'no') {
    doNotTrackLabel = 'Disabled (DNT: 0)'
    doNotTrackBadge = 'Off'
    doNotTrackTone = 'neutral'
  }

  let gpcLabel = 'Not supported / Unset'
  let gpcBadge = 'Unavailable'
  let gpcTone = 'neutral'
  if (typeof nav?.globalPrivacyControl === 'boolean') {
    if (nav.globalPrivacyControl) {
      gpcLabel = 'Enabled (Sec-GPC: 1)'
      gpcBadge = 'Active'
      gpcTone = 'ok'
    } else {
      gpcLabel = 'Disabled (false)'
      gpcBadge = 'Off'
      gpcTone = 'neutral'
    }
  }

  const webrtcAvailable = typeof win?.RTCPeerConnection === 'function'

  let transportLabel = NOT_AVAILABLE
  let transportBadge = 'Unknown'
  let transportTone = 'neutral'
  if (isHttps) {
    transportLabel = 'HTTPS (TLS Encrypted)'
    transportBadge = 'HTTPS'
    transportTone = 'ok'
  } else if (protocol === 'http:' && isLocalhost) {
    transportLabel = 'HTTP (Local Development)'
    transportBadge = 'Localhost'
    transportTone = 'info'
  } else if (protocol) {
    transportLabel = `${protocol.replace(':', '').toUpperCase()} (Unencrypted)`
    transportBadge = 'HTTP'
    transportTone = 'warn'
  }

  let secureContextLabel = NOT_AVAILABLE
  let secureContextBadge = 'Unknown'
  let secureContextTone = 'neutral'
  if (isSecureContext === true) {
    secureContextLabel = 'Secure Context Active'
    secureContextBadge = 'Secure'
    secureContextTone = 'ok'
  } else if (isSecureContext === false) {
    secureContextLabel = 'Non-Secure Context'
    secureContextBadge = 'Restricted'
    secureContextTone = 'warn'
  }

  const indicators = [
    {
      id: 'https-transport',
      label: 'Transport Security (HTTPS)',
      value: transportLabel,
      badge: transportBadge,
      tone: transportTone,
      sourceType: 'Live Browser API',
      explanation: isHttps
        ? 'The page is served over HTTPS, so traffic between your browser and this site is encrypted in transit.'
        : protocol === 'http:' && isLocalhost
          ? 'Served over local HTTP (localhost). Browsers treat localhost as a potentially trustworthy origin during local testing; deployed sites should use HTTPS.'
          : 'Unencrypted HTTP exposes page content and cookies to interception on local Wi-Fi or upstream networks.',
    },
    {
      id: 'secure-context',
      label: 'Secure Context (window.isSecureContext)',
      value: secureContextLabel,
      badge: secureContextBadge,
      tone: secureContextTone,
      sourceType: 'Live Browser API',
      explanation:
        isSecureContext === true
          ? 'The browser verifies this origin meets secure-context rules, enabling Web Crypto, Clipboard, and strict browser APIs.'
          : isSecureContext === false
            ? 'This origin is not a secure context, so browsers restrict sensitive APIs such as Web Crypto and clipboard writes.'
            : 'Secure context state is unavailable in this environment.',
    },
    {
      id: 'web-crypto',
      label: 'Web Crypto API (crypto.subtle)',
      value: webCryptoAvailable ? 'Available' : 'Unavailable',
      badge: webCryptoAvailable ? 'Supported' : 'Restricted',
      tone: webCryptoAvailable ? 'ok' : 'warn',
      sourceType: 'Live Browser API',
      explanation:
        'Indicates whether the browser exposes SubtleCrypto cryptographic primitives (only unlocked inside secure contexts).',
    },
    {
      id: 'cookies',
      label: 'Browser Cookies (cookieEnabled)',
      value:
        cookiesEnabled === null
          ? NOT_AVAILABLE
          : cookiesEnabled
            ? 'Enabled'
            : 'Blocked',
      badge:
        cookiesEnabled === null
          ? 'Unknown'
          : cookiesEnabled
            ? 'Enabled'
            : 'Blocked',
      tone: cookiesEnabled === false ? 'ok' : 'info',
      sourceType: 'Live Browser API',
      explanation:
        'Reports whether sites can store browser cookies. Tracking protection rules may still partition or block third-party cookies.',
    },
    {
      id: 'gpc-signal',
      label: 'Global Privacy Control (GPC)',
      value: gpcLabel,
      badge: gpcBadge,
      tone: gpcTone,
      sourceType: 'Live Browser API',
      explanation:
        'A modern browser signal requesting websites not to sell or share your personal data. Only honored where supported or legally required.',
    },
    {
      id: 'dnt-signal',
      label: 'Do Not Track Header (DNT)',
      value: doNotTrackLabel,
      badge: doNotTrackBadge,
      tone: doNotTrackTone,
      sourceType: 'Live Browser API',
      explanation:
        'Legacy advisory preference asking sites not to track browsing. Because compliance is voluntary, most websites ignore DNT.',
    },
    {
      id: 'webrtc-api',
      label: 'WebRTC Interface Availability',
      value: webrtcAvailable ? 'RTCPeerConnection Exposed' : 'Disabled / Absent',
      badge: webrtcAvailable ? 'API Present' : 'Disabled',
      tone: 'neutral',
      sourceType: 'Live Browser API',
      explanation:
        'Shows whether WebRTC APIs exist in this browser. NetCheck does not trigger STUN/ICE probes; modern browsers commonly mask local LAN IPs using mDNS (.local) aliases.',
    },
  ]

  return {
    protocol,
    hostname,
    origin,
    isHttps,
    isLocalhost,
    isSecureContext,
    webCryptoAvailable,
    cookiesEnabled,
    doNotTrack: doNotTrackLabel,
    globalPrivacyControl: gpcLabel,
    webrtcAvailable,
    transportLabel,
    transportBadge,
    transportTone,
    secureContextLabel,
    secureContextBadge,
    secureContextTone,
    indicators,
  }
}

export const WEB_REQUEST_EXPOSURES = [
  {
    id: 'public-ip-routing',
    title: 'Public IP Address & Network Routing',
    exposure: 'Always exposed to servers',
    description:
      'Every website and API you connect to receives your public IPv4 or IPv6 address so responses can route back to you. That IP maps to your ISP or ASN and your approximate city/region unless hidden by a VPN or proxy.',
  },
  {
    id: 'http-headers',
    title: 'HTTP Headers, Browser & OS Hints',
    exposure: 'Sent on every request',
    description:
      'Normal page loads transmit User-Agent (or Client Hints), preferred languages (Accept-Language), and the Referer origin (subject to referrer policy).',
  },
  {
    id: 'runtime-hints',
    title: 'Client Environment & Timezone Surface',
    exposure: 'Readable via JavaScript',
    description:
      'Scripts on any visited page can read your system timezone, screen/viewport dimensions, hardware concurrency hints, and whether cookies or storage are allowed.',
  },
  {
    id: 'dns-sni-visibility',
    title: 'Domain Lookup & TLS Metadata (Even on HTTPS)',
    exposure: 'Visible on the network path',
    description:
      'HTTPS encrypts URLs, headers, and page contents against ISP or Wi-Fi snooping, yet your ISP or local network can still observe destination IPs, TLS SNI hostnames (without ECH), and unencrypted DNS queries.',
  },
]

export const TESTED_PRIVACY_CAPABILITIES = [
  {
    id: 'tested-ip-org',
    label: 'Public IP & Network Organization',
    badge: 'Tested via HTTPS',
    detail:
      'Directly queried from public HTTPS IP intelligence APIs (ipinfo.io / fallback providers) showing your externally visible IP, ISP, ASN, and approximate location.',
  },
  {
    id: 'tested-doh-dns',
    label: 'Public DoH DNS Resolver Reachability & DNSSEC',
    badge: 'Tested via DoH',
    detail:
      'Actively probes Cloudflare DoH (cloudflare-dns.com) and Google Public DNS (dns.google) over HTTPS for availability, response latency, and AD (DNSSEC validation) flags.',
  },
  {
    id: 'tested-browser-security',
    label: 'Browser Transport & Privacy Signals',
    badge: 'Live Browser API',
    detail:
      'Reads window.isSecureContext, location.protocol, Web Crypto availability, cookies, GPC, DNT, and WebRTC API presence directly from the active browser context.',
  },
]

export const BROWSER_ACCESS_BOUNDARIES = [
  {
    id: 'untested-os-dns',
    label: 'OS / ISP Default DNS Resolver IP',
    badge: 'Cannot Access',
    detail:
      'Browsers cannot read /etc/resolv.conf, Windows DNS adapter settings, or router DHCP DNS servers, so NetCheck cannot report which DNS IP your operating system uses by default.',
  },
  {
    id: 'untested-dns-leak',
    label: 'Complete DNS & Split-Tunnel Leak Detection',
    badge: 'Cannot Audit',
    detail:
      'Detecting all DNS leaks requires a dedicated external authoritative DNS logging server resolving unique per-session subdomains through the OS resolver stack.',
  },
  {
    id: 'untested-vpn-tunnel',
    label: 'VPN / Proxy Verification & Upstream Routing',
    badge: 'Cannot Verify',
    detail:
      'Client-side JavaScript cannot inspect WireGuard/OpenVPN interfaces, OS routing tables, or definitively prove whether a connection uses a VPN.',
  },
  {
    id: 'untested-lan-hardware',
    label: 'MAC Addresses, LAN Subnet & Router State',
    badge: 'Browser Blocked',
    detail:
      'Web security sandboxes block access to hardware MAC addresses, local ARP tables, Wi-Fi SSIDs, and internal LAN device discovery.',
  },
  {
    id: 'untested-tls-chain',
    label: 'Raw TLS Certificate Chains & MITM Proxies',
    badge: 'Browser Blocked',
    detail:
      'Standard fetch() APIs do not expose server X.509 certificates, cipher suites, or enterprise TLS inspection proxies to web page scripts.',
  },
]
