import { formatDuration } from '../utils/networkMonitorUtils'
import { TrashIcon } from './Icons'
import InfoHint from './InfoHint'

const EVENT_LABELS = {
  start: 'Started',
  stop: 'Paused',
  online: 'Online',
  offline: 'Offline',
  change: 'Changed',
}

function LiveMonitorSection({ monitor, connection }) {
  const {
    isMonitoring,
    isOnline,
    connectionSupported,
    connectionType,
    effectiveType,
    durations,
    events,
    startMonitoring,
    stopMonitoring,
    clearTimeline,
  } = monitor

  const statusTone = !isMonitoring ? 'neutral' : isOnline ? 'ok' : 'err'
  const statusHeading = !isMonitoring
    ? 'Monitoring Paused'
    : isOnline
      ? 'Browser Reports Online'
      : 'Browser Reports Offline'

  const connectionExtra = connection?.supported
    ? `Downlink ${connection.downlink} · RTT ${connection.rtt}`
    : 'Network Information API unsupported'

  return (
    <div className="view-stack">
      <div className="panel-card">
        <div className="toolbar-row">
          <div className="toolbar-copy" role="status" aria-live="polite">
            <div className="toolbar-title-line">
              <span
                className="status-dot-inline"
                data-tone={statusTone}
                aria-hidden="true"
              />
              <h2 id="live-monitor-heading" className="panel-heading">
                {statusHeading}
              </h2>
              <span className="status-pill" data-tone={statusTone}>
                {isMonitoring ? 'Active' : 'Stopped'}
              </span>
              <InfoHint
                label="navigator.onLine"
                text="Reflects OS local link availability via online/offline browser events; does not guarantee upstream internet access."
              />
            </div>
            <p className="panel-subtitle">
              {isMonitoring
                ? 'Subscribing to real-time window online/offline and navigator.connection events'
                : 'Event listeners detached — click Start Monitoring to resume tracking'}
            </p>
          </div>

          <div className="toolbar-actions">
            {isMonitoring ? (
              <button
                type="button"
                className="btn btn-danger"
                onClick={stopMonitoring}
              >
                Stop Monitoring
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                onClick={startMonitoring}
              >
                Start Monitoring
              </button>
            )}

            <button
              type="button"
              className="btn"
              onClick={clearTimeline}
              disabled={events.length === 0}
            >
              <TrashIcon size={15} />
              <span>Clear Timeline</span>
            </button>
          </div>
        </div>
      </div>

      {/* Compact metric row instead of oversized stat cards */}
      <section className="panel-card panel-card-flush" aria-labelledby="monitor-metrics-heading">
        <div className="panel-section-bar">
          <h3 id="monitor-metrics-heading" className="panel-card-title">
            Session Connection Metrics
          </h3>
          <span className="panel-card-caption">
            {events.length} timeline event{events.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="summary-matrix summary-matrix-five">
          <div className="summary-cell">
            <span className="summary-label">Browser State</span>
            <p className="summary-value mono">{isOnline ? 'Online' : 'Offline'}</p>
            <p className="summary-meta">navigator.onLine</p>
          </div>

          <div className="summary-cell">
            <span className="summary-label">Effective Type</span>
            <p className="summary-value mono">{effectiveType}</p>
            <p className="summary-meta">
              {connectionSupported ? 'Bandwidth profile' : 'Not supported'}
            </p>
          </div>

          <div className="summary-cell">
            <span className="summary-label">Connection Info</span>
            <p className="summary-value mono">{connectionType}</p>
            <p className="summary-meta">{connectionExtra}</p>
          </div>

          <div className="summary-cell">
            <span className="summary-label">Online Duration</span>
            <p className="summary-value mono">{formatDuration(durations.onlineMs)}</p>
            <p className="summary-meta">Session online total</p>
          </div>

          <div className="summary-cell">
            <span className="summary-label">Offline Duration</span>
            <p className="summary-value mono">{formatDuration(durations.offlineMs)}</p>
            <p className="summary-meta">Session offline total</p>
          </div>
        </div>
      </section>

      <section className="panel-card" aria-labelledby="monitor-timeline-heading">
        <div className="panel-card-header">
          <h3 id="monitor-timeline-heading" className="panel-card-title">
            Chronological Activity Timeline
          </h3>
          <span className="panel-card-caption">Most recent events first</span>
        </div>

        {events.length === 0 ? (
          <div className="empty-state-box">
            <p className="empty-state-title">No timeline events recorded</p>
            <p className="empty-state-body">
              Online transitions, offline interruptions, and connection profile changes will appear here while monitoring is active.
            </p>
          </div>
        ) : (
          <ol className="timeline-list">
            {events.map((event) => (
              <li
                key={event.id}
                className="timeline-row"
                data-tone={event.tone}
              >
                <span className="timeline-time mono">{event.timeLabel}</span>
                <span className="timeline-type">
                  {EVENT_LABELS[event.kind] || event.kind}
                </span>
                <div className="timeline-body">
                  <span className="timeline-title">{event.title}</span>
                  <span className="timeline-detail">{event.detail}</span>
                </div>
              </li>
            ))}
          </ol>
        )}

        <p className="note-disclaimer">
          Note: <code className="mono">navigator.onLine</code> reports local interface connectivity only and does not guarantee external internet reachability behind captive portals or firewalls.
        </p>
      </section>
    </div>
  )
}

export default LiveMonitorSection
