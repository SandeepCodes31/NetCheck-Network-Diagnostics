import {
  DNS_RECORD_TYPES,
  DNS_STATUS_LABELS,
  parseDnsAnswer,
} from '../utils/dnsUtils.js'
import { createRequestSignal, getNow } from '../utils/requestSignal.js'

const DNS_TIMEOUT_MS = 8000

const DOH_PROVIDERS = [
  {
    name: 'Cloudflare DoH (cloudflare-dns.com)',
    buildUrl: (domain, type) =>
      `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(domain)}&type=${encodeURIComponent(type)}`,
    headers: { Accept: 'application/dns-json' },
  },
  {
    name: 'Google Public DNS (dns.google)',
    buildUrl: (domain, type) =>
      `https://dns.google/resolve?name=${encodeURIComponent(domain)}&type=${encodeURIComponent(type)}`,
    headers: { Accept: 'application/json' },
  },
]

async function queryProvider(provider, domain, recordType, externalSignal, timeoutMs) {
  const url = provider.buildUrl(domain, recordType)
  const { signal, didTimeOut, cleanup } = createRequestSignal(
    externalSignal,
    timeoutMs,
    'DNS lookup timed out',
  )
  const hostname = new URL(url).hostname

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: provider.headers,
      signal,
    })

    if (!response.ok) {
      throw new Error(`HTTP ${response.status} from ${hostname}`)
    }

    const payload = await response.json()
    if (!payload || typeof payload.Status !== 'number') {
      throw new Error(`Invalid DNS JSON payload from ${hostname}`)
    }

    if (payload.Status !== 0 && payload.Status !== 3) {
      const statusLabel = DNS_STATUS_LABELS[payload.Status] || `Code ${payload.Status}`
      throw new Error(`DNS resolver returned ${statusLabel} from ${hostname}`)
    }

    const rawAnswers = Array.isArray(payload.Answer) ? payload.Answer : []
    const records = rawAnswers.map((ans, idx) =>
      parseDnsAnswer(ans, recordType, idx),
    )

    return {
      domain,
      requestedType: recordType,
      statusCode: payload.Status,
      statusText: DNS_STATUS_LABELS[payload.Status] || `Code ${payload.Status}`,
      dnssecValidated: Boolean(payload.AD),
      recursionAvailable: Boolean(payload.RA),
      records,
      provider: provider.name,
    }
  } catch (error) {
    if (externalSignal?.aborted) {
      throw error
    }
    if (didTimeOut() || error?.name === 'TimeoutError') {
      throw new Error(`DNS lookup timed out after ${timeoutMs / 1000}s (${hostname})`)
    }
    if (error instanceof TypeError) {
      throw new Error(`Network or CORS error reaching ${hostname}`)
    }
    throw error
  } finally {
    cleanup()
  }
}

/**
 * Queries a single DNS record type via Cloudflare DoH with Google Public DNS fallback.
 */
export async function lookupDnsRecord(
  domain,
  recordType,
  { signal, timeoutMs = DNS_TIMEOUT_MS } = {},
) {
  let lastError = null

  for (const provider of DOH_PROVIDERS) {
    if (signal?.aborted) {
      throw new DOMException('DNS lookup aborted', 'AbortError')
    }

    try {
      return await queryProvider(provider, domain, recordType, signal, timeoutMs)
    } catch (error) {
      if (signal?.aborted) {
        throw error
      }
      lastError = error
    }
  }

  throw new Error(
    lastError?.message
      ? `DNS lookup failed (${lastError.message}).`
      : 'Unable to reach DNS-over-HTTPS resolvers.',
  )
}

/**
 * Queries all supported DNS record types (A, AAAA, MX, NS, TXT, CNAME) concurrently.
 */
