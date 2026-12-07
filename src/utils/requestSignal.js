/**
 * Returns a high-resolution monotonic timestamp in milliseconds when available.
 */
export function getNow() {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now()
  }
  return Date.now()
}

/**
 * Creates a combined AbortSignal driven by both an optional external AbortSignal
 * and a timeout timer, returning cleanup and timeout-detection helpers.
 */
export function createRequestSignal(
  externalSignal,
  timeoutMs,
  timeoutMessage = 'Request timed out',
) {
  const controller = new AbortController()
  let timedOut = false

  const timeoutId = setTimeout(() => {
    timedOut = true
    controller.abort(new DOMException(timeoutMessage, 'TimeoutError'))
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
