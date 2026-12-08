import assert from 'node:assert/strict'
import test from 'node:test'
import { createLocalHistoryAdapter } from '../src/services/historyRepository.js'
import {
  lookupAllDnsRecords,
  lookupDnsRecord,
  probeDohResolvers,
} from '../src/services/dnsService.js'
import { measureHttpLatency, classifyLatency } from '../src/services/latencyService.js'
import { getNetworkInfo } from '../src/services/networkService.js'
import {
  buildDiagnosticReportData,
  createDiagnosticPdfDocument,
} from '../src/services/pdfReportService.js'
import {
  calculateJitter,
  calculateMbps,
  calculateMedian,
  runSpeedTest,
} from '../src/services/speedTestService.js'
import { checkWebsiteConnectivity } from '../src/services/websiteCheckerService.js'
import {
  formatTtl,
  normalizeAndValidateDomain,
  parseDnsAnswer,
} from '../src/utils/dnsUtils.js'
import { normalizeAndValidateWebsiteUrl } from '../src/utils/urlUtils.js'
import {
  computeHistoryStats,
  filterHistoryByRange,
  parseStoredHistory,
} from '../src/utils/historyAnalytics.js'
import {
  analyzeNetworkQuality,
  classifyQualityScore,
} from '../src/utils/networkQualityAnalyzer.js'
import {
  computeSessionDurations,
  formatDuration,
  readMonitorConnectionSnapshot,
} from '../src/utils/networkMonitorUtils.js'
import {
  getBrowserInfo,
  getBrowserTimezone,
  getOperatingSystem,
  getUserAgent,
} from '../src/utils/browserInfo.js'
import { getConnectionDetails } from '../src/utils/connectionInfo.js'
import {
  BROWSER_ACCESS_BOUNDARIES,
  TESTED_PRIVACY_CAPABILITIES,
  WEB_REQUEST_EXPOSURES,
  getBrowserPrivacySnapshot,
} from '../src/utils/privacyInfo.js'

