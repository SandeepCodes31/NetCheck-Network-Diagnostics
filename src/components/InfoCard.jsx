import { useEffect, useState } from 'react'
import { CheckIcon, CopyIcon, RefreshIcon } from './Icons'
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
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return undefined
    const timer = window.setTimeout(() => setCopied(false), 1800)
    return () => window.clearTimeout(timer)
  }, [copied])

  const hasValue = value !== undefined && value !== null && value !== ''
  const displayValue = hasValue ? value : fallbackValue
  const canCopy =
    copyable &&
    !isLoading &&
    hasValue &&
    typeof navigator !== 'undefined' &&
    typeof navigator.clipboard?.writeText === 'function'

  async function handleCopy() {
    if (!canCopy) return
    try {
      await navigator.clipboard.writeText(String(value))
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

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

        {canCopy ? (
          <button
            type="button"
            className="copy-btn"
            data-copied={copied}
            onClick={handleCopy}
            aria-label={copied ? `${label} copied` : `Copy ${label}`}
          >
            {copied ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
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
