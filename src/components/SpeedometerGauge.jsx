const MAX_SCALE_MBPS = 500
const CX = 90
const CY = 82
const RADIUS = 62
const START_ANGLE = 180
const END_ANGLE = 360
const SWEEP_ANGLE = END_ANGLE - START_ANGLE
const ARC_LENGTH = RADIUS * ((SWEEP_ANGLE * Math.PI) / 180)

function polarToCartesian(cx, cy, radius, angleDeg) {
  const rad = (angleDeg * Math.PI) / 180
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  }
}

function describeArc(cx, cy, radius, startDeg, endDeg) {
  const start = polarToCartesian(cx, cy, radius, startDeg)
  const end = polarToCartesian(cx, cy, radius, endDeg)
  const largeArc = endDeg - startDeg > 180 ? 1 : 0
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`
}

function valueToRatio(mbps) {
  if (typeof mbps !== 'number' || !Number.isFinite(mbps) || mbps <= 0) {
    return 0
  }
  return Math.min(1, Math.log10(1 + mbps) / Math.log10(1 + MAX_SCALE_MBPS))
}

function formatMbps(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '—'
  if (value >= 100) return value.toFixed(1)
  return value.toFixed(2)
}

const TRACK_PATH = describeArc(CX, CY, RADIUS, START_ANGLE, END_ANGLE)

function SpeedometerGauge({
  label,
  value,
  unit = 'Mbps',
  isActive = false,
  variant = 'download',
  sublabel,
}) {
  const ratio = valueToRatio(value)
  const dashOffset = ARC_LENGTH * (1 - ratio)
  const hasNumericValue = typeof value === 'number' && Number.isFinite(value)
  const fillStroke = variant === 'upload' ? 'var(--color-cyan)' : 'var(--color-blue)'

  return (
    <article
      className={`panel-card gauge-panel ${isActive ? 'gauge-panel-active' : ''}`.trim()}
      data-variant={variant}
    >
      <div className="panel-card-header">
        <h3 className="panel-card-title">{label}</h3>
        <span
          className="status-pill"
          data-tone={isActive ? 'info' : hasNumericValue ? 'ok' : 'neutral'}
        >
          {isActive ? 'Measuring' : hasNumericValue ? 'Measured' : 'Ready'}
        </span>
      </div>

      <div className="gauge-compact-body">
        <div className="gauge-readout-block">
          <div className="gauge-number-line">
            <span className="gauge-primary-number mono">
              {formatMbps(value)}
            </span>
            <span className="gauge-unit-label">{unit}</span>
          </div>
          {sublabel ? <p className="panel-card-caption">{sublabel}</p> : null}
        </div>

        <svg
          className="gauge-compact-svg"
          viewBox="0 0 180 96"
          role="img"
          aria-label={
            hasNumericValue
              ? `${label}: ${formatMbps(value)} ${unit}`
              : `${label}: not measured`
          }
        >
          <path
            d={TRACK_PATH}
            fill="none"
            className="gauge-track"
            strokeWidth="10"
            strokeLinecap="round"
          />
          <path
            d={TRACK_PATH}
            fill="none"
            stroke={fillStroke}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={ARC_LENGTH}
            strokeDashoffset={dashOffset}
            className="gauge-progress"
          />
          <text x="20" y="93" textAnchor="start" className="gauge-tick-label">
            0
          </text>
          <text x="90" y="13" textAnchor="middle" className="gauge-tick-label">
            50
          </text>
          <text x="160" y="93" textAnchor="end" className="gauge-tick-label">
            500 Mbps
          </text>
        </svg>
      </div>
    </article>
  )
}

export default SpeedometerGauge