test('networkService: returns normalized data on primary 200 without extra calls', async () => {
  const originalFetch = globalThis.fetch
  let callCount = 0

  globalThis.fetch = async (url) => {
    callCount += 1
    assert.match(url, /ipinfo\.io/)
    return new Response(
      JSON.stringify({
        ip: '203.0.113.10',
        city: 'Pune',
        region: 'Maharashtra',
        country: 'IN',
        postal: '411001',
        loc: '18.5204,73.8567',
        org: 'AS13335 Cloudflare Inc',
        timezone: 'Asia/Kolkata',
      }),
      { status: 200 },
    )
  }

  try {
    const info = await getNetworkInfo()
    assert.equal(callCount, 1)
    assert.equal(info.ip, '203.0.113.10')
    assert.equal(info.ipVersion, 'IPv4')
    assert.equal(info.postal, '411001')
    assert.equal(info.latitude, 18.5204)
    assert.equal(info.longitude, 73.8567)
    assert.equal(info.asn, 'AS13335')
    assert.equal(info.isp, 'Cloudflare Inc')
    assert.equal(info.country, 'India')
    assert.equal(info.source, 'ipinfo.io')
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('networkService: falls back cleanly on HTTP 429 and ipapi error flag', async () => {
  const originalFetch = globalThis.fetch
  const visited = []

  globalThis.fetch = async (url) => {
    visited.push(url)
    if (url.includes('ipinfo.io')) {
      return new Response('rate limited', { status: 429 })
    }
    if (url.includes('ipapi.co')) {
      return new Response(JSON.stringify({ error: true, reason: 'Quota exceeded' }), {
        status: 200,
      })
    }
    if (url.includes('geojs.io')) {
      return new Response('unavailable', { status: 503 })
    }
    return new Response(JSON.stringify({ ip: '2001:db8::1' }), { status: 200 })
  }

  try {
    const info = await getNetworkInfo()
    assert.equal(visited.length, 4)
    assert.equal(info.ip, '2001:db8::1')
    assert.equal(info.ipVersion, 'IPv6')
    assert.equal(info.city, null)
    assert.equal(info.postal, null)
    assert.equal(info.latitude, null)
    assert.equal(info.longitude, null)
    assert.equal(info.isp, null)
    assert.equal(info.source, 'api.ipify.org')
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('networkService: surfaces timeout errors via AbortController instead of swallowing them', async () => {
  const originalFetch = globalThis.fetch

  globalThis.fetch = (_url, { signal }) =>
    new Promise((_resolve, reject) => {
      signal.addEventListener(
        'abort',
        () => reject(new DOMException('The operation was aborted.', 'AbortError')),
        { once: true },
      )
    })

  try {
    await assert.rejects(
      () => getNetworkInfo({ timeoutMs: 25 }),
      (err) => {
        assert.match(err.message, /timed out/i)
        return true
      },
    )
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('networkService: surfaces network/CORS TypeError clearly', async () => {
  const originalFetch = globalThis.fetch
  globalThis.fetch = async () => {
    throw new TypeError('Failed to fetch')
  }

  try {
    await assert.rejects(
      () => getNetworkInfo(),
      (err) => {
        assert.match(err.message, /Network or CORS block/i)
        return true
      },
    )
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('networkService: caller abort stops immediately without fallback calls', async () => {
  const originalFetch = globalThis.fetch
  const controller = new AbortController()
  let callCount = 0

  globalThis.fetch = (_url, { signal }) => {
    callCount += 1
    controller.abort()
    return new Promise((_resolve, reject) => {
      if (signal.aborted) {
        reject(new DOMException('Aborted', 'AbortError'))
      }
    })
  }

  try {
    await assert.rejects(
      () => getNetworkInfo({ signal: controller.signal }),
      (err) => err.name === 'AbortError',
    )
    assert.equal(callCount, 1)
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('latencyService: disables cache, uses unique query, and falls back on 503', async () => {
  const originalFetch = globalThis.fetch
  const seen = []

  globalThis.fetch = async (url, options) => {
    seen.push({ url, cache: options.cache })
    if (url.includes('cloudflare.com')) {
      return new Response('unavailable', { status: 503 })
    }
    return new Response(JSON.stringify({ ip: '203.0.113.10' }), { status: 200 })
  }

  try {
    const res = await measureHttpLatency()
    assert.equal(seen.length, 2)
    assert.equal(seen[0].cache, 'no-store')
    assert.match(seen[0].url, /_nc=/)
    assert.equal(seen[1].cache, 'no-store')
    assert.equal(res.endpoint, 'api.ipify.org')
    assert.ok(res.latencyMs >= 1)
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('latencyService: timeout throws descriptive error and classifyLatency maps ranges', async () => {
  const originalFetch = globalThis.fetch

  globalThis.fetch = (_url, { signal }) =>
    new Promise((_resolve, reject) => {
      signal.addEventListener(
        'abort',
        () => reject(new DOMException('Aborted', 'AbortError')),
        { once: true },
      )
    })

  try {
    await assert.rejects(
      () => measureHttpLatency({ timeoutMs: 25 }),
      (err) => /timed out/i.test(err.message),
    )
  } finally {
    globalThis.fetch = originalFetch
  }

  assert.equal(classifyLatency(30).category, 'Low')
  assert.equal(classifyLatency(140).category, 'Moderate')
  assert.equal(classifyLatency(320).category, 'High')
})

test('browserInfo & connectionInfo: handle unsupported APIs cleanly', () => {
  const originalNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  const originalIntl = Object.getOwnPropertyDescriptor(globalThis, 'Intl')

  try {
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: undefined,
    })
    Object.defineProperty(globalThis, 'Intl', {
      configurable: true,
      value: undefined,
    })

    assert.equal(getBrowserInfo().label, 'Not supported')
    assert.equal(getOperatingSystem(), 'Not supported')
    assert.equal(getUserAgent(), 'Not supported')
    assert.equal(getBrowserTimezone().formatted, 'Not supported')

    assert.deepEqual(getConnectionDetails(), {
      supported: false,
      effectiveType: 'Not supported',
      downlink: 'Not supported',
      rtt: 'Not supported',
      saveData: 'Not supported',
    })
  } finally {
    if (originalNavigator) {
      Object.defineProperty(globalThis, 'navigator', originalNavigator)
    }
    if (originalIntl) {
      Object.defineProperty(globalThis, 'Intl', originalIntl)
    }
  }
})

test('browserInfo: detects Chrome, Edge, Firefox, Safari, Android, iOS, and Client Hints', () => {
  const originalNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator')

  const cases = [
    {
      nav: {
        userAgent:
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0',
      },
      expectedBrowser: 'Edge 131.0',
      expectedOs: 'Windows',
    },
    {
      nav: {
        userAgent:
          'Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0',
      },
      expectedBrowser: 'Firefox 133.0',
      expectedOs: 'Linux',
    },
    {
      nav: {
        userAgent:
          'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 Version/18.1 Mobile/15E148 Safari/604.1',
      },
      expectedBrowser: 'Safari 18.1',
      expectedOs: 'iOS',
    },
    {
      nav: {
        userAgent:
          'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/131.0.0.0 Mobile Safari/537.36',
        userAgentData: {
          platform: 'Android',
          brands: [
            { brand: 'Not A;Brand', version: '99' },
            { brand: 'Google Chrome', version: '131' },
          ],
        },
      },
      expectedBrowser: 'Chrome 131',
      expectedOs: 'Android',
    },
  ]

  try {
    for (const c of cases) {
      Object.defineProperty(globalThis, 'navigator', {
        configurable: true,
        value: c.nav,
      })
      assert.equal(getBrowserInfo().label, c.expectedBrowser)
      assert.equal(getOperatingSystem(), c.expectedOs)
    }
  } finally {
    if (originalNavigator) {
      Object.defineProperty(globalThis, 'navigator', originalNavigator)
    }
  }
})

test('connectionInfo: handles partial navigator.connection properties safely', () => {
  const originalNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator')

  try {
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: {
        connection: {
          effectiveType: '3g',
          saveData: true,
        },
      },
    })

    assert.deepEqual(getConnectionDetails(), {
      supported: true,
      effectiveType: '3G',
      downlink: 'Not supported',
      rtt: 'Not supported',
      saveData: 'Enabled',
    })
  } finally {
    if (originalNavigator) {
      Object.defineProperty(globalThis, 'navigator', originalNavigator)
    }
  }
})

test('speedTestService: calculates Mbps, median, and jitter accurately', () => {
  assert.equal(calculateMbps(1_250_000, 1000), 10)
  assert.equal(calculateMbps(0, 1000), 0)
  assert.equal(calculateMedian([42, 18, 25, 30, 19]), 25)
  assert.equal(calculateJitter([20, 24, 22, 26]), 3.3)
  assert.equal(calculateJitter([20]), 0)
})

test('speedTestService: executes latency, download, and upload phases with no-store', async () => {
  const originalFetch = globalThis.fetch
  const progressPhases = new Set()

  globalThis.fetch = async (url, options) => {
    assert.equal(options.cache, 'no-store')
    if (url.includes('__down?bytes=0')) {
      return new Response('', { status: 200 })
    }
    if (url.includes('__down?bytes=')) {
      const match = url.match(/bytes=(\d+)/)
      const size = Number(match[1])
      return new Response(new Uint8Array(size), { status: 200 })
    }
    if (url.includes('__up')) {
      assert.equal(options.method, 'POST')
      assert.ok(options.body instanceof Uint8Array)
      return new Response('ok', { status: 200 })
    }
    throw new Error(`Unexpected URL: ${url}`)
  }

  try {
    const result = await runSpeedTest({
      onProgress: (update) => progressPhases.add(update.phase),
    })
    assert.ok(progressPhases.has('latency'))
    assert.ok(progressPhases.has('download'))
    assert.ok(progressPhases.has('upload'))
    assert.equal(result.endpoint, 'speed.cloudflare.com')
    assert.equal(result.latencySamples.length, 6)
    assert.ok(result.downloadMbps > 0)
    assert.ok(result.uploadMbps > 0)
    assert.ok(result.latencyMs >= 1)
    assert.ok(result.jitterMs >= 0)
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('speedTestService: handles endpoint HTTP failures and cancellation', async () => {
  const originalFetch = globalThis.fetch
  globalThis.fetch = async () => new Response('fail', { status: 502 })

  try {
    await assert.rejects(
      () => runSpeedTest(),
      (err) => /HTTP 502/.test(err.message),
    )
  } finally {
    globalThis.fetch = originalFetch
  }

  const controller = new AbortController()
  controller.abort()
  await assert.rejects(
    () => runSpeedTest({ signal: controller.signal }),
    (err) => err.name === 'AbortError',
  )
})

test('networkQualityAnalyzer: computes Excellent score for strong full telemetry', () => {
  const result = analyzeNetworkQuality({
    isOnline: true,
    latencyMs: 32,
    latencySource: 'speedtest',
    jitterMs: 4.5,
    latencySamples: [35, 31, 33, 29, 34, 32],
    downloadMbps: 120,
    uploadMbps: 45,
  })

  assert.equal(result.isPartial, false)
  assert.equal(result.measuredCount, 5)
  assert.equal(result.availableMaxPoints, 100)
  assert.ok(result.score >= 85)
  assert.equal(result.classification.label, 'Excellent')
  assert.equal(result.missingMetrics.length, 0)
  assert.equal(result.findings[0].id, 'healthy')
})

test('networkQualityAnalyzer: detects high latency, jitter, and slow speeds accurately', () => {
  const result = analyzeNetworkQuality({
    isOnline: true,
    latencyMs: 340,
    latencySource: 'speedtest',
    jitterMs: 85,
    latencySamples: [300, 390, 290, 410, 340],
    downloadMbps: 4.5,
    uploadMbps: 0.8,
  })

  const findingIds = result.findings.map((f) => f.id)
  assert.ok(findingIds.includes('high-latency'))
  assert.ok(findingIds.includes('unstable-jitter'))
  assert.ok(findingIds.includes('slow-download'))
  assert.ok(findingIds.includes('slow-upload'))
  assert.ok(result.score < 40)
  assert.equal(result.classification.label, 'Poor')
  assert.ok(result.recommendations.length >= 4)
})

test('networkQualityAnalyzer: identifies missing metrics cleanly and normalizes partial score', () => {
  const result = analyzeNetworkQuality({
    isOnline: true,
    latencyMs: 40,
    latencySource: 'probe',
  })

  assert.equal(result.isPartial, true)
  assert.equal(result.measuredCount, 2)
  assert.equal(result.availableMaxPoints, 35)
  assert.deepEqual(result.missingMetrics, [
    'Download Speed',
    'Upload Speed',
    'Jitter',
  ])
  assert.equal(result.score, 100)
  assert.ok(result.findings.some((f) => f.id === 'missing-metrics'))
})

test('networkQualityAnalyzer: handles offline state with score 0 and Poor rating', () => {
  const result = analyzeNetworkQuality({ isOnline: false })
  assert.equal(result.score, 0)
  assert.equal(result.classification.label, 'Poor')
  assert.equal(result.findings[0].id, 'offline')
  assert.equal(classifyQualityScore(72).label, 'Good')
  assert.equal(classifyQualityScore(48).label, 'Fair')
})

test('historyAnalytics: parses corrupted JSON safely and filters/aggregates accurately', () => {
  assert.deepEqual(parseStoredHistory('{not-json'), {
    records: [],
    hadCorruption: true,
  })
  assert.deepEqual(parseStoredHistory('{"wrong":true}'), {
    records: [],
    hadCorruption: true,
  })

  const now = new Date('2026-12-07T15:00:00Z').getTime()
  const day = 24 * 60 * 60 * 1000
  const mixed = JSON.stringify([
    {
      id: 'r1',
      timestamp: now - 30 * 60 * 1000,
      latencyMs: 40,
      jitterMs: 5,
      downloadMbps: 80,
      uploadMbps: 20,
      qualityScore: 88,
      qualityLabel: 'Excellent',
    },
    { id: 'bad', timestamp: 'invalid', latencyMs: -5 },
    {
      id: 'r2',
      timestamp: now - 4 * day,
      latencyMs: 60,
      jitterMs: 10,
      downloadMbps: 40,
      uploadMbps: 10,
      qualityScore: 70,
      qualityLabel: 'Good',
    },
    {
      id: 'r3',
      timestamp: now - 20 * day,
      latencyMs: 100,
      jitterMs: 20,
      downloadMbps: 20,
      uploadMbps: 5,
      qualityScore: 55,
      qualityLabel: 'Fair',
    },
  ])

  const parsed = parseStoredHistory(mixed)
  assert.equal(parsed.hadCorruption, true)
  assert.equal(parsed.records.length, 3)

  assert.equal(filterHistoryByRange(parsed.records, 'today', now).length, 1)
  assert.equal(filterHistoryByRange(parsed.records, '7d', now).length, 2)
  assert.equal(filterHistoryByRange(parsed.records, '30d', now).length, 3)

  const stats7d = computeHistoryStats(filterHistoryByRange(parsed.records, '7d', now))
  assert.equal(stats7d.count, 2)
  assert.equal(stats7d.avgLatencyMs, 50)
  assert.equal(stats7d.avgDownloadMbps, 60)
  assert.equal(stats7d.bestDownloadMbps, 80)

  const emptyStats = computeHistoryStats([])
  assert.equal(emptyStats.avgLatencyMs, null)
  assert.equal(emptyStats.bestDownloadMbps, null)
})

test('historyRepository: supports add, remove, clear, and corruption recovery', () => {
  const store = new Map([['k', 'corrupted-payload']])
  const mockStorage = {
    getItem: (k) => store.get(k) ?? null,
    setItem: (k, v) => store.set(k, v),
    removeItem: (k) => store.delete(k),
  }

  const repo = createLocalHistoryAdapter({
    storageKey: 'k',
    getStorage: () => mockStorage,
  })

  const initial = repo.load()
  assert.equal(initial.hadCorruption, true)
  assert.deepEqual(initial.records, [])

  const afterAdd1 = repo.add({
    id: 's1',
    latencyMs: 50,
    jitterMs: 4,
    downloadMbps: 55,
    uploadMbps: 15,
    qualityScore: 82,
    qualityLabel: 'Excellent',
  })
  assert.equal(afterAdd1.length, 1)

  const afterRemove = repo.remove('s1')
  assert.equal(afterRemove.length, 0)

  repo.add({
    id: 's2',
    latencyMs: 30,
    jitterMs: 2,
    downloadMbps: 90,
    uploadMbps: 30,
    qualityScore: 92,
    qualityLabel: 'Excellent',
  })
  assert.deepEqual(repo.clear(), [])
  assert.equal(repo.load().records.length, 0)
})

test('dnsUtils: validates domains and parses MX/TXT/A answers cleanly', () => {
  assert.deepEqual(normalizeAndValidateDomain('https://Example.COM/docs?x=1'), {
    valid: true,
    domain: 'example.com',
    error: null,
  })
  assert.equal(normalizeAndValidateDomain('').valid, false)
  assert.equal(normalizeAndValidateDomain('localhost').valid, false)
  assert.equal(normalizeAndValidateDomain('8.8.8.8').valid, false)
  assert.equal(normalizeAndValidateDomain('-bad.com').valid, false)

  const mx = parseDnsAnswer(
    { name: 'google.com.', type: 15, TTL: 300, data: '10 smtp.google.com.' },
    'MX',
  )
  assert.equal(mx.type, 'MX')
  assert.equal(mx.priority, 10)
  assert.equal(mx.value, 'smtp.google.com')
  assert.equal(mx.ttl, 300)

  const txt = parseDnsAnswer(
    { name: 'example.com.', type: 16, TTL: 3600, data: '"v=spf1 -all"' },
    'TXT',
  )
  assert.equal(txt.value, 'v=spf1 -all')
  assert.equal(formatTtl(300), '300s (5m)')
  assert.equal(formatTtl(3600), '3600s (1h)')
})

test('dnsService: queries DoH, falls back to Google DNS, and handles NXDOMAIN', async () => {
  const originalFetch = globalThis.fetch

  globalThis.fetch = async (url) => {
    if (url.includes('cloudflare-dns.com')) {
      return new Response('bad gateway', { status: 502 })
    }
    if (
      url.includes('dns.google') &&
      url.includes('name=google.com') &&
      url.includes('type=MX')
    ) {
      return new Response(
        JSON.stringify({
          Status: 0,
          Answer: [
            { name: 'google.com.', type: 15, TTL: 240, data: '10 smtp.google.com.' },
          ],
        }),
        { status: 200 },
      )
    }
    return new Response(JSON.stringify({ Status: 3 }), { status: 200 })
  }

  try {
    const mxRes = await lookupDnsRecord('google.com', 'MX')
    assert.equal(mxRes.statusText, 'NOERROR')
    assert.equal(mxRes.records.length, 1)
    assert.equal(mxRes.records[0].priority, 10)
    assert.equal(typeof mxRes.responseTimeMs, 'number')
    assert.match(mxRes.provider, /Google Public DNS/)

    await assert.rejects(
      () => lookupDnsRecord('google.com', 'MX', { providerId: 'cloudflare' }),
      /HTTP 502/,
    )

    const nxRes = await lookupAllDnsRecords('missing-example-domain.test')
    assert.equal(nxRes.statusText, 'NXDOMAIN')
    assert.equal(nxRes.records.length, 0)
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('urlUtils: normalizes and validates website URLs safely', () => {
  const autoHttps = normalizeAndValidateWebsiteUrl('api.github.com')
  assert.equal(autoHttps.valid, true)
  assert.equal(autoHttps.url, 'https://api.github.com/')

  const explicitHttp = normalizeAndValidateWebsiteUrl('http://localhost:3000/health')
  assert.equal(explicitHttp.valid, true)
  assert.equal(explicitHttp.url, 'http://localhost:3000/health')

  assert.equal(normalizeAndValidateWebsiteUrl('').valid, false)
  assert.equal(normalizeAndValidateWebsiteUrl('javascript:alert(1)').valid, false)
  assert.equal(normalizeAndValidateWebsiteUrl('ftp://files.example.com').valid, false)
  assert.equal(normalizeAndValidateWebsiteUrl('https://user:pass@example.com').valid, false)
  assert.equal(normalizeAndValidateWebsiteUrl('invalid host').valid, false)
})

test('websiteCheckerService: distinguishes CORS success, CORS restriction, failure, and timeout', async () => {
  const originalFetch = globalThis.fetch

  try {
    // 1. Direct CORS 200
    globalThis.fetch = async () =>
      new Response('ok', { status: 200, statusText: 'OK' })
    const okRes = await checkWebsiteConnectivity('https://api.github.com/')
    assert.equal(okRes.state, 'reachable')
    assert.equal(okRes.httpStatus, 200)
    assert.equal(okRes.corsRestricted, false)

    // 2. Direct CORS 404
    globalThis.fetch = async () =>
      new Response('missing', { status: 404, statusText: 'Not Found' })
    const errRes = await checkWebsiteConnectivity('https://api.github.com/missing')
    assert.equal(errRes.state, 'http-error')
    assert.equal(errRes.httpStatus, 404)

    // 3. CORS blocked -> no-cors succeeds (opaque)
    globalThis.fetch = async (_url, opts) => {
      if (opts.mode === 'cors') throw new TypeError('CORS blocked')
      return { type: 'opaque', status: 0 }
    }
    const corsRes = await checkWebsiteConnectivity('https://example.com/')
    assert.equal(corsRes.state, 'cors-restricted')
    assert.equal(corsRes.corsRestricted, true)
    assert.equal(corsRes.statusLabel, 'Hidden by CORS')

    // 4. Both CORS and no-cors fail
    globalThis.fetch = async () => {
      throw new TypeError('Failed to fetch')
    }
    const failRes = await checkWebsiteConnectivity('https://nonexistent.invalid/')
    assert.equal(failRes.state, 'failed')
    assert.match(failRes.note, /does not prove/i)

    // 5. Timeout
    globalThis.fetch = (_url, { signal }) =>
      new Promise((_resolve, reject) => {
        signal.addEventListener(
          'abort',
          () => reject(new DOMException('Aborted', 'AbortError')),
          { once: true },
        )
      })
    const timeoutRes = await checkWebsiteConnectivity('https://slow.example/', {
      timeoutMs: 25,
    })
    assert.equal(timeoutRes.state, 'timeout')
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('networkMonitorUtils: formats durations, computes online/offline spans, and reads connection safely', () => {
  assert.equal(formatDuration(0), '00:00')
  assert.equal(formatDuration(65_000), '01:05')
  assert.equal(formatDuration(3_723_000), '1h 02m 03s')

  const durOnline = computeSessionDurations({
    isMonitoring: true,
    isOnline: true,
    onlineAccumulatedMs: 10_000,
    offlineAccumulatedMs: 3_000,
    activeSegmentStartMs: 1_000,
    nowMs: 6_000,
  })
  assert.equal(durOnline.onlineMs, 15_000)
  assert.equal(durOnline.offlineMs, 3_000)

  const durPaused = computeSessionDurations({
    isMonitoring: false,
    isOnline: false,
    onlineAccumulatedMs: 15_000,
    offlineAccumulatedMs: 3_000,
    activeSegmentStartMs: 6_000,
    nowMs: 20_000,
  })
  assert.equal(durPaused.onlineMs, 15_000)
  assert.equal(durPaused.offlineMs, 3_000)

  const originalNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  try {
    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: {
        onLine: true,
        connection: { type: 'wifi', effectiveType: '4g' },
      },
    })
    assert.deepEqual(readMonitorConnectionSnapshot(), {
      isOnline: true,
      supported: true,
      connectionType: 'wifi',
      effectiveType: '4G',
    })

    Object.defineProperty(globalThis, 'navigator', {
      configurable: true,
      value: { onLine: false },
    })
    assert.deepEqual(readMonitorConnectionSnapshot(), {
      isOnline: false,
      supported: false,
      connectionType: 'Not supported',
      effectiveType: 'Not supported',
    })
  } finally {
    if (originalNavigator) {
      Object.defineProperty(globalThis, 'navigator', originalNavigator)
    }
  }
})

test('pdfReportService: generates valid PDF with live telemetry and handles missing data', () => {
  const analysis = analyzeNetworkQuality({
    isOnline: true,
    latencyMs: 42,
    latencySource: 'speedtest',
    jitterMs: 5.5,
    latencySamples: [45, 42, 40, 44, 41],
    downloadMbps: 85.4,
    uploadMbps: 24.1,
  })

  const fullReport = buildDiagnosticReportData({
    networkInfo: {
      ip: '198.51.100.25',
      ipVersion: 'IPv4',
      isp: 'Example Fiber',
      asn: 'AS64500',
      city: 'Pune',
      region: 'Maharashtra',
      country: 'India',
      countryCode: 'IN',
      postal: '411001',
      latitude: 18.5204,
      longitude: 73.8567,
      timezone: 'Asia/Kolkata',
      source: 'ipinfo.io',
    },
    isOnline: true,
    latency: {
      result: {
        latencyMs: 48,
        category: 'Low',
        endpoint: 'cloudflare.com',
        measuredAt: '01:00:00 AM',
      },
    },
    speedTest: {
      results: {
        latencyMs: 42,
        jitterMs: 5.5,
        latencySamples: [45, 42, 40, 44, 41],
        downloadMbps: 85.4,
        uploadMbps: 24.1,
        endpoint: 'speed.cloudflare.com',
        testedAt: '01:01:00 AM',
      },
    },
    qualityAnalysis: analysis,
    connection: {
      supported: true,
      effectiveType: '4G',
      downlink: '10 Mbps',
      rtt: '50 ms',
      saveData: 'Disabled',
    },
    deviceInfo: {
      browser: 'Chrome 131',
      os: 'Windows',
      timezone: 'Asia/Calcutta (UTC+5:30)',
      userAgent: 'Mozilla/5.0 TestAgent',
    },
    generatedAt: new Date('2026-12-08T01:15:00'),
  })

  assert.match(fullReport.filename, /^netcheck-diagnostic-report-2026-12-08/)
  assert.ok(fullReport.summaryRows.some(([, v]) => v === '198.51.100.25'))
  assert.ok(fullReport.performanceRows.some(([, v]) => v === '85.40 Mbps'))

  const fullDoc = createDiagnosticPdfDocument(fullReport)
  const fullPdfBytes = new Uint8Array(fullDoc.output('arraybuffer'))
  assert.ok(fullPdfBytes.byteLength > 2000)
  assert.equal(String.fromCharCode(...fullPdfBytes.slice(0, 5)), '%PDF-')

  // Missing / offline data must render cleanly without null/undefined
  const missingReport = buildDiagnosticReportData({
    networkInfo: null,
    isOnline: false,
    networkError: 'Offline',
    qualityAnalysis: analyzeNetworkQuality({ isOnline: false }),
    connection: { supported: false },
    deviceInfo: {},
  })

  const serialized = JSON.stringify(missingReport)
  assert.equal(serialized.includes('undefined'), false)
  assert.equal(serialized.includes('NaN'), false)
  const missingDoc = createDiagnosticPdfDocument(missingReport)
  assert.ok(missingDoc.output('arraybuffer').byteLength > 1500)
})

test('privacyInfo: classifies HTTPS, secure context, GPC, DNT, and browser boundaries accurately', () => {
  const httpsSnapshot = getBrowserPrivacySnapshot({
    window: {
      location: {
        protocol: 'https:',
        hostname: 'netcheck.example',
        origin: 'https://netcheck.example',
      },
      isSecureContext: true,
      RTCPeerConnection: function MockRtc() {},
    },
    navigator: {
      cookieEnabled: true,
      doNotTrack: '1',
      globalPrivacyControl: true,
    },
    crypto: { subtle: {} },
  })

  assert.equal(httpsSnapshot.isHttps, true)
  assert.equal(httpsSnapshot.transportBadge, 'HTTPS')
  assert.equal(httpsSnapshot.secureContextBadge, 'Secure')
  assert.equal(httpsSnapshot.webCryptoAvailable, true)
  assert.equal(httpsSnapshot.doNotTrack, 'Enabled (DNT: 1)')
  assert.equal(httpsSnapshot.globalPrivacyControl, 'Enabled (Sec-GPC: 1)')
  assert.equal(httpsSnapshot.indicators.length, 7)

  const insecureSnapshot = getBrowserPrivacySnapshot({
    window: {
      location: {
        protocol: 'http:',
        hostname: 'example.com',
        origin: 'http://example.com',
      },
      isSecureContext: false,
    },
    navigator: { cookieEnabled: false },
    crypto: {},
  })

  assert.equal(insecureSnapshot.isHttps, false)
  assert.equal(insecureSnapshot.transportBadge, 'HTTP')
  assert.equal(insecureSnapshot.transportTone, 'warn')
  assert.equal(insecureSnapshot.secureContextBadge, 'Restricted')
  assert.equal(insecureSnapshot.webCryptoAvailable, false)

  assert.ok(WEB_REQUEST_EXPOSURES.length >= 3)
  assert.ok(TESTED_PRIVACY_CAPABILITIES.length >= 3)
  assert.ok(BROWSER_ACCESS_BOUNDARIES.length >= 4)
})

test('dnsService.probeDohResolvers: probes resolvers independently and records DNSSEC flags', async () => {
  const originalFetch = globalThis.fetch

  globalThis.fetch = async (url) => {
    if (url.includes('cloudflare-dns.com')) {
      return new Response(
        JSON.stringify({
          Status: 0,
          AD: true,
          RA: true,
          Answer: [{ name: 'example.com.', type: 1, TTL: 300, data: '93.184.215.14' }],
        }),
        { status: 200 },
      )
    }
    return new Response('service unavailable', { status: 503 })
  }

  try {
    const result = await probeDohResolvers({ testDomain: 'example.com' })
    assert.equal(result.resolvers.length, 2)
    assert.equal(result.reachableCount, 1)

    const cf = result.resolvers.find((r) => r.endpointHost === 'cloudflare-dns.com')
    const gg = result.resolvers.find((r) => r.endpointHost === 'dns.google')

    assert.equal(cf.status, 'Reachable')
    assert.equal(cf.dnssecValidated, true)
    assert.equal(cf.resolvedSample, '93.184.215.14')
    assert.equal(gg.status, 'Unreachable')
    assert.match(gg.error, /HTTP 503/)
  } finally {
    globalThis.fetch = originalFetch
  }
})
