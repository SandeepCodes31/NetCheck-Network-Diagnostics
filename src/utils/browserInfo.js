const NOT_SUPPORTED = 'Not supported'

/**
 * Parses browser name and major version from navigator.userAgentData / navigator.userAgent.
 * Returns "Not supported" if the navigator API is unavailable.
 */
export function getBrowserInfo() {
  if (typeof navigator === 'undefined') {
    return { name: NOT_SUPPORTED, version: null, label: NOT_SUPPORTED }
  }

  const ua = navigator.userAgent
  const uaData = navigator.userAgentData

  if (uaData?.brands?.length) {
    const preferredBrand =
      uaData.brands.find((b) => /edge|opera|brave|chrome/i.test(b.brand)) ||
      uaData.brands.find((b) => !/not.?a.?brand/i.test(b.brand))

    if (preferredBrand?.brand) {
      const name = preferredBrand.brand.replace(/^Google\s+/i, '').replace(/^Microsoft\s+/i, '')
      const version = preferredBrand.version || null
      return {
        name,
        version,
        label: version ? `${name} ${version}` : name,
      }
    }
  }

  if (!ua) {
    return { name: NOT_SUPPORTED, version: null, label: NOT_SUPPORTED }
  }

  const matchers = [
    { name: 'Edge', regex: /Edg(?:e|A|iOS)?\/(\d+(?:\.\d+)?)/ },
    { name: 'Opera', regex: /(?:OPR|Opera)\/(\d+(?:\.\d+)?)/ },
    { name: 'Samsung Internet', regex: /SamsungBrowser\/(\d+(?:\.\d+)?)/ },
    { name: 'Firefox', regex: /Firefox\/(\d+(?:\.\d+)?)/ },
    { name: 'Chrome', regex: /(?:Chrome|CriOS)\/(\d+(?:\.\d+)?)/ },
    { name: 'Safari', regex: /Version\/(\d+(?:\.\d+)?).*Safari\// },
  ]

  for (const { name, regex } of matchers) {
    const match = ua.match(regex)
    if (match) {
      return {
        name,
        version: match[1],
        label: `${name} ${match[1]}`,
      }
    }
  }

  return { name: 'Unknown Browser', version: null, label: 'Unknown Browser' }
}

/**
 * Detects the client operating system using Client Hints when present,
 * falling back to lightweight User-Agent inspection.
 */
export function getOperatingSystem() {
  if (typeof navigator === 'undefined') {
    return NOT_SUPPORTED
  }

  const platformHint = navigator.userAgentData?.platform
  if (typeof platformHint === 'string' && platformHint.trim()) {
    return platformHint.trim()
  }

  const ua = navigator.userAgent
  if (!ua) {
    return NOT_SUPPORTED
  }

  if (/Windows NT/i.test(ua)) return 'Windows'
  if (/Android/i.test(ua)) return 'Android'
  if (/iPhone|iPad|iPod/i.test(ua)) return 'iOS'
  if (/CrOS/i.test(ua)) return 'ChromeOS'
  if (/Mac OS X|Macintosh/i.test(ua)) return 'macOS'
  if (/Linux/i.test(ua)) return 'Linux'

  return 'Unknown OS'
}

/**
 * Returns the raw User-Agent string, or "Not supported" when unavailable.
 */
export function getUserAgent() {
  if (typeof navigator === 'undefined' || !navigator.userAgent) {
    return NOT_SUPPORTED
  }
  return navigator.userAgent
}

/**
 * Computes the browser's IANA timezone and UTC offset using the JavaScript Intl API.
 */
export function getBrowserTimezone() {
  if (
    typeof Intl === 'undefined' ||
    typeof Intl.DateTimeFormat !== 'function'
  ) {
    return {
      supported: false,
      timeZone: NOT_SUPPORTED,
      offset: null,
      formatted: NOT_SUPPORTED,
    }
  }

  try {
    const formatter = new Intl.DateTimeFormat(undefined, {
      timeZoneName: 'shortOffset',
    })
    const { timeZone } = formatter.resolvedOptions()

    if (!timeZone) {
      return {
        supported: false,
        timeZone: NOT_SUPPORTED,
        offset: null,
        formatted: NOT_SUPPORTED,
      }
    }

    const offsetPart = formatter
      .formatToParts(new Date())
      .find((part) => part.type === 'timeZoneName')?.value

    const normalizedOffset = offsetPart
      ? offsetPart.replace(/^GMT/i, 'UTC')
      : null

    return {
      supported: true,
      timeZone,
      offset: normalizedOffset,
      formatted: normalizedOffset ? `${timeZone} (${normalizedOffset})` : timeZone,
    }
  } catch {
    return {
      supported: false,
      timeZone: NOT_SUPPORTED,
      offset: null,
      formatted: NOT_SUPPORTED,
    }
  }
}

/**
 * Collects a snapshot of browser, OS, timezone, and user-agent metadata.
 */
export function getDeviceSnapshot() {
  const browserInfo = getBrowserInfo()
  const timezoneInfo = getBrowserTimezone()

  return {
    browser: browserInfo.label,
    os: getOperatingSystem(),
    timezone: timezoneInfo.formatted,
    userAgent: getUserAgent(),
  }
}
