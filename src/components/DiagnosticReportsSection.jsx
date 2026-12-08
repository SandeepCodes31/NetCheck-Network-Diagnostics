import { useState } from 'react'
import { buildDiagnosticReportData } from '../services/pdfReportService'
import DownloadReportButton from './DownloadReportButton'
import { CheckIcon, FileTextIcon } from './Icons'

function ReportPreviewTable({ id, title, rows, badgeText }) {
  return (
    <section className="panel-card panel-card-flush" aria-labelledby={id}>
      <div className="panel-section-bar">
        <h3 id={id} className="panel-card-title">
          {title}
        </h3>
        {badgeText ? (
          <span className="status-pill" data-tone="neutral">
            {badgeText}
          </span>
        ) : null}
      </div>

      <div tabIndex={0} role="region" aria-labelledby={id} className="table-scroll">
        <table className="data-table data-table-kv">
          <caption className="visually-hidden">{title}</caption>
          <thead>
            <tr>
              <th scope="col">Metric</th>
              <th scope="col">Captured Value</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, value]) => (
              <tr key={label}>
                <th scope="row">{label}</th>
                <td className="mono cell-wrap">{value}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function getFindingTone(severity) {
  const norm = String(severity || '').toUpperCase()
  if (norm === 'ERR' || norm === 'CRITICAL') return 'err'
  if (norm === 'WARN' || norm === 'WARNING') return 'warn'
  if (norm === 'OK' || norm === 'HEALTHY') return 'ok'
  return 'info'
}

function DiagnosticReportsSection({
  networkInfo,
  isOnline,
  networkError,
  latency,
  speedTest,
  qualityAnalysis,
  connection,
  deviceInfo,
  onDownloadReport,
}) {
  const [previewDate] = useState(() => new Date())

  const reportData = buildDiagnosticReportData({
    networkInfo,
    isOnline,
    networkError,
    latency,
    speedTest,
    qualityAnalysis,
    connection,
    deviceInfo,
    generatedAt: previewDate,
  })

  return (
    <div className="view-stack">
      <div className="panel-card">
        <div className="toolbar-row">
          <div className="toolbar-copy">
            <div className="toolbar-title-line">
              <FileTextIcon size={17} />
              <h2 className="panel-heading">Diagnostic Report Export</h2>
            </div>
            <p className="panel-subtitle">
              Compiles live network telemetry, latest speed/latency measurements,
              weighted quality scores, findings, recommendations, and client metadata
              into a multi-section A4 PDF (<code className="mono">{reportData.filename}</code>).
            </p>
          </div>

          <div className="toolbar-actions">
            <DownloadReportButton
              onDownload={onDownloadReport}
              variant="primary"
            />
          </div>
        </div>
      </div>

      <div className="two-col-grid">
        <ReportPreviewTable
          id="report-sec-1"
          title="1. Network & Geolocation Summary"
          rows={reportData.summaryRows}
          badgeText="Live WAN"
        />
        <ReportPreviewTable
          id="report-sec-2"
          title="2. Latency, Jitter & Speed Test"
          rows={reportData.performanceRows}
          badgeText="Measured"
        />
      </div>

      <div className="two-col-grid">
        <ReportPreviewTable
          id="report-sec-3"
          title="3. Network Quality Breakdown"
          rows={reportData.qualityMetricRows.map(([label, value, pts, rating]) => [
            label,
            `${value} (${pts} · ${rating})`,
          ])}
          badgeText={qualityAnalysis.classification.label}
        />
        <ReportPreviewTable
          id="report-sec-5"
          title="5. Client & Browser Environment"
          rows={reportData.deviceRows}
          badgeText="Browser API"
        />
      </div>

      <div className="two-col-grid">
        <section className="panel-card panel-card-flush" aria-labelledby="report-sec-4">
          <div className="panel-section-bar">
            <h3 id="report-sec-4" className="panel-card-title">
              4. Diagnostic Findings Included in Export
            </h3>
            <span className="status-pill" data-tone="neutral">
              {reportData.findingRows.length} findings
            </span>
          </div>

          <div tabIndex={0} role="region" aria-labelledby="report-sec-4" className="table-scroll">
            <table className="data-table">
              <caption className="visually-hidden">Diagnostic findings summary</caption>
              <thead>
                <tr>
                  <th scope="col">Severity</th>
                  <th scope="col">Finding</th>
                  <th scope="col">Details</th>
                </tr>
              </thead>
              <tbody>
                {reportData.findingRows.map(([severity, title, detail]) => (
                  <tr key={title}>
                    <td>
                      <span className="status-pill" data-tone={getFindingTone(severity)}>
                        {severity}
                      </span>
                    </td>
                    <td>{title}</td>
                    <td className="text-muted">{detail}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel-card" aria-labelledby="report-sec-recs">
          <div className="panel-card-header">
            <h3 id="report-sec-recs" className="panel-card-title">
              Recommendations Included in Export
            </h3>
            <span className="status-pill" data-tone="neutral">
              {reportData.recommendationItems.length} steps
            </span>
          </div>

          <ul className="recommendations-list">
            {reportData.recommendationItems.map((rec) => (
              <li key={rec} className="recommendation-row">
                <span className="recommendation-icon" aria-hidden="true">
                  <CheckIcon size={14} />
                </span>
                <span>{rec}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}

export default DiagnosticReportsSection
