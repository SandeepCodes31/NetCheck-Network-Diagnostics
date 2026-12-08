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
import { AlertIcon, TrashIcon } from './Icons'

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
    <div className="view-stack">
      <div className="panel-card">
        <div className="toolbar-row">
          <div className="segmented-row" role="group" aria-label="Time range filter">
            {HISTORY_RANGES.map((option) => (
              <button
                key={option.id}
                type="button"
                className={`btn btn-sm ${range === option.id ? 'btn-active-outline' : ''}`.trim()}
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

          <div className="toolbar-actions">
            <span className="status-pill" data-tone="neutral">
              {filteredRecords.length} shown · {records.length} stored
            </span>

            {confirmClear ? (
              <>
                <button
                  type="button"
                  className="btn btn-danger"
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
          <div className="alert-strip" data-tone="warn" role="status">
            <div className="alert-strip-content">
              <AlertIcon size={17} />
              <div>
                <p className="alert-strip-title">Corrupted history recovered</p>
                <p className="alert-strip-text">
                  Invalid entries found in localStorage were safely discarded.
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
      </div>

      {/* Compact 3-stat strip */}
      <section className="panel-card panel-card-flush" aria-labelledby="history-stats-heading">
        <h2 id="history-stats-heading" className="visually-hidden">
          Historical summary metrics
        </h2>
        <div className="summary-matrix summary-matrix-three">
          <div className="summary-cell">
            <span className="summary-label">Average Latency</span>
            <p className="summary-value mono">
              {stats.avgLatencyMs !== null ? `${stats.avgLatencyMs} ms` : '—'}
            </p>
            <p className="summary-meta">{activeRangeLabel}</p>
          </div>

          <div className="summary-cell">
            <span className="summary-label">Average Download Speed</span>
            <p className="summary-value mono">
              {stats.avgDownloadMbps !== null ? `${stats.avgDownloadMbps} Mbps` : '—'}
            </p>
            <p className="summary-meta">
              {stats.count > 0 ? `Across ${stats.count} sessions` : activeRangeLabel}
            </p>
          </div>

          <div className="summary-cell">
            <span className="summary-label">Best Recorded Speed</span>
            <p className="summary-value mono">
              {stats.bestDownloadMbps !== null ? `${stats.bestDownloadMbps} Mbps` : '—'}
            </p>
            <p className="summary-meta">Peak download in {activeRangeLabel.toLowerCase()}</p>
          </div>
        </div>
      </section>

      {records.length === 0 ? (
        <div className="panel-card">
          <div className="empty-state-box">
            <p className="empty-state-title">No diagnostic history yet</p>
            <p className="empty-state-body">
              Completed speed tests are automatically saved locally in your browser so you can
              compare latency, jitter, download/upload speeds, and quality scores over time.
            </p>
          </div>
        </div>
      ) : filteredRecords.length === 0 ? (
        <div className="panel-card">
          <div className="empty-state-box">
            <p className="empty-state-title">
              No sessions recorded for {activeRangeLabel}
            </p>
            <p className="empty-state-body">
              Select Last 7 Days or Last 30 Days to inspect older diagnostic runs.
            </p>
          </div>
        </div>
      ) : (
        <>
          <div className="two-col-grid">
            <section className="panel-card" aria-labelledby="chart-throughput-heading">
              <div className="panel-card-header">
                <h3 id="chart-throughput-heading" className="panel-card-title">
                  Throughput Trend (Mbps)
                </h3>
                <span className="panel-card-caption">Download vs. Upload</span>
              </div>

              <div className="chart-frame">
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
                      stroke="var(--color-blue)"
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
            </section>

            <section className="panel-card" aria-labelledby="chart-stability-heading">
              <div className="panel-card-header">
                <h3 id="chart-stability-heading" className="panel-card-title">
                  Latency, Jitter &amp; Quality Trend
                </h3>
                <span className="panel-card-caption">ms (left) · 0–100 (right)</span>
              </div>

              <div className="chart-frame">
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
                      stroke="var(--color-cyan)"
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
                      stroke="#8b5cf6"
                      strokeWidth={2}
                      dot={{ r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          <section className="panel-card panel-card-flush" aria-labelledby="history-table-caption">
            <div className="panel-section-bar">
              <h3 id="history-table-caption" className="panel-card-title">
                Recorded Diagnostic Sessions
              </h3>
              <span className="panel-card-caption">Stored locally in browser storage</span>
            </div>

            <div
              tabIndex={0}
              role="region"
              aria-labelledby="history-table-caption"
              className="table-scroll"
            >
              <table className="data-table">
                <caption className="visually-hidden">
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
                          className="status-pill mono"
                          data-tone={getQualityTone(row.qualityScore)}
                        >
                          {row.qualityScore} · {row.qualityLabel}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="copy-btn btn-subtle-danger"
                          onClick={() => deleteSession(row.id)}
                          aria-label={`Delete session from ${formatSessionDateTime(row.timestamp)}`}
                        >
                          <TrashIcon size={13} />
                          <span>Delete</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  )
}

export default HistoryAnalyticsSection
