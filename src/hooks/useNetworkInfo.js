import { useCallback, useEffect, useRef, useState } from 'react'
import { getNetworkInfo } from '../services/networkService'
import { useOnlineStatus } from './useOnlineStatus'

function formatTimestamp(date) {
  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

export function useNetworkInfo() {
  const isOnline = useOnlineStatus()

  const [data, setData] = useState(null)
  const [isLoading, setIsLoading] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  )
  const [error, setError] = useState(() =>
    typeof navigator !== 'undefined' && !navigator.onLine
      ? 'You appear to be offline. Reconnect to the internet and retry.'
      : null,
  )
  const [lastChecked, setLastChecked] = useState('—')
  const [lookupTrigger, setLookupTrigger] = useState(0)

  const latestRequestIdRef = useRef(0)

  const refresh = useCallback(() => {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      latestRequestIdRef.current += 1
      setIsLoading(false)
      setError('You appear to be offline. Reconnect to the internet and retry.')
      setLastChecked(formatTimestamp(new Date()))
      return
    }

    setError(null)
    setIsLoading(true)
    setLookupTrigger((count) => count + 1)
  }, [])

  useEffect(() => {
    if (!isOnline) {
      return undefined
    }

    const requestId = ++latestRequestIdRef.current
    const controller = new AbortController()

    getNetworkInfo({ signal: controller.signal })
      .then((result) => {
        if (controller.signal.aborted || requestId !== latestRequestIdRef.current) {
          return
        }
        setData(result)
        setError(null)
        setLastChecked(formatTimestamp(new Date()))
        setIsLoading(false)
      })
      .catch((err) => {
        if (
          err?.name === 'AbortError' ||
          controller.signal.aborted ||
          requestId !== latestRequestIdRef.current
        ) {
          return
        }
        setError(err?.message || 'Failed to fetch network diagnostics.')
        setLastChecked(formatTimestamp(new Date()))
        setIsLoading(false)
      })

    return () => {
      controller.abort()
    }
  }, [isOnline, lookupTrigger])

  useEffect(() => {
    function handleOnline() {
      refresh()
    }

    function handleOffline() {
      latestRequestIdRef.current += 1
      setIsLoading(false)
      setError('Internet connection lost. Waiting to reconnect.')
      setLastChecked(formatTimestamp(new Date()))
    }

    window.addEventListener('online', handleOnline)
    window.addEventListener('offline', handleOffline)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener('offline', handleOffline)
    }
  }, [refresh])

  return {
    data,
    isLoading: isOnline ? isLoading : false,
    error: isOnline
      ? error
      : error || 'Internet connection lost. Waiting to reconnect.',
    lastChecked,
    isOnline,
    refresh,
  }
}
