export const METRIC_WEIGHTS = {
  download: 30,
  latency: 25,
  upload: 20,
  jitter: 15,
  stability: 10,
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function interpolateDown(value, breakpoints) {
  for (let i = 0; i < breakpoints.length; i += 1) {
    const [threshold, points] = breakpoints[i]
    if (value >= threshold) {
      if (i === 0) return points
      const [prevThreshold, prevPoints] = breakpoints[i - 1]
      const ratio = (value - threshold) / (prevThreshold - threshold)
      return points + ratio * (prevPoints - points)
    }
  }
  const [, lastPoints] = breakpoints[breakpoints.length - 1]
  return lastPoints
}

function interpolateLatencyOrJitter(value, breakpoints) {
  for (let i = 0; i < breakpoints.length; i += 1) {
    const [threshold, points] = breakpoints[i]
    if (value <= threshold) {
      if (i === 0) return points
      const [prevThreshold, prevPoints] = breakpoints[i - 1]
      const ratio = (value - prevThreshold) / (threshold - prevThreshold)
      return prevPoints - ratio * (prevPoints - points)
    }
  }
  const [, lastPoints] = breakpoints[breakpoints.length - 1]
  return lastPoints
}

export function classifyQualityScore(score) {
  if (score >= 80) return { label: 'Excellent', tone: 'ok' }
  if (score >= 60) return { label: 'Good', tone: 'info' }
  if (score >= 40) return { label: 'Fair', tone: 'warn' }
  return { label: 'Poor', tone: 'err' }
}

function assessDownload(downloadMbps) {
  const maxPoints = METRIC_WEIGHTS.download
  if (typeof downloadMbps !== 'number' || !Number.isFinite(downloadMbps)) {
    return {
      id: 'download',
      label: 'Download Speed',
      measured: false,
      valueText: 'Not measured',
      points: null,
      maxPoints,
      percent: 0,
      rating: 'Missing',
      tone: 'neutral',
      detail: 'Run the Internet Speed Test to measure download throughput.',
    }
  }

  const rawPoints = interpolateDown(downloadMbps, [
    [100, 30],
    [50, 26],
    [25, 22],
    [10, 16],
    [3, 10],
    [0, 3],
  ])
  const points = Math.round(clamp(rawPoints, 0, maxPoints))
  const percent = Math.round((points / maxPoints) * 100)
  const tier = classifyQualityScore(percent)

  return {
    id: 'download',
    label: 'Download Speed',
    measured: true,
    valueText: `${downloadMbps.toFixed(downloadMbps >= 100 ? 1 : 2)} Mbps`,
    points,
    maxPoints,
    percent,
    rating: tier.label,
    tone: tier.tone,
    detail:
      downloadMbps >= 25
        ? 'Sufficient for 4K streaming and large downloads.'
        : downloadMbps >= 10
          ? 'Adequate for HD streaming and general browsing.'
          : 'Constrained bandwidth; large downloads or HD streams may buffer.',
  }
}

function assessUpload(uploadMbps) {
  const maxPoints = METRIC_WEIGHTS.upload
  if (typeof uploadMbps !== 'number' || !Number.isFinite(uploadMbps)) {
    return {
      id: 'upload',
      label: 'Upload Speed',
      measured: false,
      valueText: 'Not measured',
      points: null,
      maxPoints,
      percent: 0,
      rating: 'Missing',
      tone: 'neutral',
      detail: 'Run the Internet Speed Test to measure upload throughput.',
    }
  }

  const rawPoints = interpolateDown(uploadMbps, [
    [50, 20],
    [20, 17],
    [10, 14],
    [3, 10],
    [1, 6],
    [0, 2],
  ])
  const points = Math.round(clamp(rawPoints, 0, maxPoints))
  const percent = Math.round((points / maxPoints) * 100)
  const tier = classifyQualityScore(percent)

  return {
    id: 'upload',
    label: 'Upload Speed',
    measured: true,
    valueText: `${uploadMbps.toFixed(uploadMbps >= 100 ? 1 : 2)} Mbps`,
    points,
    maxPoints,
    percent,
    rating: tier.label,
    tone: tier.tone,
    detail:
      uploadMbps >= 10
        ? 'Comfortable headroom for HD video calls and cloud uploads.'
        : uploadMbps >= 2
          ? 'Suitable for standard video calls and light file uploads.'
          : 'Low upload bandwidth; video calls or cloud backups may stall.',
  }
}

function assessLatency(latencyMs, latencySource) {
  const maxPoints = METRIC_WEIGHTS.latency
  if (typeof latencyMs !== 'number' || !Number.isFinite(latencyMs)) {
    return {
      id: 'latency',
      label: 'HTTP Latency',
      measured: false,
      valueText: 'Not measured',
      points: null,
      maxPoints,
      percent: 0,
      rating: 'Missing',
      tone: 'neutral',
      detail: 'Waiting for HTTP latency probe or speed test result.',
    }
  }

  const rawPoints = interpolateLatencyOrJitter(latencyMs, [
    [40, 25],
    [80, 21],
    [150, 15],
    [250, 9],
    [400, 4],
    [700, 1],
  ])
  const points = Math.round(clamp(rawPoints, 1, maxPoints))
  const percent = Math.round((points / maxPoints) * 100)
  const tier = classifyQualityScore(percent)
  const sourceNote =
    latencySource === 'speedtest'
      ? 'Warm multi-probe median'
      : 'Single HTTP RTT probe'

  return {
    id: 'latency',
    label: 'HTTP Latency',
    measured: true,
    valueText: `${Math.round(latencyMs)} ms`,
    points,
    maxPoints,
    percent,
    rating: tier.label,
    tone: tier.tone,
    detail: `${sourceNote} • ${
      latencyMs <= 100
        ? 'Responsive request turnaround.'
        : latencyMs <= 250
          ? 'Noticeable delay on interactive requests.'
          : 'High latency — likely noticeable lag.'
    }`,
  }
}

function assessJitter(jitterMs, latencySamples) {
  const maxPoints = METRIC_WEIGHTS.jitter
  if (typeof jitterMs !== 'number' || !Number.isFinite(jitterMs)) {
    return {
      id: 'jitter',
      label: 'Jitter',
      measured: false,
      valueText: 'Not measured',
      points: null,
      maxPoints,
      percent: 0,
      rating: 'Missing',
      tone: 'neutral',
      detail: 'Run the Internet Speed Test to measure multi-probe jitter.',
    }
  }

  const rawPoints = interpolateLatencyOrJitter(jitterMs, [
    [10, 15],
    [25, 12],
    [50, 8],
    [100, 4],
    [200, 1],
  ])
  const points = Math.round(clamp(rawPoints, 1, maxPoints))
  const percent = Math.round((points / maxPoints) * 100)
  const tier = classifyQualityScore(percent)
  const sampleCount = Array.isArray(latencySamples) ? latencySamples.length : 0

  return {
    id: 'jitter',
    label: 'Jitter',
    measured: true,
    valueText: `${jitterMs.toFixed(1)} ms`,
    points,
    maxPoints,
    percent,
    rating: tier.label,
    tone: tier.tone,
    detail:
      jitterMs <= 25
        ? `Steady timing across ${sampleCount || 'multiple'} probes.`
        : jitterMs <= 50
          ? 'Moderate timing variance between consecutive requests.'
          : 'High timing instability; real-time audio/video may stutter.',
  }
}

function assessStability({
  isOnline,
  hasNetworkError,
  hasLatencyError,
  hasSpeedTestError,
  jitterMs,
  latencyMs,
}) {
  const maxPoints = METRIC_WEIGHTS.stability

  if (!isOnline) {
    return {
      id: 'stability',
      label: 'Connectivity Stability',
      measured: true,
      valueText: 'Offline',
      points: 0,
      maxPoints,
      percent: 0,
      rating: 'Poor',
      tone: 'err',
      detail: 'Browser reports no active network connection.',
    }
  }

  let points = maxPoints
  const issues = []

  if (hasNetworkError) {
    points -= 4
    issues.push('IP lookup failed')
  }
  if (hasLatencyError) {
    points -= 2
    issues.push('latency probe failed')
  }
  if (hasSpeedTestError) {
    points -= 3
    issues.push('speed test failed')
  }
  if (
    typeof jitterMs === 'number' &&
    (jitterMs > 50 || (typeof latencyMs === 'number' && latencyMs > 0 && jitterMs / latencyMs > 0.35))
  ) {
    points -= 3
    issues.push('high latency variance')
  }

  points = clamp(Math.round(points), 0, maxPoints)
  const percent = Math.round((points / maxPoints) * 100)
  const tier = classifyQualityScore(percent)

  return {
    id: 'stability',
    label: 'Connectivity Stability',
    measured: true,
    valueText: issues.length === 0 ? 'Stable' : 'Degraded',
    points,
    maxPoints,
    percent,
    rating: tier.label,
    tone: tier.tone,
    detail:
      issues.length === 0
        ? 'Online with no endpoint errors or severe instability detected.'
        : `Issues observed: ${issues.join(', ')}.`,
  }
}

/**
 * Analyzes real NetCheck measurements to compute a transparent 0-100 score,
 * metric assessments, anomaly findings, and actionable recommendations.
 */
export function analyzeNetworkQuality({
  isOnline = true,
  latencyMs = null,
  latencySource = null,
  jitterMs = null,
  latencySamples = [],
  downloadMbps = null,
  uploadMbps = null,
  hasNetworkError = false,
  hasLatencyError = false,
  hasSpeedTestError = false,
} = {}) {
  const metrics = [
    assessDownload(downloadMbps),
    assessUpload(uploadMbps),
    assessLatency(latencyMs, latencySource),
    assessJitter(jitterMs, latencySamples),
    assessStability({
      isOnline,
      hasNetworkError,
      hasLatencyError,
      hasSpeedTestError,
      jitterMs,
      latencyMs,
    }),
  ]

  const measuredMetrics = metrics.filter((m) => m.measured)
  const missingMetrics = metrics.filter((m) => !m.measured).map((m) => m.label)

  const earnedPoints = measuredMetrics.reduce((sum, m) => sum + m.points, 0)
  const availableMaxPoints = measuredMetrics.reduce((sum, m) => sum + m.maxPoints, 0)

  const score = !isOnline
    ? 0
    : availableMaxPoints > 0
      ? Math.round((earnedPoints / availableMaxPoints) * 100)
      : 0

  const classification = !isOnline
    ? { label: 'Poor', tone: 'err' }
    : classifyQualityScore(score)

  const findings = []
  const recommendations = []

  if (!isOnline) {
    findings.push({
      id: 'offline',
      severity: 'err',
      title: 'No Active Internet Connection',
      explanation:
        'The browser reports an offline state, so external diagnostics and speed measurements cannot complete.',
    })
    recommendations.push(
      'Check Wi-Fi, Ethernet cable, or mobile data connectivity and ensure Airplane Mode is off.',
      'Once reconnected, click Refresh and run the Internet Speed Test.',
    )
  } else {
    if (typeof latencyMs === 'number' && latencyMs > 250) {
      findings.push({
        id: 'high-latency',
        severity: 'warn',
        title: `Unusually High Latency (${Math.round(latencyMs)} ms)`,
        explanation:
          'HTTP round-trip time exceeds 250 ms, which slows page navigation, API calls, and interactive video or gaming sessions.',
      })
      recommendations.push(
        'If you are using a VPN or proxy, try disconnecting or switching to a geographically closer server.',
        'Prefer 5 GHz Wi-Fi or wired Ethernet over congested 2.4 GHz Wi-Fi or weak cellular links.',
      )
    }

    const highJitter =
      typeof jitterMs === 'number' &&
      (jitterMs > 40 || (typeof latencyMs === 'number' && latencyMs > 0 && jitterMs / latencyMs > 0.3))

    if (highJitter) {
      findings.push({
        id: 'unstable-jitter',
        severity: 'warn',
        title: `Unstable Measurements / High Jitter (${jitterMs.toFixed(1)} ms)`,
        explanation:
          'Consecutive latency probes varied significantly, indicating packet queuing (bufferbloat), RF interference, or carrier congestion.',
      })
      recommendations.push(
        'Pause large downloads, cloud backups, or streaming on other devices to reduce router bufferbloat.',
        'Move closer to your Wi-Fi access point or switch to a wired Ethernet connection.',
      )
    }

    if (typeof downloadMbps === 'number' && downloadMbps < 10) {
      findings.push({
        id: 'slow-download',
        severity: 'warn',
        title: `Slow Download Speed (${downloadMbps.toFixed(2)} Mbps)`,
        explanation:
          'Measured download throughput is below 10 Mbps, which can cause buffering on HD/4K video and slow file transfers.',
      })
      recommendations.push(
        'Check for competing bandwidth-heavy downloads on your local network or retest closer to your router.',
      )
    }

    if (typeof uploadMbps === 'number' && uploadMbps < 2) {
      findings.push({
        id: 'slow-upload',
        severity: 'warn',
        title: `Slow Upload Speed (${uploadMbps.toFixed(2)} Mbps)`,
        explanation:
          'Measured upload throughput is under 2 Mbps, which may degrade video calls, screen sharing, and file uploads.',
      })
      recommendations.push(
        'Pause cloud sync tools (OneDrive, Google Drive, iCloud) during video meetings; note that mobile/DSL links are often asymmetric.',
      )
    }

    if (hasNetworkError || hasLatencyError || hasSpeedTestError) {
      findings.push({
        id: 'endpoint-errors',
        severity: 'err',
        title: 'Endpoint Reachability Issue',
        explanation:
          'Your device appears online locally, but one or more remote diagnostic requests failed, timed out, or were blocked.',
      })
      recommendations.push(
        'Verify that browser privacy/ad-block extensions, firewalls, or corporate DNS filters are not blocking diagnostic endpoints.',
      )
    }

    if (missingMetrics.length > 0) {
      findings.push({
        id: 'missing-metrics',
        severity: 'info',
        title: `Partial Analysis (${measuredMetrics.length}/5 Metrics Measured)`,
        explanation: `Missing metrics: ${missingMetrics.join(', ')}. The current score (${score}/100) is normalized strictly from available measurements.`,
      })
      recommendations.push(
        'Run the Internet Speed Test above to include download, upload, and multi-probe jitter in your overall score.',
      )
    }

    if (findings.length === 0) {
      findings.push({
        id: 'healthy',
        severity: 'ok',
        title: 'Healthy Connection Quality',
        explanation:
          'Latency, jitter, download/upload throughput, and connectivity stability are all performing cleanly with no bottlenecks detected.',
      })
      recommendations.push(
        'No network changes needed. Re-run diagnostics if you switch networks, enable a VPN, or notice slowdowns later.',
      )
    }
  }

  return {
    score,
    classification,
    isPartial: missingMetrics.length > 0,
    measuredCount: measuredMetrics.length,
    totalMetrics: metrics.length,
    earnedPoints,
    availableMaxPoints,
    totalPossiblePoints: 100,
    coveragePercent: availableMaxPoints,
    missingMetrics,
    metrics,
    findings,
    recommendations,
  }
}
