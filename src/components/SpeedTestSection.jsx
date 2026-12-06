import { ActivityIcon, AlertIcon, RefreshIcon } from './Icons'
import SpeedometerGauge from './SpeedometerGauge'

function getPhaseSummary(phase, results, isOnline) {
  if (!isOnline) {
    return 'Offline — connect to the internet to run a speed test'
  }
  switch (phase) {
    case 'latency':
      return 'Step 1/3: Measuring HTTP latency and jitter…'
    case 'download':
      return 'Step 2/3: Measuring download throughput…'
    case 'upload':
      return 'Step 3/3: Measuring upload throughput…'
    case 'complete':
      return results.testedAt
        ? `Speed test complete • Last run at ${results.testedAt}`
        : 'Speed test complete'
    case 'cancelled':
      return 'Speed test cancelled by user'
    case 'error':
      return 'Speed test interrupted — see error details below'
    default:
      return 'Run a real HTTP download, upload, latency, and jitter test'
  }
}

function SpeedTestSection({ speedTest }) {
  const {
    phase,
    progress,
    results,
    error,
    isRunning,
    isOnline,
    startTest,
    cancelTest,
  } = speedTest

  const hasPreviousAttempt =
    phase === 'complete' || phase === 'cancelled' || phase === 'error'
  const primaryButtonLabel = hasPreviousAttempt ? 'Retest' : 'Start Test'

  const latencyDisplay =
    typeof results.latencyMs === 'number' ? `${results.latencyMs} ms` : '—'
  const jitterDisplay =
    typeof results.jitterMs === 'number' ? `${results.jitterMs} ms` : '—'

  return (
    <section className="section-block" aria-labelledby="speed-test-heading">
      <div className="section-header">
        <h2 id="speed-test-heading" className="section-title">
          Internet Speed Test
        </h2>
        <span className="section-note">Endpoint: {results.endpoint}</span>
      </div>

      <div className="speedtest-panel">
        <div className="speedtest-toolbar">
          <div className="speedtest-status-copy" role="status" aria-live="polite">
            <p className="speedtest-status-title">
              {getPhaseSummary(phase, results, isOnline)}
            </p>
            <p className="speedtest-status-meta">
              {isRunning
                ? `Progress: ${progress}%`
                : 'Sequential HTTP probes (no simulated values)'}
            </p>
          </div>

          <div className="speedtest-actions">
            {isRunning ? (
              <button
                type="button"
                className="btn btn-cancel"
                onClick={cancelTest}
              >
                Cancel Test
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                onClick={startTest}
                disabled={!isOnline}
              >
                <RefreshIcon size={16} />
                <span>{primaryButtonLabel}</span>
              </button>
            )}
          </div>
        </div>

        {isRunning || phase === 'complete' ? (
          <div className="speedtest-progress-wrap">
            <progress
              className="speedtest-progress"
              value={progress}
              max={100}
              aria-label="Internet speed test progress"
            />
            <span className="speedtest-progress-pct mono">{progress}%</span>
          </div>
        ) : null}

        {phase === 'error' && error ? (
          <div className="error-banner" role="alert">
            <div className="error-banner-content">
              <span className="error-banner-icon">
                <AlertIcon size={18} />
              </span>
              <div>
                <p className="error-banner-title">Speed test error</p>
                <p className="error-banner-message">{error}</p>
              </div>
            </div>
          </div>
        ) : null}

        <div className="speedtest-gauges">
          <SpeedometerGauge
            label="Download Speed"
            value={results.downloadMbps}
            unit="Mbps"
            isActive={phase === 'download'}
            variant="download"
            sublabel="HTTP streaming payload (0.5 MB – 5 MB)"
          />

          <SpeedometerGauge
            label="Upload Speed"
            value={results.uploadMbps}
            unit="Mbps"
            isActive={phase === 'upload'}
            variant="upload"
            sublabel="HTTP POST payload (256 KB – 2 MB)"
          />
        </div>

        <div className="speedtest-metrics">
          <div className="device-item">
            <div className="device-label">
              <ActivityIcon size={15} />
              <span>HTTP Latency (Median)</span>
            </div>
            <p className="speedtest-metric-value mono">{latencyDisplay}</p>
            <p className="info-card-subtext">
              {phase === 'latency'
                ? 'Probing warm HTTP round-trip time…'
                : results.latencySamples.length > 0
                  ? `Measured across ${results.latencySamples.length} HTTP probes`
                  : 'Warm HTTP round-trip time'}
            </p>
          </div>

          <div className="device-item">
            <div className="device-label">
              <ActivityIcon size={15} />
              <span>Jitter (Latency Variation)</span>
            </div>
            <p className="speedtest-metric-value mono">{jitterDisplay}</p>
            <p className="info-card-subtext">
              Mean consecutive variation across warm latency probes
            </p>
          </div>
        </div>

        <p className="speedtest-disclaimer">
          Note: Speed test results depend on test server proximity (
          <span className="mono">{results.endpoint}</span>), current network
          congestion, Wi-Fi/ISP conditions, and browser HTTP/TLS overhead—they may
          differ from native ISP line-rate tests or ICMP ping.
        </p>
      </div>
    </section>
  )
}

export default SpeedTestSection
