const NOT_SUPPORTED = 'Not supported'

/**
 * Returns the browser's NetworkInformation object if supported, otherwise null.
 */
export function getNetworkConnectionApi() {
  if (typeof navigator === 'undefined') return null
  return (
    navigator.connection ||
    navigator.mozConnection ||
    navigator.webkitConnection ||
    null
  )
}

/**
 * Reads live Network Information API metrics with strict "Not supported"
 * fallbacks for unsupported browsers or omitted properties.
 */
export function getConnectionDetails() {
  const connection = getNetworkConnectionApi()

  if (!connection) {
    return {
      supported: false,
      effectiveType: NOT_SUPPORTED,
      downlink: NOT_SUPPORTED,
      rtt: NOT_SUPPORTED,
      saveData: NOT_SUPPORTED,
    }
  }

  const effectiveType =
    typeof connection.effectiveType === 'string' && connection.effectiveType.trim()
      ? connection.effectiveType.toUpperCase()
      : NOT_SUPPORTED

  const downlink =
    typeof connection.downlink === 'number' && Number.isFinite(connection.downlink)
      ? `${connection.downlink} Mbps`
      : NOT_SUPPORTED

  const rtt =
    typeof connection.rtt === 'number' && Number.isFinite(connection.rtt)
      ? `${connection.rtt} ms`
      : NOT_SUPPORTED

  const saveData =
    typeof connection.saveData === 'boolean'
      ? connection.saveData
        ? 'Enabled'
        : 'Disabled'
      : NOT_SUPPORTED

  return {
    supported: true,
    effectiveType,
    downlink,
    rtt,
    saveData,
  }
}
