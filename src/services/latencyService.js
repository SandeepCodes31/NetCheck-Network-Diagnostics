const LATENCY_TIMEOUT_MS = 8000

const LATENCY_ENDPOINTS = [
  {
    name: 'cloudflare.com',
    buildUrl: (nonce) => `https://cloudflare.com/cdn-cgi/trace?_nc=${nonce}`,
  },
  {
    name: 'api.ipify.org',
    buildUrl: (nonce) => `https://api.ipify.org?format=json&_nc=${nonce}`,
  },
]

function getNow() {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now()
  }
  return Date.now()
}

export function classifyLatency(latencyMs) {
  if (latencyMs < 100) {
    return { category: 'Low', tone: 'ok' }
  }
  if (latencyMs <= 250) {
    return { category: 'Moderate', tone: 'info' }
  }
  return { category: 'High', tone: 'warn' }
}

function createRequestSignal(externalSignal, timeoutMs) {
  const controller = new AbortController()
  let timedOut = false

  const timeoutId = setTimeout(() => {
    timedOut = true
    controller.abort(new DOMException('Latency request timed out', 'TimeoutError'))
  }, timeoutMs)

  function handleExternalAbort() {
    controller.abort(externalSignal?.reason)
  }

  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort(externalSignal.reason)
    } else {
      externalSignal.addEventListener('abort', handleExternalAbort, { once: true })
    }
  }

  return {
    signal: controller.signal,
    didTimeOut: () => timedOut,
    cleanup() {
      clearTimeout(timeoutId)
      if (externalSignal) {
        externalSignal.removeEventListener('abort', handleExternalAbort)
      }
    },
  }
}

async function probeEndpoint(url, externalSignal, timeoutMs) {
  const { signal, didTimeOut, cleanup } = createRequestSignal(
    externalSignal,
    timeoutMs,
  )
  const hostname = new URL(url).hostname
  const startTime = getNow()

  try {
    const response = await fetch(url, {
      method: 'GET',
      cache: 'no-store',
      signal,
    })

    if (!response.ok) {
      throw new Error(`HTTP ${response.status} from ${hostname}`)
    }

    // Consume response body so elapsed time covers the full HTTP round-trip
    await response.text()
    return Math.max(1, Math.round(getNow() - startTime))
  } catch (error) {
    if (externalSignal?.aborted) {
      throw error
    }
    if (didTimeOut() || error?.name === 'TimeoutError') {
      throw new Error(`${hostname} timed out after ${timeoutMs / 1000}s`)
    }
    if (error instanceof TypeError) {
      throw new Error(`Network or CORS block reaching ${hostname}`)
    }
    throw error
  } finally {
    cleanup()
  }
}

/**
 * Measures HTTP request round-trip latency using performance.now() with
 * cache-busting and cache: 'no-store'. Note: HTTP RTT includes TLS/server
 * overhead and is not equivalent to an ICMP ping.
 */
export async function measureHttpLatency({
  signal,
  timeoutMs = LATENCY_TIMEOUT_MS,
} = {}) {
  let lastError = null

  for (const endpoint of LATENCY_ENDPOINTS) {
    if (signal?.aborted) {
      throw new DOMException('Latency test aborted', 'AbortError')
    }

    const nonce = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    const url = endpoint.buildUrl(nonce)

    try {
      const latencyMs = await probeEndpoint(url, signal, timeoutMs)
      const { category, tone } = classifyLatency(latencyMs)

      return {
        latencyMs,
        category,
        tone,
        endpoint: endpoint.name,
        measuredAt: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
      }
    } catch (error) {
      if (signal?.aborted) {
        throw error
      }
      lastError = error
    }
  }

  throw new Error(
    lastError?.message
      ? `HTTP latency check failed (${lastError.message}).`
      : 'Unable to complete HTTP latency check.',
  )
}
