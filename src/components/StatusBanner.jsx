import { ClockIcon, WifiIcon, WifiOffIcon } from './Icons'
import SkeletonText from './SkeletonText'

function StatusBanner({ isOnline, isLoading, lastChecked }) {
  const indicatorState = isLoading ? 'checking' : isOnline ? 'online' : 'offline'

  const statusHeading = isLoading
    ? 'Running network diagnostics…'
    : isOnline
      ? 'Internet Connected'
      : 'Offline'

  const statusDetail = isLoading
    ? 'Refreshing mock diagnostic snapshot'
    : isOnline
      ? 'Active interface detected — previewing mock telemetry'
      : 'No active internet connection detected'

  return (
    <section className="section-block" aria-labelledby="status-section-heading">
      <div className="section-header">
        <h2 id="status-section-heading" className="section-title">
          Internet Status
        </h2>
        <span className="section-note">Stage 3 UI Preview (Mock Data)</span>
      </div>

      <div className="status-banner" aria-live="polite">
        <div className="status-primary">
          <div className="status-indicator" data-state={indicatorState}>
            {isOnline ? <WifiIcon size={18} /> : <WifiOffIcon size={18} />}
            <span
              className={`status-dot ${isOnline && !isLoading ? 'status-dot-pulse' : ''}`}
              aria-hidden="true"
            />
          </div>

          <div className="status-copy">
            <p className="status-heading">{statusHeading}</p>
            <p className="status-subtext">{statusDetail}</p>
          </div>
        </div>

        <div className="status-meta">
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

export default StatusBanner
