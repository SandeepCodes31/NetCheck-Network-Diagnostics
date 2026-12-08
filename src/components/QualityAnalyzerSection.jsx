import { AlertIcon, CheckIcon, RefreshIcon } from './Icons'
import InfoHint from './InfoHint'

const RING_RADIUS = 40
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS

function QualityScoreRing({ score, classification }) {
  const clampedScore = Math.max(0, Math.min(100, score))
  const dashOffset = RING_CIRCUMFERENCE * (1 - clampedScore / 100)

  return (
    <div className="quality-ring-wrap" data-tone={classification.tone}>
      <svg
        className="quality-ring-svg"
        viewBox="0 0 96 96"
        role="img"
        aria-label={`Overall network quality score: ${clampedScore} out of 100 (${classification.label})`}
      >
        <circle
          cx="48"
          cy="48"
          r={RING_RADIUS}
          fill="none"
          strokeWidth="8"
          className="quality-ring-track"
        />
        <circle
          cx="48"
          cy="48"
          r={RING_RADIUS}
          fill="none"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={RING_CIRCUMFERENCE}
          strokeDashoffset={dashOffset}
          transform="rotate(-90 48 48)"
          className="quality-ring-fill"
        />
      </svg>

      <div className="quality-ring-center" aria-hidden="true">
        <span className="quality-score-number mono">{clampedScore}</span>
        <span className="quality-score-denom">/100</span>
      </div>
    </div>
  )
}

function QualityAnalyzerSection({
  analysis,
  isOnline,
  isSpeedTestRunning,
  onRunSpeedTest,
}) {
  const {
    score,
    classification,
    isPartial,
    measuredCount,
    totalMetrics,
    earnedPoints,
    availableMaxPoints,
    coveragePercent,
    missingMetrics,
    metrics,
    findings,
    recommendations,
  } = analysis

  return (
    <div className="view-stack">
      <section className="panel-card" aria-labelledby="quality-summary-heading">
        <div className="quality-hero-bar">
          <QualityScoreRing score={score} classification={classification} />

          <div className="quality-summary-copy">
            <div className="toolbar-title-line">
              <h2 id="quality-summary-heading" className="panel-heading">
                Overall Network Quality
              </h2>
              <span className="status-pill" data-tone={classification.tone}>
                {classification.label}
              </span>
              <span
                className="status-pill"
                data-tone={!isOnline ? 'err' : isPartial ? 'warn' : 'ok'}
              >
                {!isOnline
                  ? 'Offline'
                  : isPartial
                    ? 'Partial Assessment'
                    : 'Complete Assessment'}
              </span>
            </div>

            <p className="panel-subtitle">
              Weighted score across {measuredCount}/{totalMetrics} metrics ({coveragePercent}% weight covered ·{' '}
              <span className="mono">{earnedPoints}/{availableMaxPoints}</span> normalized points).
            </p>

            {missingMetrics.length > 0 ? (
              <p className="quality-missing-line">
                Unmeasured metrics: <strong>{missingMetrics.join(', ')}</strong> — shown as{' '}
                <code className="mono">Not Measured</code> below.
              </p>
            ) : (
              <p className="quality-missing-line">
                All 5 diagnostic dimensions measured from live client telemetry.
              </p>
            )}
          </div>

          {isPartial && isOnline && onRunSpeedTest ? (
            <div className="toolbar-actions">
              <button
                type="button"
                className="btn btn-primary"
                onClick={onRunSpeedTest}
                disabled={isSpeedTestRunning}
              >
                <RefreshIcon
                  size={15}
                  className={isSpeedTestRunning ? 'icon-spin' : ''}
                />
                <span>
                  {isSpeedTestRunning ? 'Measuring…' : 'Run Speed Test'}
                </span>
              </button>
            </div>
          ) : null}
        </div>
      </section>

      <section className="panel-card panel-card-flush" aria-labelledby="quality-breakdown-heading">
        <div className="panel-section-bar">
          <h3 id="quality-breakdown-heading" className="panel-card-title">
            Metric-by-Metric Breakdown
          </h3>
          <span className="panel-card-caption">
            Weights: Download 30% · Latency 25% · Upload 20% · Jitter 15% · Stability 10%
          </span>
        </div>

        <div tabIndex={0} role="region" aria-labelledby="quality-breakdown-heading" className="table-scroll">
          <table className="data-table">
            <caption className="visually-hidden">Individual network quality metric breakdown</caption>
            <thead>
              <tr>
                <th scope="col">Dimension</th>
                <th scope="col">Reading</th>
                <th scope="col">Score</th>
                <th scope="col">Rating</th>
                <th scope="col">Diagnostic Detail</th>
              </tr>
            </thead>
            <tbody>
              {metrics.map((metric) => (
                <tr key={metric.id}>
                  <th scope="row">
                    <span className="th-with-hint">
                      <span>{metric.label}</span>
                      <InfoHint
                        label={metric.label}
                        text={`Contributes up to ${metric.maxPoints} points toward the 100-point network quality score.`}
                      />
                    </span>
                  </th>
                  <td className="mono">
                    {metric.measured ? metric.valueText : 'Not Measured'}
                  </td>
                  <td>
                    <div className="table-progress-cell">
                      <span className="mono">
                        {metric.measured ? `${metric.points}/${metric.maxPoints}` : `—/${metric.maxPoints}`}
                      </span>
                      <progress
                        className="metric-bar-inline"
                        data-tone={metric.tone}
                        value={metric.percent}
                        max={100}
                        aria-label={`${metric.label} ${metric.percent}%`}
                      />
                    </div>
                  </td>
                  <td>
                    <span className="status-pill" data-tone={metric.tone}>
                      {metric.measured ? metric.rating : 'Not Measured'}
                    </span>
                  </td>
                  <td className="text-muted">{metric.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="two-col-grid">
        <section className="panel-card" aria-labelledby="quality-findings-heading">
          <div className="panel-card-header">
            <h3 id="quality-findings-heading" className="panel-card-title">
              Diagnostic Findings
            </h3>
            <span className="status-pill" data-tone="neutral">
              {findings.length} items
            </span>
          </div>

          <ul className="structured-list">
            {findings.map((finding) => (
              <li key={finding.id} className="structured-list-item" data-tone={finding.severity}>
                <div className="structured-list-top">
                  <span className="structured-list-title">{finding.title}</span>
                  <span className="status-pill" data-tone={finding.severity}>
                    {finding.severity === 'ok'
                      ? 'Healthy'
                      : finding.severity === 'info'
                        ? 'Notice'
                        : finding.severity === 'warn'
                          ? 'Warning'
                          : 'Critical'}
                  </span>
                </div>
                <p className="structured-list-desc">{finding.explanation}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="panel-card" aria-labelledby="quality-recs-heading">
          <div className="panel-card-header">
            <h3 id="quality-recs-heading" className="panel-card-title">
              Practical Recommendations
            </h3>
            <span className="status-pill" data-tone="neutral">
              Actionable Steps
            </span>
          </div>

          <ul className="recommendations-list">
            {recommendations.map((rec) => (
              <li key={rec} className="recommendation-row">
                <span className="recommendation-icon" aria-hidden="true">
                  {classification.tone === 'err' ? (
                    <AlertIcon size={14} />
                  ) : (
                    <CheckIcon size={14} />
                  )}
                </span>
                <span>{rec}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}

export default QualityAnalyzerSection
