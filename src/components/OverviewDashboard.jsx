import CopyButton from './CopyButton'
import {
  AlertIcon,
  ChevronRightIcon,
  RefreshIcon,
} from './Icons'
import InfoHint from './InfoHint'
import SkeletonText from './SkeletonText'

function formatCompactLocation(networkInfo) {
  if (!networkInfo) return null
  const cityRegion = [networkInfo.city, networkInfo.region].filter(Boolean).join(', ')
  if (cityRegion && networkInfo.countryCode) {
    return `${cityRegion} (${networkInfo.countryCode})`
  }
  return cityRegion || networkInfo.country || null
}

function OverviewDashboard({
  networkInfo,
  isNetworkLoading,
  networkError,
  isOnline,
  latency,
  connection,
  speedTest,
  qualityAnalysis,
  history,
  liveMonitor,
  privacy,
  deviceInfo,
  onRefreshAll,
  onNavigate,
}) {
  const locationText = formatCompactLocation(networkInfo)
  const { results: speedResults } = speedTest
  const { browserPrivacy } = privacy

  let latencyText = 'Unavailable'
  let latencyTone = 'neutral'
  let latencyMeta = 'HTTP round-trip time'

  if (!isOnline) {
    latencyText = 'Offline'
    latencyTone = 'err'
    latencyMeta = 'Reconnect to probe HTTP latency'
  } else if (latency.isTesting) {
    latencyText = null
    latencyTone = 'info'
    latencyMeta = 'Probing HTTPS endpoint…'
  } else if (latency.status === 'error') {
    latencyText = 'Failed'
    latencyTone = 'err'
    latencyMeta = latency.error || 'HTTP latency probe failed'
  } else if (latency.result) {
    latencyText = `${latency.result.latencyMs} ms`
    latencyTone = latency.result.tone
    latencyMeta = `${latency.result.category} · via ${latency.result.endpoint}`
  }

  return (
    <div className="view-stack">
      {networkError && !isNetworkLoading ? (
        <div className="alert-strip" data-tone="err" role="alert">
          <div className="alert-strip-content">
            <AlertIcon size={17} />
            <div>
              <p className="alert-strip-title">Network lookup error</p>
              <p className="alert-strip-text">
                {networkError}
                {networkInfo ? ' Showing last retrieved values.' : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            className="btn"
            onClick={onRefreshAll}
            disabled={isNetworkLoading || latency.isTesting}
          >
            Retry Lookup
          </button>
        </div>
      ) : null}

      {/* Compact 6-metric summary surface */}
      <section className="panel-card panel-card-flush" aria-labelledby="overview-summary-heading">
        <div className="panel-section-bar">
          <div>
            <h2 id="overview-summary-heading" className="panel-card-title">
              Network Summary
            </h2>
            <p className="panel-card-caption">
              {networkInfo?.source
                ? `Active telemetry resolved via ${networkInfo.source}`
                : 'Core external network and interface telemetry'}
            </p>
          </div>
          <button
            type="button"
            className="link-action"
            onClick={() => onNavigate('geolocation')}
          >
            <span>IP &amp; Map Details</span>
            <ChevronRightIcon size={14} />
          </button>
        </div>

        <div className="summary-matrix">
          <div className="summary-cell">
            <div className="summary-cell-top">
              <span className="summary-label">Public IP</span>
              {networkInfo?.ip && !isNetworkLoading ? (
                <CopyButton value={networkInfo.ip} label="Public IP Address" />
              ) : null}
            </div>
            <div className="summary-value mono">
              {isNetworkLoading ? (
                <SkeletonText width="72%" height="1.35rem" />
              ) : (
                networkInfo?.ip || (!isOnline ? 'Offline' : 'Unavailable')
              )}
            </div>
            <p className="summary-meta">
              {networkInfo?.source ? `Source: ${networkInfo.source}` : 'External WAN address'}
            </p>
          </div>

          <div className="summary-cell">
            <div className="summary-cell-top">
              <span className="summary-label">ISP Provider</span>
              {networkInfo?.asn ? (
                <span className="status-pill mono" data-tone="info">
                  {networkInfo.asn}
                </span>
              ) : null}
            </div>
            <div className="summary-value">
              {isNetworkLoading ? (
                <SkeletonText width="78%" height="1.35rem" />
              ) : (
                networkInfo?.isp || (!isOnline ? 'Offline' : 'Unavailable')
              )}
            </div>
            <p className="summary-meta">Registered network operator</p>
          </div>

          <div className="summary-cell">
            <div className="summary-cell-top">
              <span className="summary-label">Approximate Location</span>
              <InfoHint
                label="Approximate Location"
                text="Derived from ISP IP routing databases (city/region accuracy), not device GPS."
              />
            </div>
            <div className="summary-value">
              {isNetworkLoading ? (
                <SkeletonText width="68%" height="1.35rem" />
              ) : (
                locationText || (!isOnline ? 'Offline' : 'Unavailable')
              )}
            </div>
            <p className="summary-meta">
              {networkInfo?.timezone ? `IP TZ: ${networkInfo.timezone}` : 'IP-derived region'}
            </p>
          </div>

          <div className="summary-cell">
            <div className="summary-cell-top">
              <span className="summary-label">IP Version</span>
              {networkInfo?.ipVersion && networkInfo.ipVersion !== 'Unknown' ? (
                <span className="status-pill" data-tone="ok">
                  Active
                </span>
              ) : null}
            </div>
            <div className="summary-value mono">
              {isNetworkLoading ? (
                <SkeletonText width="45%" height="1.35rem" />
              ) : (
                networkInfo?.ipVersion || 'Unavailable'
              )}
            </div>
            <p className="summary-meta">Primary outbound address family</p>
          </div>

          <div className="summary-cell">
            <div className="summary-cell-top">
              <span className="summary-label">Effective Connection</span>
              <InfoHint
                label="Effective Connection Type"
                text="Browser bandwidth classification from navigator.connection (Chromium only)."
              />
            </div>
            <div className="summary-value mono">
              {connection.supported ? connection.effectiveType : 'Not supported'}
            </div>
            <p className="summary-meta">
              {connection.supported
                ? `Downlink ${connection.downlink} · RTT ${connection.rtt}`
                : 'Network Information API unavailable'}
            </p>
          </div>

          <div className="summary-cell">
            <div className="summary-cell-top">
              <span className="summary-label">
                HTTP Latency
                <InfoHint
                  label="HTTP Latency"
                  text="Uncached HTTPS fetch round-trip timing. Includes TLS overhead and differs from ICMP ping."
                />
              </span>
              <button
                type="button"
                className="compact-action-btn"
                onClick={latency.runTest}
                disabled={!isOnline || latency.isTesting}
              >
                <RefreshIcon
                  size={12}
                  className={latency.isTesting ? 'icon-spin' : ''}
                />
                <span>{latency.isTesting ? 'Testing' : 'Probe'}</span>
              </button>
            </div>
            <div className="summary-value mono">
              {latencyText === null ? (
                <SkeletonText width="48%" height="1.35rem" />
              ) : (
                <span className="inline-metric-badge">
                  <span>{latencyText}</span>
                  <span className="status-pill" data-tone={latencyTone}>
                    {latency.result?.category || (isOnline ? latencyTone : 'Offline')}
                  </span>
                </span>
              )}
            </div>
            <p className="summary-meta">{latencyMeta}</p>
          </div>
        </div>
      </section>

      {/* Two-column operational workbench */}
      <div className="two-col-grid">
        {/* Performance & Quality Summary */}
        <section className="panel-card" aria-labelledby="overview-perf-heading">
          <div className="panel-card-header">
            <div>
              <h2 id="overview-perf-heading" className="panel-card-title">
                Performance &amp; Quality Snapshot
              </h2>
              <p className="panel-card-caption">
                Latest throughput, jitter, and weighted quality index
              </p>
            </div>
            <span className="status-pill" data-tone={qualityAnalysis.classification.tone}>
              {qualityAnalysis.score} / 100 · {qualityAnalysis.classification.label}
            </span>
          </div>

          <dl className="kv-list">
            <div className="kv-row">
              <dt>Download Speed</dt>
              <dd className="mono">
                {typeof speedResults.downloadMbps === 'number'
                  ? `${speedResults.downloadMbps} Mbps`
                  : 'Not measured'}
              </dd>
            </div>
            <div className="kv-row">
              <dt>Upload Speed</dt>
              <dd className="mono">
                {typeof speedResults.uploadMbps === 'number'
                  ? `${speedResults.uploadMbps} Mbps`
                  : 'Not measured'}
              </dd>
            </div>
            <div className="kv-row">
              <dt>Jitter (Latency Variation)</dt>
              <dd className="mono">
                {typeof speedResults.jitterMs === 'number'
                  ? `${speedResults.jitterMs} ms`
                  : 'Not measured'}
              </dd>
            </div>
            <div className="kv-row">
              <dt>Quality Metrics Coverage</dt>
              <dd className="mono">
                {qualityAnalysis.measuredCount}/{qualityAnalysis.totalMetrics} metrics (
                {qualityAnalysis.coveragePercent}%)
              </dd>
            </div>
            <div className="kv-row">
              <dt>Saved Local Sessions</dt>
              <dd className="mono">{history.records.length} recorded</dd>
            </div>
          </dl>

          <div className="panel-footer-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onNavigate('speed-test')}
            >
              <span>
                {typeof speedResults.downloadMbps === 'number'
                  ? 'Open Speed Test'
                  : 'Run Speed Test'}
              </span>
              <ChevronRightIcon size={14} />
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => onNavigate('quality')}
            >
              Quality Breakdown
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => onNavigate('history')}
            >
              History
            </button>
          </div>
        </section>

        {/* Link, Security & Runtime Summary */}
        <section className="panel-card" aria-labelledby="overview-env-heading">
          <div className="panel-card-header">
            <div>
              <h2 id="overview-env-heading" className="panel-card-title">
                Monitoring &amp; Security Posture
              </h2>
              <p className="panel-card-caption">
                Session monitor, browser security context, and runtime profile
              </p>
            </div>
            <span
              className="status-pill"
              data-tone={liveMonitor.isMonitoring ? 'ok' : 'neutral'}
            >
              {liveMonitor.isMonitoring ? 'Monitor Active' : 'Monitor Paused'}
            </span>
          </div>

          <dl className="kv-list">
            <div className="kv-row">
              <dt>Transport Security</dt>
              <dd className="mono">{browserPrivacy.transportLabel}</dd>
            </div>
            <div className="kv-row">
              <dt>Secure Context</dt>
              <dd className="mono">{browserPrivacy.secureContextLabel}</dd>
            </div>
            <div className="kv-row">
              <dt>DoH Resolvers</dt>
              <dd className="mono">
                {privacy.isTestingDns
                  ? 'Probing…'
                  : privacy.dnsProbe
                    ? `${privacy.dnsProbe.reachableCount}/${privacy.dnsProbe.resolvers.length} Reachable`
                    : privacy.dnsError || 'Unavailable'}
              </dd>
            </div>
            <div className="kv-row">
              <dt>Browser &amp; OS</dt>
              <dd>
                {deviceInfo.browser} · {deviceInfo.os}
              </dd>
            </div>
            <div className="kv-row">
              <dt>Client Timezone</dt>
              <dd className="mono">{deviceInfo.timezone}</dd>
            </div>
          </dl>

          <div className="panel-footer-actions">
            <button
              type="button"
              className="btn"
              onClick={() => onNavigate('dns')}
            >
              DNS Analyzer
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => onNavigate('website-checker')}
            >
              Website Checker
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => onNavigate('privacy')}
            >
              Privacy Audit Scope
            </button>
          </div>
        </section>
      </div>
    </div>
  )
}

export default OverviewDashboard
