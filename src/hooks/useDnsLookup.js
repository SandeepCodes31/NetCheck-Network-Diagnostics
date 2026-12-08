import { useCallback, useEffect, useRef, useState } from 'react'
import { lookupAllDnsRecords, lookupDnsRecord } from '../services/dnsService'
import { normalizeAndValidateDomain } from '../utils/dnsUtils'
import { useOnlineStatus } from './useOnlineStatus'

export function useDnsLookup() {
  const isOnline = useOnlineStatus()

  const [domainInput, setDomainInput] = useState('')
  const [providerId, setProviderId] = useState('auto')
  const [validationError, setValidationError] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [activeType, setActiveType] = useState(null)
  const [result, setResult] = useState(null)
  const [apiError, setApiError] = useState(null)

  const controllerRef = useRef(null)
  const latestRequestIdRef = useRef(0)

  const updateDomainInput = useCallback((nextValue) => {
    setDomainInput(nextValue)
    setValidationError(null)
  }, [])

  const runLookup = useCallback(
    async (recordType = 'ALL', overrideInput) => {
      const targetRaw = overrideInput !== undefined ? overrideInput : domainInput
      const validation = normalizeAndValidateDomain(targetRaw)

      if (!validation.valid) {
        setValidationError(validation.error)
        return false
      }

      setValidationError(null)
      setDomainInput(validation.domain)

      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setApiError('You appear to be offline. Reconnect to perform DNS lookups.')
        return false
      }

      if (controllerRef.current) {
        controllerRef.current.abort()
      }

      const requestId = ++latestRequestIdRef.current
      const controller = new AbortController()
      controllerRef.current = controller

      setIsLoading(true)
      setActiveType(recordType)
      setApiError(null)

      try {
        const lookupResult =
          recordType === 'ALL'
            ? await lookupAllDnsRecords(validation.domain, {
                signal: controller.signal,
                providerId,
              })
            : await lookupDnsRecord(validation.domain, recordType, {
                signal: controller.signal,
                providerId,
              })

        if (
          controller.signal.aborted ||
          requestId !== latestRequestIdRef.current
        ) {
          return false
        }

        setResult(lookupResult)
        setIsLoading(false)
        return true
      } catch (err) {
        if (
          err?.name === 'AbortError' ||
          controller.signal.aborted ||
          requestId !== latestRequestIdRef.current
        ) {
          return false
        }
        setApiError(err?.message || 'DNS lookup failed.')
        setIsLoading(false)
        return false
      }
    },
    [domainInput, providerId],
  )

  useEffect(() => {
    return () => {
      if (controllerRef.current) {
        controllerRef.current.abort()
      }
    }
  }, [])

  return {
    domainInput,
    updateDomainInput,
    providerId,
    setProviderId,
    validationError,
    isLoading,
    activeType,
    result,
    apiError,
    isOnline,
    runLookup,
  }
}
