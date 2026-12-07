import { useCallback, useEffect, useRef, useState } from 'react'
import { runSpeedTest } from '../services/speedTestService'
import { useOnlineStatus } from './useOnlineStatus'

const INITIAL_RESULTS = {
  downloadMbps: null,
  uploadMbps: null,
  latencyMs: null,
  jitterMs: null,
  latencySamples: [],
  endpoint: 'speed.cloudflare.com',
  testedAt: null,
}

export function useSpeedTest({ onComplete } = {}) {
  const isOnline = useOnlineStatus()

  const [phase, setPhase] = useState('idle')
  const [progress, setProgress] = useState(0)
  const [results, setResults] = useState(INITIAL_RESULTS)
  const [error, setError] = useState(null)

  const activeControllerRef = useRef(null)
  const latestRunIdRef = useRef(0)
  const onCompleteRef = useRef(onComplete)

  useEffect(() => {
    onCompleteRef.current = onComplete
  }, [onComplete])

  const isRunning = phase === 'latency' || phase === 'download' || phase === 'upload'

  const cancelTest = useCallback(() => {
    latestRunIdRef.current += 1
    if (activeControllerRef.current) {
      activeControllerRef.current.abort(
        new DOMException('Speed test cancelled by user', 'AbortError'),
      )
      activeControllerRef.current = null
    }
    setPhase('cancelled')
    setProgress(0)
    setError(null)
  }, [])

  const startTest = useCallback(() => {
    if (activeControllerRef.current) {
      return
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setPhase('error')
      setProgress(0)
      setError('You appear to be offline. Reconnect to run the speed test.')
      return
    }

    const runId = ++latestRunIdRef.current
    const controller = new AbortController()
    activeControllerRef.current = controller

    setPhase('latency')
    setProgress(2)
    setError(null)
    setResults(INITIAL_RESULTS)

    runSpeedTest({
      signal: controller.signal,
      onProgress: (update) => {
        if (controller.signal.aborted || runId !== latestRunIdRef.current) {
          return
        }
        setPhase(update.phase)
        setProgress(update.progress)
        setResults((prev) => ({
          ...prev,
          downloadMbps:
            update.downloadMbps !== undefined ? update.downloadMbps : prev.downloadMbps,
          uploadMbps:
            update.uploadMbps !== undefined ? update.uploadMbps : prev.uploadMbps,
          latencyMs:
            update.latencyMs !== undefined ? update.latencyMs : prev.latencyMs,
          jitterMs:
            update.jitterMs !== undefined ? update.jitterMs : prev.jitterMs,
          latencySamples:
            update.latencySamples !== undefined
              ? update.latencySamples
              : prev.latencySamples,
        }))
      },
    })
      .then((finalResults) => {
        if (controller.signal.aborted || runId !== latestRunIdRef.current) {
          return
        }
        if (activeControllerRef.current === controller) {
          activeControllerRef.current = null
        }
        setResults(finalResults)
        setPhase('complete')
        setProgress(100)
        setError(null)
        onCompleteRef.current?.(finalResults)
      })
      .catch((err) => {
        if (activeControllerRef.current === controller) {
          activeControllerRef.current = null
        }
        if (
          err?.name === 'AbortError' ||
          controller.signal.aborted ||
          runId !== latestRunIdRef.current
        ) {
          return
        }
        setPhase('error')
        setProgress(0)
        setError(err?.message || 'Speed test failed.')
      })
  }, [])

  useEffect(() => {
    if (!isOnline && activeControllerRef.current) {
      activeControllerRef.current.abort(
        new DOMException('Connection lost during speed test', 'AbortError'),
      )
      activeControllerRef.current = null
    }
  }, [isOnline])

  useEffect(() => {
    return () => {
      if (activeControllerRef.current) {
        activeControllerRef.current.abort()
        activeControllerRef.current = null
      }
    }
  }, [])

  const effectivePhase = !isOnline && isRunning ? 'error' : phase
  const effectiveError =
    !isOnline && isRunning
      ? 'Connection lost during speed test. Reconnect and retest.'
      : error

  return {
    phase: effectivePhase,
    progress,
    results,
    error: effectiveError,
    isRunning: isOnline && isRunning,
    isOnline,
    startTest,
    cancelTest,
  }
}