export async function lookupAllDnsRecords(
  domain,
  { signal, timeoutMs = DNS_TIMEOUT_MS } = {},
) {
  const settled = await Promise.allSettled(
    DNS_RECORD_TYPES.map((type) =>
      lookupDnsRecord(domain, type, { signal, timeoutMs }),
    ),
  )

  if (signal?.aborted) {
    throw new DOMException('DNS lookup aborted', 'AbortError')
  }

  const allRecords = []
  const failedTypes = []
  const providersUsed = new Set()
  let nxdomainCount = 0

  settled.forEach((outcome, index) => {
    const type = DNS_RECORD_TYPES[index]
    if (outcome.status === 'fulfilled') {
      providersUsed.add(outcome.value.provider)
      if (outcome.value.statusCode === 3) {
        nxdomainCount += 1
      }
      allRecords.push(...outcome.value.records)
    } else {
      failedTypes.push(`${type}: ${outcome.reason?.message || 'failed'}`)
    }
  })

  if (failedTypes.length === DNS_RECORD_TYPES.length) {
    throw new Error(failedTypes[0] || 'All DNS record lookups failed.')
  }

  const statusText =
    nxdomainCount === DNS_RECORD_TYPES.length - failedTypes.length &&
    allRecords.length === 0
      ? 'NXDOMAIN'
      : 'NOERROR'

  return {
    domain,
    requestedType: 'ALL',
    statusText,
    records: allRecords,
    provider: [...providersUsed].join(' / '),
    partialErrors: failedTypes,
  }
}

/**
 * Probes supported public DoH resolvers independently to measure availability,
 * response latency, and DNSSEC validation flags over HTTPS.
 */
export async function probeDohResolvers({
  testDomain = 'example.com',
  recordType = 'A',
  signal,
  timeoutMs = DNS_TIMEOUT_MS,
} = {}) {
  if (signal?.aborted) {
    throw new DOMException('DNS resolver check aborted', 'AbortError')
  }

  const settled = await Promise.allSettled(
    DOH_PROVIDERS.map(async (provider, index) => {
      const endpointHost = new URL(provider.buildUrl(testDomain, recordType)).hostname
      const startedAt = getNow()
      try {
        const res = await queryProvider(
          provider,
          testDomain,
          recordType,
          signal,
          timeoutMs,
        )
        const latencyMs = Math.max(1, Math.round(getNow() - startedAt))
        const sampleAnswers = res.records
          .map((record) => record.value)
          .filter(Boolean)
          .slice(0, 2)

        return {
          id: `doh-${index}-${endpointHost}`,
          provider: provider.name,
          endpointHost,
          protocol: 'DNS-over-HTTPS (DoH)',
          status: 'Reachable',
          tone: 'ok',
          latencyMs,
          statusText: res.statusText,
          dnssecValidated: res.dnssecValidated,
          recursionAvailable: res.recursionAvailable,
          resolvedSample: sampleAnswers.length > 0 ? sampleAnswers.join(', ') : null,
          testedDomain: testDomain,
          error: null,
        }
      } catch (err) {
        if (signal?.aborted) {
          throw err
        }
        const message = err?.message || `Failed to reach ${endpointHost}`
        const timedOut = /timed out/i.test(message)
        return {
          id: `doh-${index}-${endpointHost}`,
          provider: provider.name,
          endpointHost,
          protocol: 'DNS-over-HTTPS (DoH)',
          status: timedOut ? 'Timed Out' : 'Unreachable',
          tone: timedOut ? 'warn' : 'err',
          latencyMs: null,
          statusText: 'ERROR',
          dnssecValidated: null,
          recursionAvailable: null,
          resolvedSample: null,
          testedDomain: testDomain,
          error: message,
        }
      }
    }),
  )

  if (signal?.aborted) {
    throw new DOMException('DNS resolver check aborted', 'AbortError')
  }

  const resolvers = settled.map((item) =>
    item.status === 'fulfilled'
      ? item.value
      : {
          id: 'doh-unknown',
          provider: 'DoH Resolver',
          endpointHost: 'Unknown',
          protocol: 'DNS-over-HTTPS (DoH)',
          status: 'Unreachable',
          tone: 'err',
          latencyMs: null,
          statusText: 'ERROR',
          dnssecValidated: null,
          recursionAvailable: null,
          resolvedSample: null,
          testedDomain: testDomain,
          error: item.reason?.message || 'Resolver check failed',
        },
  )

  return {
    testedDomain: testDomain,
    recordType,
    testedAt: new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }),
    resolvers,
    reachableCount: resolvers.filter((item) => item.status === 'Reachable').length,
  }
}
