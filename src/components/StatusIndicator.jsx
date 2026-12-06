import { ClockIcon, WifiIcon, WifiOffIcon } from './Icons'
import SkeletonText from './SkeletonText'

function StatusIndicator({
  isOnline = true,
  isLoading = false,
  hasError = false,
  lastChecked = '—',
  sectionTitle = 'Internet Status',
  sectionNote = 'Live diagnostics',
  statusText,
  statusDetail,
}) {
  const indicatorState = isLoading
    ? 'checking'
    : !isOnline
      ? 'offline'
      : hasError
        ? 'error'
        : 'online'

  const resolvedHeading =
    statusText ??
    (isLoading
      ? 'Running network diagnostics…'
      : !isOnline
        ? 'Offline'
        : hasError
          ? 'Limited Connectivity'
          : 'Internet Connected')

  const resolvedDetail =
    statusDetail ??
    (isLoading
      ? 'Fetching live public IP and geolocation details'
      : !isOnline
        ? 'No active internet connection detected'
        : hasError
          ? 'Browser is online, but public IP lookup failed'
          : 'Public IP and geolocation telemetry verified')

  const statusBadge = isLoading
    ? { text: 'Checking', tone: 'info' }
    : !isOnline
      ? { text: 'Offline', tone: 'err' }
      : hasError
        ? { text: 'Limited', tone: 'warn' }
        : { text: 'Online', tone: 'ok' }

  return (
    <section className="section-block" aria-labelledby="status-section-heading">
      <div className="section-header">
        <h2 id="status-section-heading" className="section-title">
          {sectionTitle}
        </h2>
        {sectionNote ? <span className="section-note">{sectionNote}</span> : null}
      </div>

      <div
        className="status-banner"
        data-state={indicatorState}
        aria-live="polite"
      >
        <div className="status-primary">
          <div className="status-indicator" data-state={indicatorState}>
            {isOnline ? <WifiIcon size={18} /> : <WifiOffIcon size={18} />}
            <span
              className={`status-dot ${isOnline && !isLoading && !hasError ? 'status-dot-pulse' : ''}`}
              aria-hidden="true"
            />
          </div>

          <div className="status-copy">
            <p className="status-heading">{resolvedHeading}</p>
            <p className="status-subtext">{resolvedDetail}</p>
          </div>
        </div>

        <div className="status-meta">
          <span className="card-badge" data-tone={statusBadge.tone}>
            {statusBadge.text}
          </span>

          <div className="timestamp-chip">
            <ClockIcon size={14} />
            {isLoading ? (
              <SkeletonText width="8rem" height="0.875rem" />
            ) : (
              <span className="mono">Last checked: {lastChecked}</span>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

export default StatusIndicator
