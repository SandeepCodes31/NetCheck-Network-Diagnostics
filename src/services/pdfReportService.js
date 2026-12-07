import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'

function formatReportDate(date) {
  return date.toLocaleString([], {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

function buildFilename(date) {
  const yyyy = date.getFullYear()
  const mm = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')
  const hh = String(date.getHours()).padStart(2, '0')
  const min = String(date.getMinutes()).padStart(2, '0')
  return `netcheck-diagnostic-report-${yyyy}-${mm}-${dd}_${hh}-${min}.pdf`
}

function formatCoordinates(networkInfo) {
  if (
    typeof networkInfo?.latitude === 'number' &&
    Number.isFinite(networkInfo.latitude) &&
    typeof networkInfo?.longitude === 'number' &&
    Number.isFinite(networkInfo.longitude)
  ) {
    return `${networkInfo.latitude.toFixed(4)}, ${networkInfo.longitude.toFixed(4)}`
  }
  return 'Unavailable'
}

function formatLocationSummary(networkInfo) {
  if (!networkInfo) return 'Unavailable'
  const parts = [
    networkInfo.city,
    networkInfo.region,
    networkInfo.country
      ? networkInfo.countryCode
        ? `${networkInfo.country} (${networkInfo.countryCode})`
        : networkInfo.country
      : null,
  ].filter(Boolean)
  const base = parts.length > 0 ? parts.join(', ') : 'Unavailable'
  return networkInfo.postal ? `${base} • Postal: ${networkInfo.postal}` : base
}

/**
 * Normalizes live NetCheck application state into structured PDF report sections.
 * Missing or unavailable fields are labeled explicitly rather than using fake values.
 */
export function buildDiagnosticReportData({
  networkInfo = null,
  isOnline = true,
  networkError = null,
  latency = {},
  speedTest = {},
  qualityAnalysis = null,
  connection = {},
  deviceInfo = {},
  generatedAt = new Date(),
} = {}) {
  const generatedAtDisplay = formatReportDate(generatedAt)
  const filename = buildFilename(generatedAt)

  const ispSummary = networkInfo?.isp
    ? networkInfo.asn
      ? `${networkInfo.isp} (${networkInfo.asn})`
      : networkInfo.isp
    : 'Unavailable'

  const connectionSummary = connection?.supported
    ? `${connection.effectiveType || 'Not supported'} • Downlink: ${connection.downlink || 'Not supported'} • RTT: ${connection.rtt || 'Not supported'} • Save Data: ${connection.saveData || 'Not supported'}`
    : 'Not supported by this browser'

  const summaryRows = [
    ['Public IP Address', networkInfo?.ip || 'Unavailable'],
    ['IP Version', networkInfo?.ipVersion || 'Unavailable'],
    ['ISP Provider', ispSummary],
    ['Approximate Location', formatLocationSummary(networkInfo)],
    ['Coordinates (Lat, Lon)', formatCoordinates(networkInfo)],
    ['IP Timezone', networkInfo?.timezone || 'Unavailable'],
    ['Browser Connectivity', isOnline ? 'Online (local interface active)' : 'Offline'],
    ['Network Information API', connectionSummary],
    [
      'Lookup Source / Status',
      networkError
        ? `Error: ${networkError}`
        : networkInfo?.source || 'Unavailable',
    ],
  ]

  const probeLatencyText = !isOnline
    ? 'Offline'
    : typeof latency?.result?.latencyMs === 'number'
      ? `${latency.result.latencyMs} ms (${latency.result.category} • via ${latency.result.endpoint} at ${latency.result.measuredAt})`
      : latency?.isTesting
        ? 'Testing in progress'
        : latency?.error || 'Unavailable'

  const st = speedTest?.results || {}
  const speedTestLatencyText =
    typeof st.latencyMs === 'number'
      ? `${st.latencyMs} ms (median across ${st.latencySamples?.length || 0} probes)`
      : 'Not measured (Run Speed Test)'
  const jitterText =
    typeof st.jitterMs === 'number'
      ? `${st.jitterMs.toFixed(1)} ms`
      : 'Not measured (Run Speed Test)'
  const downloadText =
    typeof st.downloadMbps === 'number'
      ? `${st.downloadMbps.toFixed(2)} Mbps`
      : 'Not measured (Run Speed Test)'
  const uploadText =
    typeof st.uploadMbps === 'number'
      ? `${st.uploadMbps.toFixed(2)} Mbps`
      : 'Not measured (Run Speed Test)'

  const performanceRows = [
    ['HTTP Latency (Single Probe)', probeLatencyText],
    ['HTTP Latency (Speed Test Median)', speedTestLatencyText],
    ['Jitter (Latency Variation)', jitterText],
    ['Download Speed', downloadText],
    ['Upload Speed', uploadText],
    [
      'Speed Test Metadata',
      st.testedAt
        ? `${st.endpoint || 'speed.cloudflare.com'} • Tested at ${st.testedAt}`
        : 'Not yet executed in this session',
    ],
  ]

  const qualitySummary = qualityAnalysis
    ? `${qualityAnalysis.score} / 100 — ${qualityAnalysis.classification?.label || 'Unknown'} (${qualityAnalysis.measuredCount}/${qualityAnalysis.totalMetrics} metrics • ${qualityAnalysis.coveragePercent}% weight covered)`
    : 'Unavailable'

  const qualityMetricRows = Array.isArray(qualityAnalysis?.metrics)
    ? qualityAnalysis.metrics.map((metric) => [
        metric.label,
        metric.valueText,
        metric.measured
          ? `${metric.points} / ${metric.maxPoints}`
          : `— / ${metric.maxPoints}`,
        metric.rating,
        metric.detail,
      ])
    : [['Quality Metrics', 'Unavailable', '—', '—', 'No quality data available.']]

  const findingRows = Array.isArray(qualityAnalysis?.findings)
    ? qualityAnalysis.findings.map((f) => [
        f.severity.toUpperCase(),
        f.title,
        f.explanation,
      ])
    : [['INFO', 'No findings', 'No diagnostic findings recorded.']]

  const recommendationItems = Array.isArray(qualityAnalysis?.recommendations)
    ? qualityAnalysis.recommendations
    : ['Run diagnostics when online to generate tailored recommendations.']

  const deviceRows = [
    ['Browser Name', deviceInfo?.browser || 'Unavailable'],
    ['Operating System', deviceInfo?.os || 'Unavailable'],
    ['Browser Timezone (Intl)', deviceInfo?.timezone || 'Unavailable'],
    ['User Agent', deviceInfo?.userAgent || 'Unavailable'],
  ]

  return {
    generatedAtDisplay,
    generatedAtIso: generatedAt.toISOString(),
    filename,
    summaryRows,
    performanceRows,
    qualitySummary,
    qualityMetricRows,
    findingRows,
    recommendationItems,
    deviceRows,
  }
}

function ensureSpace(doc, currentY, neededHeight) {
  const pageHeight = doc.internal.pageSize.getHeight()
  if (currentY + neededHeight > pageHeight - 22) {
    doc.addPage()
    return 18
  }
  return currentY
}

function addSectionHeading(doc, title, y) {
  const nextY = ensureSpace(doc, y, 22)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(12)
  doc.setTextColor(15, 23, 42)
  doc.text(title, 14, nextY)
  doc.setDrawColor(56, 189, 248)
  doc.setLineWidth(0.5)
  doc.line(14, nextY + 2, 196, nextY + 2)
  return nextY + 6
}

/**
 * Builds the jsPDF document instance from normalized diagnostic report data.
 */
export function createDiagnosticPdfDocument(reportData) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  })

  // Header banner
  doc.setFillColor(11, 17, 32)
  doc.rect(0, 0, 210, 30, 'F')
  doc.setFillColor(34, 211, 238)
  doc.rect(0, 29, 210, 1.5, 'F')

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(18)
  doc.setTextColor(241, 245, 249)
  doc.text('NetCheck Diagnostic Report', 14, 14)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9.5)
  doc.setTextColor(148, 163, 184)
  doc.text(
    `Network Information, Performance & Environment Summary  |  Generated: ${reportData.generatedAtDisplay}`,
    14,
    22,
  )

  let cursorY = 40

  // Section 1: Network & Geolocation
  cursorY = addSectionHeading(doc, '1. Network & Geolocation Summary', cursorY)
  autoTable(doc, {
    startY: cursorY,
    head: [['Metric', 'Measured Value']],
    body: reportData.summaryRows,
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5, textColor: [15, 23, 42] },
    headStyles: { fillColor: [15, 23, 42], textColor: [241, 245, 249] },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 52 } },
    margin: { left: 14, right: 14 },
  })
  cursorY = doc.lastAutoTable.finalY + 9

  // Section 2: Latency, Jitter & Speed Test
  cursorY = addSectionHeading(doc, '2. Latency, Jitter & Speed Test Results', cursorY)
  autoTable(doc, {
    startY: cursorY,
    head: [['Measurement', 'Result']],
    body: reportData.performanceRows,
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5, textColor: [15, 23, 42] },
    headStyles: { fillColor: [15, 23, 42], textColor: [241, 245, 249] },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 60 } },
    margin: { left: 14, right: 14 },
  })
  cursorY = doc.lastAutoTable.finalY + 9

  // Section 3: Network Quality Analysis
  cursorY = addSectionHeading(doc, '3. Network Quality Analysis', cursorY)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(9.5)
  doc.setTextColor(2, 132, 199)
  doc.text(`Overall Score: ${reportData.qualitySummary}`, 14, cursorY + 2)
  cursorY += 6

  autoTable(doc, {
    startY: cursorY,
    head: [['Dimension', 'Measured', 'Points', 'Rating', 'Assessment']],
    body: reportData.qualityMetricRows,
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 2.2, textColor: [15, 23, 42] },
    headStyles: { fillColor: [15, 23, 42], textColor: [241, 245, 249] },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 34 },
      1: { cellWidth: 26 },
      2: { cellWidth: 20 },
      3: { cellWidth: 20 },
    },
    margin: { left: 14, right: 14 },
  })
  cursorY = doc.lastAutoTable.finalY + 9

  // Section 4: Findings & Recommendations
  cursorY = addSectionHeading(
    doc,
    '4. Diagnostic Findings & Recommendations',
    cursorY,
  )
  autoTable(doc, {
    startY: cursorY,
    head: [['Severity', 'Finding', 'Explanation']],
    body: reportData.findingRows,
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 2.2, textColor: [15, 23, 42] },
    headStyles: { fillColor: [15, 23, 42], textColor: [241, 245, 249] },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 20 },
      1: { fontStyle: 'bold', cellWidth: 46 },
    },
    margin: { left: 14, right: 14 },
  })
  cursorY = doc.lastAutoTable.finalY + 6

  const recommendationRows = reportData.recommendationItems.map((rec, index) => [
    String(index + 1),
    rec,
  ])
  autoTable(doc, {
    startY: cursorY,
    head: [['#', 'Practical Recommendation']],
    body: recommendationRows,
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.3, textColor: [15, 23, 42] },
    headStyles: { fillColor: [30, 41, 59], textColor: [241, 245, 249] },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 10 } },
    margin: { left: 14, right: 14 },
  })
  cursorY = doc.lastAutoTable.finalY + 9

  // Section 5: Client & Browser Environment
  cursorY = addSectionHeading(doc, '5. Client & Browser Environment', cursorY)
  autoTable(doc, {
    startY: cursorY,
    head: [['Property', 'Value']],
    body: reportData.deviceRows,
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5, textColor: [15, 23, 42] },
    headStyles: { fillColor: [15, 23, 42], textColor: [241, 245, 249] },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 52 } },
    margin: { left: 14, right: 14 },
  })

  // Stamp footer on every page
  const pageCount = doc.getNumberOfPages()
  const pageHeight = doc.internal.pageSize.getHeight()
  for (let p = 1; p <= pageCount; p += 1) {
    doc.setPage(p)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7.5)
    doc.setTextColor(100, 116, 139)
    doc.text(
      'NetCheck v0.1.0 • IP geolocation is approximate; browser HTTP latency differs from ICMP ping.',
      14,
      pageHeight - 9,
    )
    doc.text(`Page ${p} of ${pageCount}`, 196, pageHeight - 9, {
      align: 'right',
    })
  }

  return doc
}

/**
 * Generates and downloads a PDF diagnostic report containing live NetCheck data.
 */
export function downloadDiagnosticPdfReport(diagnosticInput) {
  const reportData = buildDiagnosticReportData(diagnosticInput)
  const doc = createDiagnosticPdfDocument(reportData)
  doc.save(reportData.filename)
  return reportData
}
