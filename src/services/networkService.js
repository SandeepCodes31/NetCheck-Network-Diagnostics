const REQUEST_TIMEOUT_MS = 8000

const regionNames =
  typeof Intl !== 'undefined' && typeof Intl.DisplayNames === 'function'
    ? new Intl.DisplayNames(['en'], { type: 'region' })
    : null

function detectIpVersion(ip) {
  if (typeof ip !== 'string' || !ip.trim()) return 'Unknown'
  if (ip.includes(':')) return 'IPv6'
  if (ip.includes('.')) return 'IPv4'
  return 'Unknown'
}

function resolveCountryName(countryCode, fallbackName) {
  if (fallbackName) return fallbackName
  if (countryCode && regionNames) {
    try {
      return regionNames.of(countryCode.toUpperCase()) || countryCode
    } catch {
      return countryCode
    }
  }
  return countryCode || null
}

function splitAsnAndOrg(rawOrg) {
  if (typeof rawOrg !== 'string' || !rawOrg.trim()) {
    return { asn: null, isp: null }
  }
  const match = rawOrg.trim().match(/^(AS\d+)\s+(.+)$/i)
  if (match) {
    return {
      asn: match[1].toUpperCase(),
      isp: match[2].trim(),
    }
  }
  return { asn: null, isp: rawOrg.trim() }
}

function formatProviderError(error, hostname, timedOut) {
  if (timedOut || error?.name === 'TimeoutError') {
    return `${hostname} timed out after ${REQUEST_TIMEOUT_MS / 1000}s`
  }
  if (error instanceof TypeError) {
    return `Network or CORS block reaching ${hostname}`
  }
  return error?.message || `Failed to query ${hostname}`
}

function createRequestSignal(externalSignal, timeoutMs) {
  const controller = new AbortController()
  let timedOut = false

  const timeoutId = setTimeout(() => {
    timedOut = true
    controller.abort(new DOMException('Request timed out', 'TimeoutError'))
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

async function fetchJson(url, externalSignal, timeoutMs) {
  const { signal, didTimeOut, cleanup } = createRequestSignal(
    externalSignal,
    timeoutMs,
  )
  const hostname = new URL(url).hostname

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
    })

    if (!response.ok) {
      if (response.status === 429) {
        throw new Error(`Rate limit exceeded (HTTP 429) from ${hostname}`)
      }
      throw new Error(`HTTP ${response.status} from ${hostname}`)
    }

    return await response.json()
  } catch (error) {
    if (externalSignal?.aborted) {
      throw error
    }
    throw new Error(formatProviderError(error, hostname, didTimeOut()))
  } finally {
    cleanup()
  }
}

function normalizeIpInfoResponse(data) {
  if (!data || typeof data.ip !== 'string' || !data.ip) {
    throw new Error('Invalid response payload from ipinfo.io')
  }

  const { asn, isp } = splitAsnAndOrg(data.org)
  const countryCode = data.country || null

  return {
    ip: data.ip,
    ipVersion: detectIpVersion(data.ip),
    city: data.city || null,
    region: data.region || null,
    country: resolveCountryName(countryCode, null),
    countryCode,
    isp,
    asn,
    timezone: data.timezone || null,
    source: 'ipinfo.io',
  }
}

function normalizeIpApiResponse(data) {
  if (!data || data.error) {
    throw new Error(data?.reason || 'Error returned by ipapi.co')
  }
  if (typeof data.ip !== 'string' || !data.ip) {
    throw new Error('Invalid response payload from ipapi.co')
  }

  const countryCode = data.country_code || data.country || null

  return {
    ip: data.ip,
    ipVersion: data.version || detectIpVersion(data.ip),
    city: data.city || null,
    region: data.region || null,
    country: resolveCountryName(countryCode, data.country_name),
    countryCode,
    isp: data.org || null,
    asn: data.asn || null,
    timezone: data.timezone || null,
    source: 'ipapi.co',
  }
}

function normalizeIpifyResponse(data) {
  if (!data || typeof data.ip !== 'string' || !data.ip) {
    throw new Error('Invalid response payload from ipify.org')
  }

  return {
    ip: data.ip,
    ipVersion: detectIpVersion(data.ip),
    city: null,
    region: null,
    country: null,
    countryCode: null,
    isp: null,
    asn: null,
    timezone: null,
    source: 'api.ipify.org',
  }
}

const PROVIDERS = [
  {
    name: 'ipinfo.io',
    url: 'https://ipinfo.io/json',
    normalize: normalizeIpInfoResponse,
  },
  {
    name: 'ipapi.co',
    url: 'https://ipapi.co/json/',
    normalize: normalizeIpApiResponse,
  },
  {
    name: 'api.ipify.org',
    url: 'https://api.ipify.org?format=json',
    normalize: normalizeIpifyResponse,
  },
]

/**
 * Fetches public IP and approximate geolocation metadata from public HTTPS APIs.
 * Tries the primary provider first and falls back sequentially only on failure.
 */
export async function getNetworkInfo({
  signal,
  timeoutMs = REQUEST_TIMEOUT_MS,
} = {}) {
  let lastError = null

  for (const provider of PROVIDERS) {
    if (signal?.aborted) {
      throw new DOMException('Request aborted', 'AbortError')
    }

    try {
      const payload = await fetchJson(provider.url, signal, timeoutMs)
      return provider.normalize(payload)
    } catch (error) {
      if (signal?.aborted) {
        throw error
      }
      lastError = error
    }
  }

  throw new Error(
    lastError?.message
      ? `Unable to retrieve network information (${lastError.message}).`
      : 'Unable to retrieve network information from available providers.',
  )
}
