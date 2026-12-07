export const HISTORY_RANGES = [
  { id: 'today', label: 'Today' },
  { id: '7d', label: 'Last 7 Days' },
  { id: '30d', label: 'Last 30 Days' },
]

const DAY_MS = 24 * 60 * 60 * 1000

function isValidNumber(value, min = 0, max = Infinity) {
  return (
    typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= min &&
    value <= max
  )
}

export function createSessionId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `sess-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

/**
 * Validates and normalizes a single history record. Returns null if malformed.
 */
export function sanitizeHistoryRecord(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return null
  }

  const timestamp =
    typeof raw.timestamp === 'number'
      ? raw.timestamp
      : typeof raw.timestamp === 'string'
        ? Date.parse(raw.timestamp)
        : NaN

  if (!isValidNumber(timestamp, 1)) {
    return null
  }

  if (
    !isValidNumber(raw.latencyMs, 0) ||
    !isValidNumber(raw.jitterMs, 0) ||
    !isValidNumber(raw.downloadMbps, 0) ||
    !isValidNumber(raw.uploadMbps, 0) ||
    !isValidNumber(raw.qualityScore, 0, 100)
  ) {
    return null
  }

  const id =
    typeof raw.id === 'string' && raw.id.trim()
      ? raw.id.trim()
      : `sess-${timestamp}-${Math.round(raw.downloadMbps * 100)}`

  const qualityLabel =
    typeof raw.qualityLabel === 'string' && raw.qualityLabel.trim()
      ? raw.qualityLabel.trim()
      : raw.qualityScore >= 80
        ? 'Excellent'
        : raw.qualityScore >= 60
          ? 'Good'
          : raw.qualityScore >= 40
            ? 'Fair'
            : 'Poor'

  return {
    id,
    timestamp,
    latencyMs: Math.round(raw.latencyMs),
    jitterMs: Math.round(raw.jitterMs * 10) / 10,
    downloadMbps: Math.round(raw.downloadMbps * 100) / 100,
    uploadMbps: Math.round(raw.uploadMbps * 100) / 100,
    qualityScore: Math.round(raw.qualityScore),
    qualityLabel,
    endpoint:
      typeof raw.endpoint === 'string' && raw.endpoint.trim()
        ? raw.endpoint.trim()
        : 'speed.cloudflare.com',
  }
}

/**
 * Safely parses stored JSON history, filtering out corrupted entries without throwing.
 */
export function parseStoredHistory(rawJson) {
  if (rawJson === null || rawJson === undefined || rawJson === '') {
    return { records: [], hadCorruption: false }
  }

  let parsed
  try {
    parsed = JSON.parse(rawJson)
  } catch {
    return { records: [], hadCorruption: true }
  }

  if (!Array.isArray(parsed)) {
    return { records: [], hadCorruption: true }
  }

  const valid = []
  let hadCorruption = false

  for (const item of parsed) {
    const clean = sanitizeHistoryRecord(item)
    if (clean) {
      valid.push(clean)
    } else {
      hadCorruption = true
    }
  }

  valid.sort((a, b) => b.timestamp - a.timestamp)
  return { records: valid, hadCorruption }
}

/**
 * Filters history records by 'today', '7d', or '30d'.
 */
export function filterHistoryByRange(records, range = '30d', nowMs = Date.now()) {
  if (!Array.isArray(records) || records.length === 0) return []

  let cutoffMs
  if (range === 'today') {
    const startOfToday = new Date(nowMs)
    startOfToday.setHours(0, 0, 0, 0)
    cutoffMs = startOfToday.getTime()
  } else if (range === '7d') {
    cutoffMs = nowMs - 7 * DAY_MS
  } else {
    cutoffMs = nowMs - 30 * DAY_MS
  }

  return records
    .filter((record) => record.timestamp >= cutoffMs && record.timestamp <= nowMs + 60_000)
    .sort((a, b) => b.timestamp - a.timestamp)
}

/**
 * Computes summary analytics across a list of history records.
 */
export function computeHistoryStats(records) {
  if (!Array.isArray(records) || records.length === 0) {
    return {
      count: 0,
      avgLatencyMs: null,
      avgDownloadMbps: null,
      bestDownloadMbps: null,
      avgUploadMbps: null,
      avgQualityScore: null,
    }
  }

  const count = records.length
  let latencySum = 0
  let downloadSum = 0
  let uploadSum = 0
  let scoreSum = 0
  let bestDownloadMbps = 0

  for (const r of records) {
    latencySum += r.latencyMs
    downloadSum += r.downloadMbps
    uploadSum += r.uploadMbps
    scoreSum += r.qualityScore
    if (r.downloadMbps > bestDownloadMbps) {
      bestDownloadMbps = r.downloadMbps
    }
  }

  return {
    count,
    avgLatencyMs: Math.round(latencySum / count),
    avgDownloadMbps: Math.round((downloadSum / count) * 100) / 100,
    bestDownloadMbps: Math.round(bestDownloadMbps * 100) / 100,
    avgUploadMbps: Math.round((uploadSum / count) * 100) / 100,
    avgQualityScore: Math.round(scoreSum / count),
  }
}

export function formatSessionDateTime(timestamp) {
  const date = new Date(timestamp)
  return date.toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatChartLabel(timestamp, range) {
  const date = new Date(timestamp)
  if (range === 'today') {
    return date.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    })
  }
  return date.toLocaleDateString([], {
    month: 'short',
    day: 'numeric',
  })
}
