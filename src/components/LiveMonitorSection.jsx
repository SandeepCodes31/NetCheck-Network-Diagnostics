import { formatDuration } from '../utils/networkMonitorUtils'
import { ClockIcon, SignalIcon, TrashIcon, WifiIcon, WifiOffIcon } from './Icons'

const EVENT_LABELS = {
  start: 'Started',
  stop: 'Paused',
  online: 'Online',
  offline: 'Offline',
  change: 'Changed',
}

function LiveMonitorSection({ monitor }) {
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

  const statusState = !isMonitoring ? 'paused' : isOnline ? 'online' : 'offline'
  const statusHeading = !isMonitoring
    ? 'Monitoring Paused'
    : isOnline
      ? 'Browser Reports Online'
      : 'Browser Reports Offline'

  const statusSubtext = !isMonitoring
    ? 'Click Start Monitoring to resume real-time event listeners and session timers'
    : 'Monitoring navigator.onLine and connection events (local interface state only — does not guarantee internet access)'

  return (
    <section className="section-block" aria-labelledby="live-monitor-heading">
      <div className="section-header">
        <h2 id="live-monitor-heading" className="section-title">
          Live Network Monitor
        </h2>
        <span className="section-note">
          {isMonitoring ? 'Real-time listeners active' : 'Listeners paused'} •{' '}
          {events.length} event{events.length === 1 ? '' : 's'}
        </span>
      </div>

      <div className="monitor-panel">
        <div className="monitor-toolbar">
          <div className="monitor-status-group" role="status" aria-live="polite">
            <div className="status-indicator" data-state={statusState}>
              {isOnline ? <WifiIcon size={18} /> : <WifiOffIcon size={18} />}
              <span
                className={`status-dot ${isMonitoring && isOnline ? 'status-dot-pulse' : ''}`}
                aria-hidden="true"
              />
            </div>

            <div className="status-copy">
              <div className="monitor-status-title-row">
                <p className="status-heading">{statusHeading}</p>
                <span
                  className="card-badge"
                  data-tone={
                    !isMonitoring ? 'neutral' : isOnline ? 'ok' : 'err'
                  }
                >
                  {isMonitoring ? 'Live' : 'Stopped'}
                </span>
              </div>
              <p className="status-subtext">{statusSubtext}</p>
            </div>
          </div>

          <div className="monitor-controls">
            {isMonitoring ? (
              <button
                type="button"
                className="btn btn-cancel"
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

        <div className="monitor-stats-grid">
          <div className="device-item">
            <div className="device-label">
              <SignalIcon size={15} />
              <span>Connection Type</span>
            </div>
            <p className="speedtest-metric-value mono">{connectionType}</p>
            <p className="info-card-subtext">
              {connectionSupported
                ? 'Physical/link hint (navigator.connection.type)'
                : 'Network Information API not supported'}
            </p>
          </div>

          <div className="device-item">
            <div className="device-label">
              <SignalIcon size={15} />
              <span>Effective Type</span>
            </div>
            <p className="speedtest-metric-value mono">{effectiveType}</p>
            <p className="info-card-subtext">
              {connectionSupported
                ? 'Observed bandwidth profile (effectiveType)'
                : 'Network Information API not supported'}
            </p>
          </div>

          <div className="device-item">
            <div className="device-label">
              <ClockIcon size={15} />
              <span>Online Duration</span>
            </div>
            <p className="speedtest-metric-value mono">
              {formatDuration(durations.onlineMs)}
            </p>
            <p className="info-card-subtext">Accumulated while monitoring</p>
          </div>

          <div className="device-item">
            <div className="device-label">
              <ClockIcon size={15} />
              <span>Offline Duration</span>
            </div>
            <p className="speedtest-metric-value mono">
              {formatDuration(durations.offlineMs)}
            </p>
            <p className="info-card-subtext">Accumulated while monitoring</p>
          </div>
        </div>

        <div className="monitor-timeline-box">
          <h3 className="monitor-timeline-heading">
            Chronological Network Activity Timeline
          </h3>

          {events.length === 0 ? (
            <div className="history-empty">
              <p className="history-empty-title">Timeline cleared</p>
              <p className="history-empty-body">
                New online, offline, and connection change events will appear here
                chronologically while monitoring is active.
              </p>
            </div>
          ) : (
            <ol className="monitor-timeline">
              {events.map((event) => (
                <li
                  key={event.id}
                  className="monitor-event-item"
                  data-tone={event.tone}
                >
                  <div className="monitor-event-top">
                    <span className="monitor-event-time mono">
                      {event.timeLabel}
                    </span>
                    <span className="card-badge" data-tone={event.tone}>
                      {EVENT_LABELS[event.kind] || event.kind}
                    </span>
                    <span className="monitor-event-title">{event.title}</span>
                  </div>
                  <p className="monitor-event-detail">{event.detail}</p>
                </li>
              ))}
            </ol>
          )}
        </div>

        <p className="speedtest-disclaimer">
          Note: <code className="mono">navigator.onLine</code> only checks whether
          your device has a local network link (such as Wi-Fi or Ethernet) and does{' '}
          <strong>not</strong> guarantee working internet access behind captive
          portals, firewalls, or upstream outages. Additionally,{' '}
          <code className="mono">navigator.connection</code> is only supported in
          Chromium-based browsers, and <code className="mono">connection.type</code>{' '}
          is frequently omitted on desktop systems.
        </p>
      </div>
    </section>
  )
}

export default LiveMonitorSection
