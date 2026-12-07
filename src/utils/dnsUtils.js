export const DNS_RECORD_TYPES = ['A', 'AAAA', 'MX', 'NS', 'TXT', 'CNAME']

export const DNS_TYPE_CODES = {
  1: 'A',
  2: 'NS',
  5: 'CNAME',
  15: 'MX',
  16: 'TXT',
  28: 'AAAA',
}

export const DNS_STATUS_LABELS = {
  0: 'NOERROR',
  1: 'FORMERR',
  2: 'SERVFAIL',
  3: 'NXDOMAIN',
  4: 'NOTIMP',
  5: 'REFUSED',
}

/**
 * Normalizes and validates a domain name before issuing any DoH request.
 */
export function normalizeAndValidateDomain(rawInput) {
  if (typeof rawInput !== 'string' || !rawInput.trim()) {
    return {
      valid: false,
      domain: '',
      error: 'Please enter a domain name (for example, cloudflare.com).',
    }
  }

  let candidate = rawInput.trim().toLowerCase()

  // Strip pasted URL scheme, path, query, or port if present
  if (/^https?:\/\//i.test(candidate)) {
    try {
      candidate = new URL(candidate).hostname.toLowerCase()
    } catch {
      return {
        valid: false,
        domain: '',
        error: 'Invalid URL or domain format.',
      }
    }
  } else {
    candidate = candidate.split('/')[0].split('?')[0].split('#')[0]
    candidate = candidate.replace(/:\d+$/, '')
  }

  candidate = candidate.replace(/\.+$/, '')

  if (!candidate) {
    return {
      valid: false,
      domain: '',
      error: 'Please enter a valid domain name.',
    }
  }

  if (candidate.includes(':')) {
    return {
      valid: false,
      domain: '',
      error: 'Please enter a domain name rather than an IPv6 address.',
    }
  }

  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(candidate)) {
    return {
      valid: false,
      domain: '',
      error: 'Please enter a domain name rather than an IPv4 address.',
    }
  }

  if (candidate.length > 253) {
    return {
      valid: false,
      domain: '',
      error: 'Domain name exceeds maximum length of 253 characters.',
    }
  }

  if (!/^[a-z0-9.-]+$/.test(candidate)) {
    return {
      valid: false,
      domain: '',
      error: 'Domain names may only contain letters, numbers, hyphens, and dots.',
    }
  }

  if (!candidate.includes('.') || candidate.includes('..') || candidate.startsWith('.')) {
    return {
      valid: false,
      domain: '',
      error: 'Enter a valid domain with a top-level domain (e.g., example.com).',
    }
  }

  const labels = candidate.split('.')
  for (const label of labels) {
    if (!label || label.length > 63 || label.startsWith('-') || label.endsWith('-')) {
      return {
        valid: false,
        domain: '',
        error: 'Each domain label must be 1–63 characters and cannot start or end with a hyphen.',
      }
    }
  }

  const tld = labels[labels.length - 1]
  if (tld.length < 2 || /^\d+$/.test(tld)) {
    return {
      valid: false,
      domain: '',
      error: 'Domain must end with a valid top-level domain (e.g., .com, .org, .dev).',
    }
  }

  return { valid: true, domain: candidate, error: null }
}

function stripTrailingDot(value) {
  return typeof value === 'string' ? value.replace(/\.$/, '') : ''
}

function cleanTxtValue(rawData) {
  if (typeof rawData !== 'string') return ''
  const trimmed = rawData.trim()
  if (trimmed.startsWith('"') && trimmed.endsWith('"')) {
    return trimmed
      .slice(1, -1)
      .replace(/"\s+"/g, '')
  }
  return trimmed
}

/**
 * Parses a DoH Answer entry into a normalized table row.
 */
export function parseDnsAnswer(answer, requestedType, index = 0) {
  const type = DNS_TYPE_CODES[answer?.type] || requestedType
  const rawData = typeof answer?.data === 'string' ? answer.data.trim() : ''
  const ttl = typeof answer?.TTL === 'number' && Number.isFinite(answer.TTL) ? answer.TTL : null
  const name = stripTrailingDot(answer?.name || '')

  let value = rawData
  let priority = null

  if (type === 'MX') {
    const mxMatch = rawData.match(/^(\d+)\s+(.+)$/)
    if (mxMatch) {
      priority = Number(mxMatch[1])
      value = stripTrailingDot(mxMatch[2])
    } else {
      value = stripTrailingDot(rawData)
    }
  } else if (type === 'TXT') {
    value = cleanTxtValue(rawData)
  } else if (type === 'CNAME' || type === 'NS') {
    value = stripTrailingDot(rawData)
  }

  return {
    id: `${type}-${name}-${value}-${index}`,
    name,
    type,
    value,
    ttl,
    priority,
  }
}

export function formatTtl(ttlSeconds) {
  if (typeof ttlSeconds !== 'number' || !Number.isFinite(ttlSeconds)) {
    return '—'
  }
  if (ttlSeconds >= 3600 && ttlSeconds % 3600 === 0) {
    return `${ttlSeconds}s (${ttlSeconds / 3600}h)`
  }
  if (ttlSeconds >= 60 && ttlSeconds % 60 === 0) {
    return `${ttlSeconds}s (${ttlSeconds / 60}m)`
  }
  return `${ttlSeconds}s`
}
