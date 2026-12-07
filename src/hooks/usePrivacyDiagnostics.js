import { useCallback, useEffect, useRef, useState } from 'react'
import { probeDohResolvers } from '../services/dnsService'
import { getBrowserPrivacySnapshot } from '../utils/privacyInfo'
import { useOnlineStatus } from './useOnlineStatus'

export function usePrivacyDiagnostics() {
  const isOnline = useOnlineStatus()

  const [browserPrivacy, setBrowserPrivacy] = useState(() =>
    getBrowserPrivacySnapshot(),
  )
  const [dnsProbe, setDnsProbe] = useState(null)
  const [dnsStatus, setDnsStatus] = useState(() =>
    typeof navigator !== 'undefined' && !navigator.onLine ? 'error' : 'testing',
  )
  const [dnsError, setDnsError] = useState(() =>
    typeof navigator !== 'undefined' && !navigator.onLine
      ? 'Offline — cannot probe DNS-over-HTTPS resolvers.'
      : null,
  )
  const [testTrigger, setTestTrigger] = useState(0)

  const activeControllerRef = useRef(null)
  const latestRequestIdRef = useRef(0)

  const refreshBrowserPrivacy = useCallback(() => {
    setBrowserPrivacy(getBrowserPrivacySnapshot())
  }, [])

  const runResolverCheck = useCallback(() => {
    setBrowserPrivacy(getBrowserPrivacySnapshot())

    if (activeControllerRef.current) {
      return
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      latestRequestIdRef.current += 1
      setDnsStatus('error')
      setDnsError('Offline — cannot probe DNS-over-HTTPS resolvers.')
      return
    }

    setDnsStatus('testing')
    setDnsError(null)
    setTestTrigger((count) => count + 1)
  }, [])

  useEffect(() => {
    if (!isOnline) {
      return undefined
    }

    const requestId = ++latestRequestIdRef.current
    const controller = new AbortController()
    activeControllerRef.current = controller

    probeDohResolvers({ signal: controller.signal })
      .then((result) => {
        if (controller.signal.aborted || requestId !== latestRequestIdRef.current) {
          return
        }
        if (activeControllerRef.current === controller) {
          activeControllerRef.current = null
        }
        setDnsProbe(result)
        setDnsStatus('success')
        setDnsError(null)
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
        setDnsStatus('error')
        setDnsError(err?.message || 'DNS-over-HTTPS resolver check failed.')
      })

    return () => {
      if (activeControllerRef.current === controller) {
        activeControllerRef.current = null
      }
      controller.abort()
    }
  }, [isOnline, testTrigger])

  const effectiveDnsStatus = isOnline ? dnsStatus : 'error'
  const effectiveDnsError = isOnline
    ? dnsError
    : dnsError || 'Offline — cannot probe DNS-over-HTTPS resolvers.'

  return {
    browserPrivacy,
    dnsProbe,
    dnsStatus: effectiveDnsStatus,
    isTestingDns: effectiveDnsStatus === 'testing',
    dnsError: effectiveDnsError,
    isOnline,
    refreshBrowserPrivacy,
    runResolverCheck,
  }
}
