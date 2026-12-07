import { useCallback, useEffect, useRef, useState } from 'react'
import { checkWebsiteConnectivity } from '../services/websiteCheckerService'
import { normalizeAndValidateWebsiteUrl } from '../utils/urlUtils'
import { useOnlineStatus } from './useOnlineStatus'

export function useWebsiteChecker() {
  const isOnline = useOnlineStatus()

  const [urlInput, setUrlInput] = useState('')
  const [validationError, setValidationError] = useState(null)
  const [entries, setEntries] = useState([])

  const controllersRef = useRef(new Map())

  const updateUrlInput = useCallback((value) => {
    setUrlInput(value)
    setValidationError(null)
  }, [])

  const runProbeForUrl = useCallback(async (normalizedUrl) => {
    if (controllersRef.current.has(normalizedUrl)) {
      return false
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setEntries((prev) => {
        const offlineEntry = {
          url: normalizedUrl,
          isChecking: false,
          state: 'failed',
          tone: 'err',
          resultLabel: 'Browser Offline',
          httpStatus: null,
          statusLabel: 'Offline',
          corsRestricted: false,
          responseTimeMs: null,
          checkedAt: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          }),
          note: 'Cannot probe website while the browser reports an offline state.',
        }
        const others = prev.filter((item) => item.url !== normalizedUrl)
        return [offlineEntry, ...others]
      })
      return false
    }

    const controller = new AbortController()
    controllersRef.current.set(normalizedUrl, controller)

    setEntries((prev) => {
      const existing = prev.find((item) => item.url === normalizedUrl)
      const pendingEntry = {
        url: normalizedUrl,
        isChecking: true,
        state: 'checking',
        tone: 'info',
        resultLabel: 'Checking…',
        httpStatus: existing?.httpStatus ?? null,
        statusLabel: 'Probing…',
        corsRestricted: false,
        responseTimeMs: existing?.responseTimeMs ?? null,
        checkedAt: existing?.checkedAt ?? '—',
        note: 'Sending HTTP connectivity probe…',
      }
      if (existing) {
        return prev.map((item) => (item.url === normalizedUrl ? pendingEntry : item))
      }
      return [pendingEntry, ...prev]
    })

    try {
      const result = await checkWebsiteConnectivity(normalizedUrl, {
        signal: controller.signal,
      })
      if (controller.signal.aborted) return false

      setEntries((prev) =>
        prev.map((item) =>
          item.url === normalizedUrl ? { ...result, isChecking: false } : item,
        ),
      )
      return true
    } catch (error) {
      if (error?.name === 'AbortError' || controller.signal.aborted) {
        return false
      }
      setEntries((prev) =>
        prev.map((item) =>
          item.url === normalizedUrl
            ? {
                url: normalizedUrl,
                isChecking: false,
                state: 'failed',
                tone: 'err',
                resultLabel: 'Request Failed',
                httpStatus: null,
                statusLabel: 'Failed',
                corsRestricted: false,
                responseTimeMs: null,
                checkedAt: new Date().toLocaleTimeString([], {
                  hour: '2-digit',
                  minute: '2-digit',
                  second: '2-digit',
                }),
                note: error?.message || 'Unexpected error during website probe.',
              }
            : item,
        ),
      )
      return false
    } finally {
      if (controllersRef.current.get(normalizedUrl) === controller) {
        controllersRef.current.delete(normalizedUrl)
      }
    }
  }, [])

  const submitUrl = useCallback(
    async (overrideUrl) => {
      const raw = overrideUrl !== undefined ? overrideUrl : urlInput
      const validation = normalizeAndValidateWebsiteUrl(raw)

      if (!validation.valid) {
        setValidationError(validation.error)
        return false
      }

      setValidationError(null)
      setUrlInput('')
      await runProbeForUrl(validation.url)
      return true
    },
    [urlInput, runProbeForUrl],
  )

  const recheckUrl = useCallback(
    (normalizedUrl) => {
      runProbeForUrl(normalizedUrl)
    },
    [runProbeForUrl],
  )

  const removeEntry = useCallback((normalizedUrl) => {
    const active = controllersRef.current.get(normalizedUrl)
    if (active) {
      active.abort()
      controllersRef.current.delete(normalizedUrl)
    }
    setEntries((prev) => prev.filter((item) => item.url !== normalizedUrl))
  }, [])

  const clearEntries = useCallback(() => {
    for (const controller of controllersRef.current.values()) {
      controller.abort()
    }
    controllersRef.current.clear()
    setEntries([])
  }, [])

  useEffect(() => {
    const activeControllers = controllersRef.current
    return () => {
      for (const controller of activeControllers.values()) {
        controller.abort()
      }
      activeControllers.clear()
    }
  }, [])

  return {
    urlInput,
    updateUrlInput,
    validationError,
    entries,
    isOnline,
    submitUrl,
    recheckUrl,
    removeEntry,
    clearEntries,
  }
}
