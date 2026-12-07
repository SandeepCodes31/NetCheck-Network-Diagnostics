/**
 * Validates and normalizes an entered website URL (http/https only).
 * Automatically prepends https:// when no scheme is provided.
 */
export function normalizeAndValidateWebsiteUrl(rawInput) {
  if (typeof rawInput !== 'string' || !rawInput.trim()) {
    return {
      valid: false,
      url: '',
      hostname: '',
      error: 'Please enter a website URL (for example, https://api.github.com).',
    }
  }

  const trimmed = rawInput.trim()

  if (/\s/.test(trimmed)) {
    return {
      valid: false,
      url: '',
      hostname: '',
      error: 'Website URLs cannot contain spaces.',
    }
  }

  // Block dangerous or unsupported schemes written without // (e.g., javascript:, data:)
  if (/^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed) && !/^https?:\/\//i.test(trimmed)) {
    return {
      valid: false,
      url: '',
      hostname: '',
      error: 'Only http:// and https:// website URLs are supported.',
    }
  }

  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`

  let parsed
  try {
    parsed = new URL(withScheme)
  } catch {
    return {
      valid: false,
      url: '',
      hostname: '',
      error: 'Invalid URL format. Check the hostname and try again.',
    }
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return {
      valid: false,
      url: '',
      hostname: '',
      error: 'Only http:// and https:// website URLs are supported.',
    }
  }

  if (parsed.username || parsed.password) {
    return {
      valid: false,
      url: '',
      hostname: '',
      error: 'Remove embedded credentials from the URL before checking.',
    }
  }

  const host = parsed.hostname.toLowerCase()
  const isIpv4 = /^\d{1,3}(\.\d{1,3}){3}$/.test(host)
  const isIpv6 = host.startsWith('[') && host.endsWith(']')

  if (
    !host ||
    host.includes('..') ||
    host.startsWith('.') ||
    host.endsWith('.') ||
    (!isIpv4 && !isIpv6 && host !== 'localhost' && !host.includes('.'))
  ) {
    return {
      valid: false,
      url: '',
      hostname: '',
      error: 'Enter a valid domain or host (e.g., example.com).',
    }
  }

  return {
    valid: true,
    url: parsed.toString(),
    hostname: host,
    error: null,
  }
}
