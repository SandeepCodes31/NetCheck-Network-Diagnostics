import { AlertIcon, CheckIcon, RefreshIcon, ShieldIcon } from './Icons'

const RING_RADIUS = 46
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS

function QualityScoreRing({ score, classification }) {
  const clampedScore = Math.max(0, Math.min(100, score))
  const dashOffset = RING_CIRCUMFERENCE * (1 - clampedScore / 100)

  return (
    <div className="quality-ring-wrap" data-tone={classification.tone}>
      <svg
        className="quality-ring-svg"
        viewBox="0 0 112 112"
        role="img"
        aria-label={`Overall network quality score: ${clampedScore} out of 100 (${classification.label})`}
      >
        <circle
          cx="56"
          cy="56"
          r={RING_RADIUS}
          fill="none"
          strokeWidth="10"
          className="quality-ring-track"
        />
        <circle
          cx="56"
          cy="56"
          r={RING_RADIUS}
          fill="none"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={RING_CIRCUMFERENCE}
          strokeDashoffset={dashOffset}
          transform="rotate(-90 56 56)"
          className="quality-ring-fill"
        />
      </svg>

      <div className="quality-ring-center" aria-hidden="true">
        <span className="quality-score-number mono">{clampedScore}</span>
        <span className="quality-score-denom">/ 100</span>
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
    <section className="section-block" aria-labelledby="quality-analyzer-heading">
      <div className="section-header">
        <h2 id="quality-analyzer-heading" className="section-title">
          Network Quality Analyzer
        </h2>
        <span className="section-note">
          {measuredCount}/{totalMetrics} metrics • {coveragePercent}% weight covered
        </span>
      </div>

      <div className="quality-panel">
        <div className="quality-hero">
          <QualityScoreRing score={score} classification={classification} />

          <div className="quality-summary">
            <div className="quality-title-row">
              <h3 className="quality-heading">Overall Network Quality</h3>
              <span className="card-badge" data-tone={classification.tone}>
                {classification.label}
              </span>
              {isPartial && isOnline ? (
                <span className="card-badge" data-tone="neutral">
                  Partial Score
                </span>
              ) : null}
            </div>

            <p className="quality-formula">
              Normalized from{' '}
              <span className="mono">
                {earnedPoints}/{availableMaxPoints}
              </span>{' '}
              available weighted points (Download 30% • Latency 25% • Upload 20%
              • Jitter 15% • Stability 10%).
            </p>

            {missingMetrics.length > 0 ? (
              <p className="quality-missing-note">
                Missing metrics: <strong>{missingMetrics.join(', ')}</strong>
              </p>
            ) : (
              <p className="quality-missing-note">
                All 5 diagnostic dimensions measured with real client telemetry.
              </p>
            )}
          </div>

          {isPartial && isOnline && onRunSpeedTest ? (
            <div className="quality-cta">
              <button
                type="button"
                className="btn btn-primary"
                onClick={onRunSpeedTest}
                disabled={isSpeedTestRunning}
              >
                <RefreshIcon
                  size={16}
                  className={isSpeedTestRunning ? 'spin-icon' : ''}
                />
                <span>
                  {isSpeedTestRunning
                    ? 'Measuring…'
                    : 'Measure Missing Metrics'}
                </span>
              </button>
            </div>
          ) : null}
        </div>

        <div className="quality-metrics-grid">
          {metrics.map((metric) => (
            <article
              key={metric.id}
              className={`quality-metric-card ${!metric.measured ? 'quality-metric-missing' : ''}`.trim()}
            >
              <div className="quality-metric-top">
                <h4 className="card-label">{metric.label}</h4>
                <span className="card-badge" data-tone={metric.tone}>
                  {metric.rating}
                </span>
              </div>

              <div className="quality-metric-values">
                <span className="quality-metric-reading mono">
                  {metric.valueText}
                </span>
                <span className="quality-metric-points mono">
                  {metric.measured ? metric.points : '—'} / {metric.maxPoints} pts
                </span>
              </div>

              <progress
                className="quality-metric-bar"
                data-tone={metric.tone}
                value={metric.percent}
                max={100}
                aria-label={`${metric.label} score ${metric.percent}%`}
              />

              <p className="info-card-subtext">{metric.detail}</p>
            </article>
          ))}
        </div>

        <div className="quality-insights-grid">
          <div className="quality-insight-box">
            <h3 className="quality-insight-title">
              <AlertIcon size={16} />
              <span>Diagnostic Findings</span>
            </h3>
            <ul className="quality-findings-list">
              {findings.map((finding) => (
                <li
                  key={finding.id}
                  className="quality-finding-item"
                  data-tone={finding.severity}
                >
                  <div className="quality-finding-header">
                    <span className="quality-finding-title">{finding.title}</span>
                    <span className="card-badge" data-tone={finding.severity}>
                      {finding.severity === 'ok'
                        ? 'Healthy'
                        : finding.severity === 'info'
                          ? 'Notice'
                          : finding.severity === 'warn'
                            ? 'Warning'
                            : 'Critical'}
                    </span>
                  </div>
                  <p className="quality-finding-body">{finding.explanation}</p>
                </li>
              ))}
            </ul>
          </div>

          <div className="quality-insight-box">
            <h3 className="quality-insight-title">
              <ShieldIcon size={16} />
              <span>Practical Recommendations</span>
            </h3>
            <ul className="quality-recommendations-list">
              {recommendations.map((rec) => (
                <li key={rec} className="quality-recommendation-item">
                  <span className="quality-rec-icon" aria-hidden="true">
                    <CheckIcon size={14} />
                  </span>
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}

export default QualityAnalyzerSection
