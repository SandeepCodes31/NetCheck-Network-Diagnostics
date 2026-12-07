const DEFAULT_CHECK_TIMEOUT_MS = 8000

function getNow() {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now()
  }
  return Date.now()
}

function formatTimestamp(date) {
  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

function createRequestSignal(externalSignal, timeoutMs) {
  const controller = new AbortController()
  let timedOut = false

  const timeoutId = setTimeout(() => {
    timedOut = true
    controller.abort(new DOMException('Website check timed out', 'TimeoutError'))
  }, timeoutMs)

  function handleExternalAbort() {
    controller.abort(externalSignal?.reason)
  }

  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort(externalSignal.reason)
    } else {
      externalSignal.addEventListener('abort', handleExternalAbort, { once: true })
    }
  }

  return {
    signal: controller.signal,
    didTimeOut: () => timedOut,
    cleanup() {
      clearTimeout(timeoutId)
      if (externalSignal) {
        externalSignal.removeEventListener('abort', handleExternalAbort)
      }
    },
  }
}

async function runSingleFetch(url, mode, externalSignal, timeoutMs) {
  const { signal, didTimeOut, cleanup } = createRequestSignal(
    externalSignal,
    timeoutMs,
  )
  const start = getNow()

  try {
    const response = await fetch(url, {
      method: 'GET',
      mode,
      cache: 'no-store',
      signal,
    })
    const responseTimeMs = Math.max(1, Math.round(getNow() - start))
    return { response, responseTimeMs }
  } catch (error) {
    if (externalSignal?.aborted) {
      throw error
    }
    if (didTimeOut() || error?.name === 'TimeoutError') {
      const timeoutErr = new Error(`Timed out after ${timeoutMs / 1000}s`)
      timeoutErr.isTimeout = true
      throw timeoutErr
    }
    throw error
  } finally {
    cleanup()
  }
}

/**
 * Checks website connectivity from the browser in two honest phases:
 * 1) CORS fetch to read exact HTTP status codes when allowed.
 * 2) If CORS blocks reading the response, a no-cors probe to distinguish
 *    a reachable server (opaque response) from an unreachable host/timeout.
 */
export async function checkWebsiteConnectivity(
  normalizedUrl,
  { signal, timeoutMs = DEFAULT_CHECK_TIMEOUT_MS } = {},
) {
  try {
    const { response, responseTimeMs } = await runSingleFetch(
      normalizedUrl,
      'cors',
      signal,
      timeoutMs,
    )

    const httpStatus = response.status
    const isSuccess = httpStatus >= 200 && httpStatus < 400
    const statusLabel = response.statusText
      ? `${httpStatus} ${response.statusText}`
      : String(httpStatus)

    return {
      url: normalizedUrl,
      state: isSuccess ? 'reachable' : 'http-error',
      tone: isSuccess ? 'ok' : httpStatus >= 500 ? 'err' : 'warn',
      resultLabel: isSuccess ? 'Reachable' : 'HTTP Error',
      httpStatus,
      statusLabel,
      corsRestricted: false,
      responseTimeMs,
      checkedAt: formatTimestamp(new Date()),
      note: 'Verified via CORS-enabled HTTP response.',
    }
  } catch (corsError) {
    if (signal?.aborted || corsError?.name === 'AbortError') {
      throw corsError
    }

    if (corsError?.isTimeout) {
      return {
        url: normalizedUrl,
        state: 'timeout',
        tone: 'warn',
        resultLabel: 'Timed Out',
        httpStatus: null,
        statusLabel: 'Timeout',
        corsRestricted: false,
        responseTimeMs: timeoutMs,
        checkedAt: formatTimestamp(new Date()),
        note: `No response received within ${timeoutMs / 1000}s.`,
      }
    }

    // Attempt no-cors probe to distinguish CORS restriction from connection failure
    try {
      const { responseTimeMs } = await runSingleFetch(
        normalizedUrl,
        'no-cors',
        signal,
        timeoutMs,
      )

      return {
        url: normalizedUrl,
        state: 'cors-restricted',
        tone: 'info',
        resultLabel: 'Reachable (CORS Restricted)',
        httpStatus: null,
        statusLabel: 'Hidden by CORS',
        corsRestricted: true,
        responseTimeMs,
        checkedAt: formatTimestamp(new Date()),
        note: 'Server responded to the browser, but CORS policy prevents reading its HTTP status code.',
      }
    } catch (probeError) {
      if (signal?.aborted || probeError?.name === 'AbortError') {
        throw probeError
      }

      if (probeError?.isTimeout) {
        return {
          url: normalizedUrl,
          state: 'timeout',
          tone: 'warn',
          resultLabel: 'Timed Out',
          httpStatus: null,
          statusLabel: 'Timeout',
          corsRestricted: false,
          responseTimeMs: timeoutMs,
          checkedAt: formatTimestamp(new Date()),
          note: `No response received within ${timeoutMs / 1000}s.`,
        }
      }

      const isMixedContent =
        typeof window !== 'undefined' &&
        window.location?.protocol === 'https:' &&
        normalizedUrl.startsWith('http://')

      return {
        url: normalizedUrl,
        state: 'failed',
        tone: 'err',
        resultLabel: 'Request Failed',
        httpStatus: null,
        statusLabel: 'Failed',
        corsRestricted: false,
        responseTimeMs: null,
        checkedAt: formatTimestamp(new Date()),
        note: isMixedContent
          ? 'Blocked or unreachable (HTTPS pages block http:// mixed-content requests).'
          : 'Browser request failed (DNS/TLS error, refused connection, or blocker). This does not prove the website is globally offline.',
      }
    }
  }
}
