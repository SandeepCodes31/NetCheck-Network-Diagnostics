import CopyButton from './CopyButton'
import SkeletonText from './SkeletonText'

function readCapabilityMatrix(connection, privacy) {
  const canClipboard =
    typeof navigator !== 'undefined' &&
    typeof navigator.clipboard?.writeText === 'function'
  const canStorage = (() => {
    try {
      return typeof window !== 'undefined' && Boolean(window.localStorage)
    } catch {
      return false
    }
  })()

  return [
    {
      name: 'Network Information API (navigator.connection)',
      supported: Boolean(connection?.supported),
      detail: connection?.supported
        ? `Type: ${connection.effectiveType} · Downlink: ${connection.downlink} · RTT: ${connection.rtt}`
        : 'Not supported in this browser',
    },
    {
      name: 'Web Crypto API (crypto.subtle)',
      supported: Boolean(privacy?.browserPrivacy?.webCryptoAvailable),
      detail: privacy?.browserPrivacy?.webCryptoAvailable
        ? 'SubtleCrypto cryptographic primitives active'
        : 'Unavailable in non-secure context',
    },
    {
      name: 'Clipboard API (navigator.clipboard)',
      supported: canClipboard,
      detail: canClipboard ? 'Async writeText supported' : 'Restricted or unsupported',
    },
    {
      name: 'Web Storage (localStorage)',
      supported: canStorage,
      detail: canStorage ? 'Local session history & theme enabled' : 'Storage blocked',
    },
    {
      name: 'WebRTC Interface (RTCPeerConnection)',
      supported: Boolean(privacy?.browserPrivacy?.webrtcAvailable),
      detail: privacy?.browserPrivacy?.webrtcAvailable
        ? 'WebRTC interface exposed by browser'
        : 'Disabled or unavailable',
    },
    {
      name: 'Client Hints (navigator.userAgentData)',
      supported:
        typeof navigator !== 'undefined' && Boolean(navigator.userAgentData),
      detail:
        typeof navigator !== 'undefined' && navigator.userAgentData
          ? 'Structured platform & brand hints available'
          : 'Falls back to legacy User-Agent string',
    },
  ]
}

function DeviceInformation({
  device = {},
  connection,
  privacy,
  isLoading = false,
  fallbackValue = 'Unavailable',
}) {
  const envRows = [
    {
      id: 'browser',
      label: 'Browser',
      value: device?.browser || fallbackValue,
      mono: false,
      copyable: false,
    },
    {
      id: 'os',
      label: 'Operating System',
      value: device?.os || fallbackValue,
      mono: false,
      copyable: false,
    },
    {
      id: 'timezone',
      label: 'Timezone',
      value: device?.timezone || fallbackValue,
      mono: true,
      copyable: true,
    },
    {
      id: 'user-agent',
      label: 'User-Agent',
      value: device?.userAgent || fallbackValue,
      mono: true,
      copyable: true,
    },
  ]

  const capabilities = readCapabilityMatrix(connection, privacy)

  return (
    <div className="two-col-grid">
      <section className="panel-card panel-card-flush" aria-labelledby="device-section-heading">
        <div className="panel-section-bar">
          <h2 id="device-section-heading" className="panel-card-title">
            Client Runtime Environment
          </h2>
          <span className="status-pill" data-tone="neutral">
            Navigator &amp; Intl
          </span>
        </div>

        <div tabIndex={0} role="region" aria-labelledby="device-section-heading" className="table-scroll">
          <table className="data-table data-table-kv">
            <caption className="visually-hidden">Client device and browser metadata</caption>
            <tbody>
              {envRows.map((row) => (
                <tr key={row.id}>
                  <th scope="row">{row.label}</th>
                  <td>
                    <div className="table-cell-inline">
                      <span className={`${row.mono ? 'mono' : ''} cell-wrap`.trim()}>
                        {isLoading ? (
                          <SkeletonText width="12rem" height="1rem" />
                        ) : (
                          row.value
                        )}
                      </span>
                      {row.copyable && !isLoading && row.value !== fallbackValue ? (
                        <CopyButton value={row.value} label={row.label} />
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel-card panel-card-flush" aria-labelledby="device-capabilities-heading">
        <div className="panel-section-bar">
          <h2 id="device-capabilities-heading" className="panel-card-title">
            Browser Capabilities
          </h2>
          <span className="status-pill" data-tone="neutral">
            Feature Detection
          </span>
        </div>

        <div tabIndex={0} role="region" aria-labelledby="device-capabilities-heading" className="table-scroll">
          <table className="data-table">
            <caption className="visually-hidden">Browser API support matrix</caption>
            <thead>
              <tr>
                <th scope="col">API / Feature</th>
                <th scope="col">Support</th>
                <th scope="col">Details</th>
              </tr>
            </thead>
            <tbody>
              {capabilities.map((cap) => (
                <tr key={cap.name}>
                  <th scope="row">{cap.name}</th>
                  <td>
                    <span
                      className="status-pill"
                      data-tone={cap.supported ? 'ok' : 'neutral'}
                    >
                      {cap.supported ? 'Supported' : 'Unsupported'}
                    </span>
                  </td>
                  <td className="text-muted">{cap.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

export default DeviceInformation
