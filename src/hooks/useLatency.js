import { useCallback, useEffect, useRef, useState } from 'react'
import { measureHttpLatency } from '../services/latencyService'
import { useOnlineStatus } from './useOnlineStatus'

export function useLatency() {
  const isOnline = useOnlineStatus()

  const [result, setResult] = useState(null)
  const [status, setStatus] = useState(() =>
    typeof navigator !== 'undefined' && !navigator.onLine ? 'error' : 'testing',
  )
  const [error, setError] = useState(() =>
    typeof navigator !== 'undefined' && !navigator.onLine
      ? 'Offline — cannot run HTTP latency test.'
      : null,
  )
  const [testTrigger, setTestTrigger] = useState(0)

  const activeControllerRef = useRef(null)
  const latestRequestIdRef = useRef(0)

  const runTest = useCallback(() => {
    // Guard against starting overlapping latency requests
    if (activeControllerRef.current) {
      return
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      latestRequestIdRef.current += 1
      setStatus('error')
      setError('Offline — cannot run HTTP latency test.')
      return
    }

    setStatus('testing')
    setError(null)
    setTestTrigger((count) => count + 1)
  }, [])

  useEffect(() => {
    if (!isOnline) {
      return undefined
    }

    const requestId = ++latestRequestIdRef.current
    const controller = new AbortController()
    activeControllerRef.current = controller

    measureHttpLatency({ signal: controller.signal })
      .then((measurement) => {
        if (controller.signal.aborted || requestId !== latestRequestIdRef.current) {
          return
        }
        if (activeControllerRef.current === controller) {
          activeControllerRef.current = null
        }
        setResult(measurement)
        setStatus('success')
        setError(null)
      })
      .catch((err) => {
        if (
          err?.name === 'AbortError' ||
          controller.signal.aborted ||
          requestId !== latestRequestIdRef.current
        ) {
          return
        }
        if (activeControllerRef.current === controller) {
          activeControllerRef.current = null
        }
        setStatus('error')
        setError(err?.message || 'HTTP latency test failed.')
      })

    return () => {
      if (activeControllerRef.current === controller) {
        activeControllerRef.current = null
      }
      controller.abort()
    }
  }, [isOnline, testTrigger])

  const effectiveStatus = isOnline ? status : 'error'
  const effectiveError = isOnline
    ? error
    : error || 'Offline — cannot run HTTP latency test.'

  return {
    result,
    status: effectiveStatus,
    isTesting: effectiveStatus === 'testing',
    error: effectiveError,
    runTest,
  }
}
