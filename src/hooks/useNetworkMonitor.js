import { useCallback, useEffect, useRef, useState } from 'react'
import { getNetworkConnectionApi } from '../utils/connectionInfo'
import {
  computeSessionDurations,
  formatEventTime,
  readMonitorConnectionSnapshot,
} from '../utils/networkMonitorUtils'

const MAX_TIMELINE_EVENTS = 50

function createMonitorEvent({ kind, tone, title, detail, timestamp = Date.now() }) {
  return {
    id: `mon-${timestamp}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp,
    timeLabel: formatEventTime(timestamp),
    kind,
    tone,
    title,
    detail,
  }
}

export function useNetworkMonitor() {
  const [initialData] = useState(() => ({
    snapshot: readMonitorConnectionSnapshot(),
    startedAt: Date.now(),
  }))

  const [isMonitoring, setIsMonitoring] = useState(true)
  const [snapshot, setSnapshot] = useState(initialData.snapshot)
  const [events, setEvents] = useState(() => [
    createMonitorEvent({
      kind: 'start',
      tone: initialData.snapshot.isOnline ? 'ok' : 'err',
      title: 'Monitoring started',
      detail: `Browser reports ${initialData.snapshot.isOnline ? 'Online' : 'Offline'} • Effective type: ${initialData.snapshot.effectiveType}`,
      timestamp: initialData.startedAt,
    }),
  ])

  const trackingRef = useRef({
    isOnline: initialData.snapshot.isOnline,
    onlineAccumulatedMs: 0,
    offlineAccumulatedMs: 0,
    activeSegmentStartMs: initialData.startedAt,
  })

  const [durations, setDurations] = useState({
    onlineMs: 0,
    offlineMs: 0,
    currentSegmentMs: 0,
  })

  const appendEvent = useCallback((eventInput) => {
    const newEvent = createMonitorEvent(eventInput)
    setEvents((prev) => [...prev, newEvent].slice(-MAX_TIMELINE_EVENTS))
  }, [])

  const startMonitoring = useCallback(() => {
    if (isMonitoring) return
    const now = Date.now()
    const fresh = readMonitorConnectionSnapshot()

    trackingRef.current.isOnline = fresh.isOnline
    trackingRef.current.activeSegmentStartMs = now

    setSnapshot(fresh)
    setIsMonitoring(true)
    appendEvent({
      kind: 'start',
      tone: fresh.isOnline ? 'ok' : 'err',
      title: 'Monitoring resumed',
      detail: `Browser reports ${fresh.isOnline ? 'Online' : 'Offline'} • Effective type: ${fresh.effectiveType}`,
      timestamp: now,
    })
  }, [isMonitoring, appendEvent])

  const stopMonitoring = useCallback(() => {
    if (!isMonitoring) return
    const now = Date.now()
    const t = trackingRef.current
    const elapsed =
      typeof t.activeSegmentStartMs === 'number'
        ? Math.max(0, now - t.activeSegmentStartMs)
        : 0

    if (t.isOnline) {
      t.onlineAccumulatedMs += elapsed
    } else {
      t.offlineAccumulatedMs += elapsed
    }
    t.activeSegmentStartMs = null

    setDurations({
      onlineMs: t.onlineAccumulatedMs,
      offlineMs: t.offlineAccumulatedMs,
      currentSegmentMs: 0,
    })
    setIsMonitoring(false)
    appendEvent({
      kind: 'stop',
      tone: 'neutral',
      title: 'Monitoring paused',
      detail: 'Event listeners detached until resumed.',
      timestamp: now,
    })
  }, [isMonitoring, appendEvent])

  const clearTimeline = useCallback(() => {
    setEvents([])
  }, [])

  useEffect(() => {
    if (!isMonitoring) {
      return undefined
    }

    function updateDurationsNow(nowMs = Date.now()) {
      const t = trackingRef.current
      setDurations(
        computeSessionDurations({
          isMonitoring: true,
          isOnline: t.isOnline,
          onlineAccumulatedMs: t.onlineAccumulatedMs,
          offlineAccumulatedMs: t.offlineAccumulatedMs,
          activeSegmentStartMs: t.activeSegmentStartMs,
          nowMs,
        }),
      )
    }

    function transitionConnectivity(nextOnline, reason) {
      const now = Date.now()
      const t = trackingRef.current
      const fresh = readMonitorConnectionSnapshot()

      if (t.isOnline !== nextOnline && typeof t.activeSegmentStartMs === 'number') {
        const segmentElapsed = Math.max(0, now - t.activeSegmentStartMs)
        if (t.isOnline) {
          t.onlineAccumulatedMs += segmentElapsed
        } else {
          t.offlineAccumulatedMs += segmentElapsed
        }
        t.activeSegmentStartMs = now
      }

      t.isOnline = nextOnline
      setSnapshot(fresh)
      updateDurationsNow(now)

      appendEvent({
        kind: nextOnline ? 'online' : 'offline',
        tone: nextOnline ? 'ok' : 'err',
        title: nextOnline ? 'Browser reported Online' : 'Browser reported Offline',
        detail: `${reason} • Effective type: ${fresh.effectiveType}`,
        timestamp: now,
      })
    }

    function handleOnline() {
      transitionConnectivity(true, 'Window online event fired')
    }

    function handleOffline() {
      transitionConnectivity(false, 'Window offline event fired')
    }

    function handleConnectionChange() {
      const now = Date.now()
      const fresh = readMonitorConnectionSnapshot()
      setSnapshot(fresh)
      appendEvent({
        kind: 'change',
        tone: 'info',
        title: 'Connection profile changed',
        detail: `Type: ${fresh.connectionType} • Effective type: ${fresh.effectiveType}`,
        timestamp: now,
      })
    }

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)

    const connectionApi = getNetworkConnectionApi()
    if (connectionApi && typeof connectionApi.addEventListener === 'function') {
      connectionApi.addEventListener('change', handleConnectionChange)
    }

    const timerId = window.setInterval(() => {
      updateDurationsNow()
    }, 1000)

    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
      if (connectionApi && typeof connectionApi.removeEventListener === 'function') {
        connectionApi.removeEventListener('change', handleConnectionChange)
      }
      window.clearInterval(timerId)
    }
  }, [isMonitoring, appendEvent])

  return {
    isMonitoring,
    isOnline: snapshot.isOnline,
    connectionSupported: snapshot.supported,
    connectionType: snapshot.connectionType,
    effectiveType: snapshot.effectiveType,
    durations,
    events,
    startMonitoring,
    stopMonitoring,
    clearTimeline,
  }
}
