import { useEffect, useState } from 'react'
import { CheckIcon, CopyIcon } from './Icons'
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
}) {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return undefined
    const timer = window.setTimeout(() => setCopied(false), 1800)
    return () => window.clearTimeout(timer)
  }, [copied])

  async function handleCopy() {
    if (!value || !navigator.clipboard?.writeText) return
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  return (
    <article className="info-card">
      <div className="info-card-top">
        <div className="info-card-label-group">
          <span className="card-icon">{icon}</span>
          <h3 className="card-label">{label}</h3>
        </div>
        {!isLoading && badge ? (
          <span className="card-badge" data-tone={badgeTone}>
            {badge}
          </span>
        ) : null}
      </div>

      <div className="info-card-value-row">
        {isLoading ? (
          <SkeletonText width="68%" height="1.5rem" />
        ) : (
          <p className={`info-card-value ${mono ? 'mono' : ''}`.trim()}>{value}</p>
        )}

        {copyable && !isLoading && value ? (
          <button
            type="button"
            className="copy-btn"
            onClick={handleCopy}
            aria-label={copied ? `${label} copied` : `Copy ${label}`}
          >
            {copied ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        ) : null}
      </div>

      {isLoading ? (
        <SkeletonText width="52%" height="0.875rem" />
      ) : subtext ? (
        <p className="info-card-subtext">{subtext}</p>
      ) : null}
    </article>
  )
}

export default InfoCard
