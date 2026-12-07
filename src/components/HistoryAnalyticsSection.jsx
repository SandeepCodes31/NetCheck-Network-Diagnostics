import { useMemo, useState } from 'react'
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  HISTORY_RANGES,
  formatChartLabel,
  formatSessionDateTime,
} from '../utils/historyAnalytics'
import { ActivityIcon, AlertIcon, ClockIcon, TrashIcon } from './Icons'

function getQualityTone(score) {
  if (score >= 80) return 'ok'
  if (score >= 60) return 'info'
  if (score >= 40) return 'warn'
  return 'err'
}

const TOOLTIP_STYLE = {
  backgroundColor: 'var(--color-surface)',
  border: '1px solid var(--color-border)',
  borderRadius: 'var(--radius-sm)',
  color: 'var(--color-text)',
  fontSize: '0.8125rem',
}

function HistoryAnalyticsSection({ history }) {
  const {
    records,
    filteredRecords,
    stats,
    range,
    setRange,
    hadCorruption,
    dismissCorruptionNotice,
    deleteSession,
    clearHistory,
  } = history

  const [confirmClear, setConfirmClear] = useState(false)

  const chartData = useMemo(() => {
    return [...filteredRecords]
      .sort((a, b) => a.timestamp - b.timestamp)
      .map((item) => ({
        ...item,
        timeLabel: formatChartLabel(item.timestamp, range),
        fullTime: formatSessionDateTime(item.timestamp),
      }))
  }, [filteredRecords, range])

  const activeRangeLabel =
    HISTORY_RANGES.find((r) => r.id === range)?.label || 'Selected range'

  function handleClearClick() {
    if (!confirmClear) {
      setConfirmClear(true)
      return
    }
    clearHistory()
    setConfirmClear(false)
  }

  return (
    <section className="section-block" aria-labelledby="history-analytics-heading">
      <div className="section-header">
        <h2 id="history-analytics-heading" className="section-title">
          Network History &amp; Analytics
        </h2>
        <span className="section-note">
          {filteredRecords.length} shown • {records.length} stored locally
        </span>
      </div>

      <div className="history-panel">
        <div className="history-toolbar">
          <div className="history-filters" role="group" aria-label="Time range filter">
            {HISTORY_RANGES.map((option) => (
              <button
                key={option.id}
                type="button"
                className={`btn history-filter-btn ${range === option.id ? 'history-filter-active' : ''}`.trim()}
                aria-pressed={range === option.id}
                onClick={() => {
                  setRange(option.id)
                  setConfirmClear(false)
                }}
              >
                {option.label}
              </button>
            ))}
          </div>

          <div className="history-clear-group">
            {confirmClear ? (
              <>
                <button
                  type="button"
                  className="btn btn-cancel"
                  onClick={handleClearClick}
                >
                  Confirm Clear All
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={() => setConfirmClear(false)}
                >
                  Cancel
                </button>
              </>
            ) : (
              <button
                type="button"
                className="btn"
                onClick={handleClearClick}
                disabled={records.length === 0}
              >
                <TrashIcon size={15} />
                <span>Clear History</span>
              </button>
            )}
          </div>
        </div>

        {hadCorruption ? (
          <div className="error-banner" role="status">
            <div className="error-banner-content">
              <span className="error-banner-icon">
                <AlertIcon size={18} />
              </span>
              <div>
                <p className="error-banner-title">Corrupted history recovered</p>
                <p className="error-banner-message">
                  Invalid or damaged entries in localStorage were safely discarded.
                </p>
              </div>
            </div>
            <button
              type="button"
              className="btn"
              onClick={dismissCorruptionNotice}
            >
              Dismiss
            </button>
          </div>
        ) : null}

        <div className="history-stats-grid">
          <div className="device-item">
            <div className="device-label">
              <ClockIcon size={15} />
              <span>Average Latency</span>
            </div>
            <p className="speedtest-metric-value mono">
              {stats.avgLatencyMs !== null ? `${stats.avgLatencyMs} ms` : '—'}
            </p>
            <p className="info-card-subtext">{activeRangeLabel}</p>
          </div>

          <div className="device-item">
            <div className="device-label">
              <ActivityIcon size={15} />
              <span>Average Download Speed</span>
            </div>
            <p className="speedtest-metric-value mono">
              {stats.avgDownloadMbps !== null ? `${stats.avgDownloadMbps} Mbps` : '—'}
            </p>
            <p className="info-card-subtext">
              {stats.count > 0 ? `Across ${stats.count} sessions` : activeRangeLabel}
            </p>
          </div>

          <div className="device-item">
            <div className="device-label">
              <ActivityIcon size={15} />
              <span>Best Recorded Speed</span>
            </div>
            <p className="speedtest-metric-value mono">
              {stats.bestDownloadMbps !== null ? `${stats.bestDownloadMbps} Mbps` : '—'}
            </p>
            <p className="info-card-subtext">Peak download in {activeRangeLabel.toLowerCase()}</p>
          </div>
        </div>

        {records.length === 0 ? (
          <div className="history-empty">
            <p className="history-empty-title">No diagnostic history yet</p>
            <p className="history-empty-body">
              Completed speed tests are automatically saved here so you can track
              latency, jitter, throughput, and quality scores over time.
            </p>
          </div>
        ) : filteredRecords.length === 0 ? (
          <div className="history-empty">
            <p className="history-empty-title">
              No sessions recorded for {activeRangeLabel}
            </p>
            <p className="history-empty-body">
              Select Last 7 Days or Last 30 Days to view older diagnostic sessions.
            </p>
          </div>
        ) : (
          <>
            <div className="history-charts-grid">
              <div className="history-chart-card">
                <h3 className="history-chart-title">
                  Throughput Trend (Mbps)
                </h3>
                <div className="history-chart-container">
                  <ResponsiveContainer width="100%" height={240} minWidth={0}>
                    <LineChart
                      data={chartData}
                      margin={{ top: 8, right: 12, left: 0, bottom: 4 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="var(--color-border)"
                      />
                      <XAxis
                        dataKey="timeLabel"
                        stroke="var(--color-text-muted)"
                        fontSize={12}
                      />
                      <YAxis
                        stroke="var(--color-text-muted)"
                        fontSize={12}
                        width={42}
                      />
                      <Tooltip
                        contentStyle={TOOLTIP_STYLE}
                        labelFormatter={(_label, payload) =>
                          payload?.[0]?.payload?.fullTime || _label
                        }
                      />
                      <Legend wrapperStyle={{ fontSize: '0.8125rem' }} />
                      <Line
                        type="monotone"
                        dataKey="downloadMbps"
                        name="Download (Mbps)"
                        stroke="var(--color-cyan)"
                        strokeWidth={2}
                        dot={{ r: 3 }}
                        activeDot={{ r: 5 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="uploadMbps"
                        name="Upload (Mbps)"
                        stroke="var(--color-status-ok)"
                        strokeWidth={2}
                        dot={{ r: 3 }}
                        activeDot={{ r: 5 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="history-chart-card">
                <h3 className="history-chart-title">
                  Latency, Jitter (ms) &amp; Quality Score
                </h3>
                <div className="history-chart-container">
                  <ResponsiveContainer width="100%" height={240} minWidth={0}>
                    <LineChart
                      data={chartData}
                      margin={{ top: 8, right: 12, left: 0, bottom: 4 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="var(--color-border)"
                      />
                      <XAxis
                        dataKey="timeLabel"
                        stroke="var(--color-text-muted)"
                        fontSize={12}
                      />
                      <YAxis
                        yAxisId="ms"
                        stroke="var(--color-text-muted)"
                        fontSize={12}
                        width={42}
                      />
                      <YAxis
                        yAxisId="score"
                        orientation="right"
                        domain={[0, 100]}
                        stroke="var(--color-text-muted)"
                        fontSize={12}
                        width={36}
                      />
                      <Tooltip
                        contentStyle={TOOLTIP_STYLE}
                        labelFormatter={(_label, payload) =>
                          payload?.[0]?.payload?.fullTime || _label
                        }
                      />
                      <Legend wrapperStyle={{ fontSize: '0.8125rem' }} />
                      <Line
                        yAxisId="ms"
                        type="monotone"
                        dataKey="latencyMs"
                        name="Latency (ms)"
                        stroke="var(--color-blue)"
                        strokeWidth={2}
                        dot={{ r: 3 }}
                      />
                      <Line
                        yAxisId="ms"
                        type="monotone"
                        dataKey="jitterMs"
                        name="Jitter (ms)"
                        stroke="var(--color-status-warn)"
                        strokeWidth={2}
                        dot={{ r: 3 }}
                      />
                      <Line
                        yAxisId="score"
                        type="monotone"
                        dataKey="qualityScore"
                        name="Quality (0-100)"
                        stroke="#a78bfa"
                        strokeWidth={2}
                        dot={{ r: 3 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>

            <div
              tabIndex={0}
              role="region"
              aria-labelledby="history-table-caption"
              className="history-table-wrapper"
            >
              <table className="history-table">
                <caption id="history-table-caption" className="visually-hidden">
                  Previous network diagnostic sessions
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Timestamp</th>
                    <th scope="col">Download</th>
                    <th scope="col">Upload</th>
                    <th scope="col">Latency</th>
                    <th scope="col">Jitter</th>
                    <th scope="col">Quality</th>
                    <th scope="col">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRecords.map((row) => (
                    <tr key={row.id}>
                      <th scope="row" className="mono">
                        {formatSessionDateTime(row.timestamp)}
                      </th>
                      <td className="mono">{row.downloadMbps} Mbps</td>
                      <td className="mono">{row.uploadMbps} Mbps</td>
                      <td className="mono">{row.latencyMs} ms</td>
                      <td className="mono">{row.jitterMs} ms</td>
                      <td>
                        <span
                          className="card-badge mono"
                          data-tone={getQualityTone(row.qualityScore)}
                        >
                          {row.qualityScore} · {row.qualityLabel}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="copy-btn history-delete-btn"
                          onClick={() => deleteSession(row.id)}
                          aria-label={`Delete session from ${formatSessionDateTime(row.timestamp)}`}
                        >
                          <TrashIcon size={14} />
                          <span>Delete</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </section>
  )
}

export default HistoryAnalyticsSection
