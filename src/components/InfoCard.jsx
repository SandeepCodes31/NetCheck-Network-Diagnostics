import CopyButton from './CopyButton'
import { RefreshIcon } from './Icons'
import SkeletonText from './SkeletonText'

function InfoCard({
  icon,
  label,
  value,
  subtext,
  badge,
  badgeTone = 'neutral',
  mono = false,
  isLoading = false,
  copyable = false,
  action,
  fallbackValue = 'Unavailable',
}) {
  const hasValue = value !== undefined && value !== null && value !== ''
  const displayValue = hasValue ? value : fallbackValue

  return (
    <article className="info-card" aria-busy={isLoading}>
      <div className="info-card-top">
        <div className="info-card-label-group">
          {icon ? <span className="card-icon">{icon}</span> : null}
          <h3 className="card-label">{label}</h3>
        </div>
        {badge && (!isLoading || action) ? (
          <span className="card-badge" data-tone={badgeTone}>
            {badge}
          </span>
        ) : null}
      </div>

      <div className="info-card-value-row">
        {isLoading ? (
          <SkeletonText width="68%" height="1.5rem" />
        ) : (
          <p className={`info-card-value ${mono ? 'mono' : ''}`.trim()}>
            {displayValue}
          </p>
        )}

        {copyable && !isLoading && hasValue ? (
          <CopyButton value={value} label={label} />
        ) : null}
      </div>

      <div className="info-card-footer">
        {isLoading && !action ? (
          <SkeletonText width="52%" height="0.875rem" />
        ) : subtext ? (
          <p className="info-card-subtext">{subtext}</p>
        ) : (
          <span />
        )}

        {action ? (
          <button
            type="button"
            className="card-action-btn"
            onClick={action.onClick}
            disabled={action.disabled || action.isBusy}
            aria-busy={action.isBusy}
          >
            <RefreshIcon
              size={13}
              className={action.isBusy ? 'spin-icon' : ''}
            />
            <span>{action.isBusy ? action.loadingLabel : action.label}</span>
          </button>
        ) : null}
      </div>
    </article>
  )
}

export default InfoCard
