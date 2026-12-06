import assert from 'node:assert/strict'
import test from 'node:test'
import { measureHttpLatency, classifyLatency } from '../src/services/latencyService.js'
import { getNetworkInfo } from '../src/services/networkService.js'
import {
  calculateJitter,
  calculateMbps,
  calculateMedian,
  runSpeedTest,
} from '../src/services/speedTestService.js'
import {
  getBrowserInfo,
  getBrowserTimezone,
  getOperatingSystem,
  getUserAgent,
} from '../src/utils/browserInfo.js'
import { getConnectionDetails } from '../src/utils/connectionInfo.js'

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
    return new Response(JSON.stringify({ ip: '2001:db8::1' }), { status: 200 })
  }

  try {
    const info = await getNetworkInfo()
    assert.equal(visited.length, 3)
    assert.equal(info.ip, '2001:db8::1')
    assert.equal(info.ipVersion, 'IPv6')
    assert.equal(info.city, null)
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
