import { AlertIcon, RefreshIcon } from './Icons'
import InfoHint from './InfoHint'
import SpeedometerGauge from './SpeedometerGauge'

function getPhaseSummary(phase, results, isOnline) {
  if (!isOnline) {
    return 'Offline — connect to the internet to run a speed test'
  }
  switch (phase) {
    case 'latency':
      return 'Step 1/3: Probing warm HTTP latency and jitter…'
    case 'download':
      return 'Step 2/3: Measuring HTTP download throughput…'
    case 'upload':
      return 'Step 3/3: Measuring HTTP upload throughput…'
    case 'complete':
      return results.testedAt
        ? `Speed test complete · Last run at ${results.testedAt}`
        : 'Speed test complete'
    case 'cancelled':
      return 'Speed test cancelled'
    case 'error':
      return 'Speed test interrupted — inspect error details below'
    default:
      return 'Ready to benchmark live HTTP latency, download, and upload throughput'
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
    <div className="view-stack">
      <div className="panel-card">
        <div className="toolbar-row">
          <div className="toolbar-copy" role="status" aria-live="polite">
            <h2 id="speed-test-heading" className="panel-heading">
              {getPhaseSummary(phase, results, isOnline)}
            </h2>
            <p className="panel-subtitle">
              Test server: <span className="mono">{results.endpoint}</span>
              {results.testedAt ? (
                <span> · Last test: <span className="mono">{results.testedAt}</span></span>
              ) : null}
              {isRunning ? ` · Progress: ${progress}%` : ''}
            </p>
          </div>

          <div className="toolbar-actions">
            {isRunning ? (
              <button
                type="button"
                className="btn btn-danger"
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
                <RefreshIcon size={15} />
                <span>{primaryButtonLabel}</span>
              </button>
            )}
          </div>
        </div>

        {isRunning || phase === 'complete' ? (
          <div className="progress-track-row">
            <progress
              className="linear-progress"
              value={progress}
              max={100}
              aria-label="Internet speed test progress"
            />
            <span className="progress-pct mono">{progress}%</span>
          </div>
        ) : null}

        {phase === 'error' && error ? (
          <div className="alert-strip" data-tone="err" role="alert">
            <div className="alert-strip-content">
              <AlertIcon size={17} />
              <div>
                <p className="alert-strip-title">Speed test error</p>
                <p className="alert-strip-text">{error}</p>
              </div>
            </div>
          </div>
        ) : null}
      </div>

      <div className="two-col-grid">
        <SpeedometerGauge
          label="Download Speed"
          value={results.downloadMbps}
          unit="Mbps"
          isActive={phase === 'download'}
          variant="download"
          sublabel="Sequential HTTPS GET payloads (0.5 MB – 5 MB)"
        />

        <SpeedometerGauge
          label="Upload Speed"
          value={results.uploadMbps}
          unit="Mbps"
          isActive={phase === 'upload'}
          variant="upload"
          sublabel="Sequential HTTPS POST payloads (256 KB – 2 MB)"
        />
      </div>

      <section className="panel-card panel-card-flush" aria-labelledby="speedtest-telemetry-heading">
        <div className="panel-section-bar">
          <h3 id="speedtest-telemetry-heading" className="panel-card-title">
            Latency, Jitter &amp; Test Metadata
          </h3>
          <span className="status-pill" data-tone="neutral">
            Direct HTTP Probes
          </span>
        </div>

        <div tabIndex={0} role="region" aria-labelledby="speedtest-telemetry-heading" className="table-scroll">
          <table className="data-table">
            <caption className="visually-hidden">Speed test latency, jitter, and server details</caption>
            <thead>
              <tr>
                <th scope="col">Metric</th>
                <th scope="col">Measurement</th>
                <th scope="col">Methodology / Notes</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">
                  <span className="th-with-hint">
                    <span>HTTP Latency (Median)</span>
                    <InfoHint
                      label="HTTP Latency"
                      text="Median round-trip time across 6 sequential uncached HTTP GET probes; not ICMP ping."
                    />
                  </span>
                </th>
                <td className="mono">{latencyDisplay}</td>
                <td className="text-muted">
                  {results.latencySamples.length > 0
                    ? `Median of ${results.latencySamples.length} warm probes (${results.latencySamples.join(', ')} ms)`
                    : 'Not measured yet'}
                </td>
              </tr>
              <tr>
                <th scope="row">
                  <span className="th-with-hint">
                    <span>Jitter</span>
                    <InfoHint
                      label="Jitter"
                      text="Mean absolute difference between consecutive warm latency samples."
                    />
                  </span>
                </th>
                <td className="mono">{jitterDisplay}</td>
                <td className="text-muted">Consecutive latency variation across warm probes</td>
              </tr>
              <tr>
                <th scope="row">Test Endpoint</th>
                <td className="mono">{results.endpoint}</td>
                <td className="text-muted">Cloudflare CORS-enabled edge speed endpoint</td>
              </tr>
              <tr>
                <th scope="row">Last Completed</th>
                <td className="mono">{results.testedAt || '—'}</td>
                <td className="text-muted">Results depend on server proximity, ISP congestion, and TLS overhead</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

export default SpeedTestSection
