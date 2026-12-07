import { getNetworkConnectionApi } from './connectionInfo.js'

const NOT_SUPPORTED = 'Not supported'

/**
 * Formats a millisecond duration as MM:SS or Hh MMm SSs.
 */
export function formatDuration(totalMs) {
  if (typeof totalMs !== 'number' || !Number.isFinite(totalMs) || totalMs < 0) {
    return '00:00'
  }

  const totalSeconds = Math.floor(totalMs / 1000)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  const mm = String(minutes).padStart(2, '0')
  const ss = String(seconds).padStart(2, '0')

  if (hours > 0) {
    return `${hours}h ${mm}m ${ss}s`
  }
  return `${mm}:${ss}`
}

export function formatEventTime(timestampMs) {
  return new Date(timestampMs).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

/**
 * Reads navigator.onLine and navigator.connection (type + effectiveType) safely.
 */
export function readMonitorConnectionSnapshot() {
  const isOnline = typeof navigator !== 'undefined' ? Boolean(navigator.onLine) : true
  const api = getNetworkConnectionApi()

  if (!api) {
    return {
      isOnline,
      supported: false,
      connectionType: NOT_SUPPORTED,
      effectiveType: NOT_SUPPORTED,
    }
  }

  const connectionType =
    typeof api.type === 'string' && api.type.trim()
      ? api.type.trim()
      : NOT_SUPPORTED

  const effectiveType =
    typeof api.effectiveType === 'string' && api.effectiveType.trim()
      ? api.effectiveType.trim().toUpperCase()
      : NOT_SUPPORTED

  return {
    isOnline,
    supported: true,
    connectionType,
    effectiveType,
  }
}

/**
 * Computes total online, offline, and active segment durations for the session.
 */
export function computeSessionDurations({
  isMonitoring,
  isOnline,
  onlineAccumulatedMs,
  offlineAccumulatedMs,
  activeSegmentStartMs,
  nowMs = Date.now(),
}) {
  const currentSegmentMs =
    isMonitoring && typeof activeSegmentStartMs === 'number'
      ? Math.max(0, nowMs - activeSegmentStartMs)
      : 0

  return {
    onlineMs: onlineAccumulatedMs + (isOnline ? currentSegmentMs : 0),
    offlineMs: offlineAccumulatedMs + (!isOnline ? currentSegmentMs : 0),
    currentSegmentMs,
  }
}
