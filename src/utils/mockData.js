function formatTimestamp(date) {
  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

export function createMockDiagnostics(latencyMs = 24) {
  const latencyRating =
    latencyMs < 50
      ? { badge: 'Excellent', tone: 'ok' }
      : latencyMs < 120
        ? { badge: 'Good', tone: 'info' }
        : { badge: 'High', tone: 'warn' }

  return {
    isOnline: true,
    lastChecked: formatTimestamp(new Date()),
    network: {
      publicIp: '203.0.113.42',
      isp: 'Cloudflare Fiber Networks',
      asn: 'AS13335',
      location: 'Bengaluru, Karnataka',
      country: 'India (IN)',
      latency: `${latencyMs} ms`,
      latencyBadge: latencyRating.badge,
      latencyTone: latencyRating.tone,
      ipVersion: 'IPv4',
      connectionType: '4g (Broadband)',
      downlinkEstimate: '~10 Mbps effective downlink',
    },
    device: {
      browser: 'Chrome 131',
      os: 'Windows 11',
      timezone: 'Asia/Kolkata (UTC+05:30)',
      userAgent:
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    },
  }
}
