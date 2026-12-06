import { useId } from 'react'

const CX = 110
const CY = 108
const RADIUS = 76
const START_ANGLE = 155
const END_ANGLE = 385
const SWEEP_ANGLE = END_ANGLE - START_ANGLE
const MAX_SCALE_MBPS = 500
const SCALE_MARKS = [0, 10, 50, 100, 500]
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
  const gradientId = useId()
  const ratio = valueToRatio(value)
  const dashOffset = ARC_LENGTH * (1 - ratio)
  const needleRotation = -SWEEP_ANGLE / 2 + ratio * SWEEP_ANGLE
  const hasNumericValue = typeof value === 'number' && Number.isFinite(value)

  const startColor = variant === 'upload' ? 'var(--color-cyan)' : 'var(--color-blue)'
  const endColor =
    variant === 'upload' ? 'var(--color-status-ok)' : 'var(--color-cyan)'

  return (
    <article
      className={`gauge-card ${isActive ? 'gauge-card-active' : ''}`.trim()}
      data-variant={variant}
    >
      <div className="gauge-header">
        <h3 className="card-label">{label}</h3>
        <span
          className="card-badge"
          data-tone={isActive ? 'info' : hasNumericValue ? 'ok' : 'neutral'}
        >
          {isActive ? 'Measuring' : hasNumericValue ? 'Measured' : 'Ready'}
        </span>
      </div>

      <div className="gauge-visual">
        <svg
          className="gauge-svg"
          viewBox="0 0 220 162"
          role="img"
          aria-label={
            hasNumericValue
              ? `${label}: ${formatMbps(value)} ${unit}`
              : `${label}: not measured`
          }
        >
          <defs>
            <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={startColor} />
              <stop offset="100%" stopColor={endColor} />
            </linearGradient>
          </defs>

          <path
            d={TRACK_PATH}
            fill="none"
            className="gauge-track"
            strokeWidth="12"
            strokeLinecap="round"
          />

          <path
            d={TRACK_PATH}
            fill="none"
            stroke={`url(#${gradientId})`}
            strokeWidth="12"
            strokeLinecap="round"
            strokeDasharray={ARC_LENGTH}
            strokeDashoffset={dashOffset}
            className="gauge-progress"
          />

          {SCALE_MARKS.map((mark) => {
            const markRatio = valueToRatio(mark)
            const angle = START_ANGLE + markRatio * SWEEP_ANGLE
            const outer = polarToCartesian(CX, CY, RADIUS - 11, angle)
            const inner = polarToCartesian(CX, CY, RADIUS - 17, angle)
            const labelPos = polarToCartesian(CX, CY, RADIUS + 16, angle)

            return (
              <g key={mark}>
                <line
                  x1={outer.x.toFixed(1)}
                  y1={outer.y.toFixed(1)}
                  x2={inner.x.toFixed(1)}
                  y2={inner.y.toFixed(1)}
                  className="gauge-tick"
                />
                <text
                  x={labelPos.x.toFixed(1)}
                  y={labelPos.y.toFixed(1)}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  className="gauge-scale-label"
                >
                  {mark}
                </text>
              </g>
            )
          })}

          <g
            className="gauge-needle-group"
            style={{
              transform: `rotate(${needleRotation.toFixed(2)}deg)`,
              transformOrigin: `${CX}px ${CY}px`,
            }}
          >
            <line
              x1={CX}
              y1={CY}
              x2={CX}
              y2={CY - (RADIUS - 18)}
              className="gauge-needle"
            />
            <circle cx={CX} cy={CY} r="6" className="gauge-pivot" />
          </g>
        </svg>

        <div className="gauge-readout">
          <span className="gauge-value mono">{formatMbps(value)}</span>
          <span className="gauge-unit">{unit}</span>
        </div>
      </div>

      {sublabel ? <p className="gauge-sublabel">{sublabel}</p> : null}
    </article>
  )
}

export default SpeedometerGauge
