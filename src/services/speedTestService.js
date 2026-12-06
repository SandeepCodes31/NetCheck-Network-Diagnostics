const SPEED_ENDPOINT_BASE = 'https://speed.cloudflare.com'
const DEFAULT_REQUEST_TIMEOUT_MS = 15000
const LATENCY_PROBE_COUNT = 6
const DOWNLOAD_STAGES = [500_000, 2_000_000, 5_000_000]
const UPLOAD_STAGES = [262_144, 1_048_576, 2_097_152]
const SLOW_STAGE_THRESHOLD_MS = 4000

function getNow() {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now()
  }
  return Date.now()
}

function createNonce() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export function calculateMbps(bytes, elapsedMs) {
  if (!Number.isFinite(bytes) || !Number.isFinite(elapsedMs) || bytes <= 0 || elapsedMs <= 0) {
    return 0
  }
  const bitsPerSecond = (bytes * 8) / (elapsedMs / 1000)
  return Math.round((bitsPerSecond / 1_000_000) * 100) / 100
}

export function calculateMedian(values) {
  if (!Array.isArray(values) || values.length === 0) return null
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  if (sorted.length % 2 === 0) {
    return Math.round((sorted[mid - 1] + sorted[mid]) / 2)
  }
  return Math.round(sorted[mid])
}

export function calculateJitter(samples) {
  if (!Array.isArray(samples) || samples.length < 2) return 0
  let totalDiff = 0
  for (let i = 1; i < samples.length; i += 1) {
    totalDiff += Math.abs(samples[i] - samples[i - 1])
  }
  return Math.round((totalDiff / (samples.length - 1)) * 10) / 10
}

function createRequestSignal(externalSignal, timeoutMs) {
  const controller = new AbortController()
  let timedOut = false

  const timeoutId = setTimeout(() => {
    timedOut = true
    controller.abort(new DOMException('Speed test request timed out', 'TimeoutError'))
  }, timeoutMs)

  function handleExternalAbort() {
    controller.abort(externalSignal?.reason)
  }

  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort(externalSignal.reason)
    } else {
      externalSignal.addEventListener('abort', handleExternalAbort, { once: true })
    }
  }

  return {
    signal: controller.signal,
    didTimeOut: () => timedOut,
    cleanup() {
      clearTimeout(timeoutId)
      if (externalSignal) {
        externalSignal.removeEventListener('abort', handleExternalAbort)
      }
    },
  }
}

async function fetchWithTiming(url, options, externalSignal, timeoutMs) {
  const { signal, didTimeOut, cleanup } = createRequestSignal(
    externalSignal,
    timeoutMs,
  )

  try {
    const response = await fetch(url, {
      ...options,
      cache: 'no-store',
      signal,
    })

    if (!response.ok) {
      throw new Error(`HTTP ${response.status} from ${new URL(url).hostname}`)
    }

    return response
  } catch (error) {
    if (externalSignal?.aborted) {
      throw error
    }
    if (didTimeOut() || error?.name === 'TimeoutError') {
      throw new Error(`Speed test timed out after ${timeoutMs / 1000}s`)
    }
    if (error instanceof TypeError) {
      throw new Error('Speed test endpoint unreachable or blocked by CORS/network policy')
    }
    throw error
  } finally {
    cleanup()
  }
}

async function measureLatencyAndJitter(signal, timeoutMs, onProgress) {
  const allSamples = []

  for (let i = 0; i < LATENCY_PROBE_COUNT; i += 1) {
    if (signal?.aborted) {
      throw new DOMException('Speed test cancelled', 'AbortError')
    }

    const url = `${SPEED_ENDPOINT_BASE}/__down?bytes=0&_nc=${createNonce()}`
    const start = getNow()
    const response = await fetchWithTiming(url, { method: 'GET' }, signal, timeoutMs)
    await response.arrayBuffer()
    const rttMs = Math.max(1, Math.round(getNow() - start))
    allSamples.push(rttMs)

    // Use warm samples (after initial DNS/TLS handshake) once available
    const warmSamples = allSamples.length > 2 ? allSamples.slice(1) : allSamples
    const latencyMs = calculateMedian(warmSamples)
    const jitterMs = calculateJitter(warmSamples)

    onProgress?.({
      phase: 'latency',
      progress: Math.round(((i + 1) / LATENCY_PROBE_COUNT) * 20),
      latencyMs,
      jitterMs,
      latencySamples: [...allSamples],
    })
  }

  const warmSamples = allSamples.length > 2 ? allSamples.slice(1) : allSamples
  return {
    latencyMs: calculateMedian(warmSamples),
    jitterMs: calculateJitter(warmSamples),
    latencySamples: allSamples,
  }
}

async function runSingleDownload(byteCount, signal, timeoutMs, onChunkProgress) {
  const url = `${SPEED_ENDPOINT_BASE}/__down?bytes=${byteCount}&_nc=${createNonce()}`
  const start = getNow()
  const response = await fetchWithTiming(url, { method: 'GET' }, signal, timeoutMs)

  let receivedBytes = 0
  let lastReportAt = start

  if (response.body && typeof response.body.getReader === 'function') {
    const reader = response.body.getReader()
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      receivedBytes += value?.byteLength || 0
      const now = getNow()
      if (now - lastReportAt >= 120) {
        lastReportAt = now
        onChunkProgress?.(receivedBytes, now - start)
      }
    }
  } else {
    const buffer = await response.arrayBuffer()
    receivedBytes = buffer.byteLength
  }

  const elapsedMs = Math.max(1, getNow() - start)
  const measuredBytes = receivedBytes > 0 ? receivedBytes : byteCount
  return { bytes: measuredBytes, elapsedMs }
}

async function measureDownloadSpeed(signal, timeoutMs, baseState, onProgress) {
  const stageResults = []

  for (let i = 0; i < DOWNLOAD_STAGES.length; i += 1) {
    if (signal?.aborted) {
      throw new DOMException('Speed test cancelled', 'AbortError')
    }

    const byteCount = DOWNLOAD_STAGES[i]
    const stageStartProgress = 20 + Math.round((i / DOWNLOAD_STAGES.length) * 45)
    const stageSpan = Math.round(45 / DOWNLOAD_STAGES.length)

    const result = await runSingleDownload(
      byteCount,
      signal,
      timeoutMs,
      (bytesSoFar, elapsedSoFar) => {
        const fraction = Math.min(1, bytesSoFar / byteCount)
        onProgress?.({
          ...baseState,
          phase: 'download',
          progress: Math.min(64, stageStartProgress + Math.round(fraction * stageSpan)),
          downloadMbps: calculateMbps(bytesSoFar, elapsedSoFar),
        })
      },
    )

    stageResults.push(result)
    const warmStages = stageResults.length > 1 ? stageResults.slice(1) : stageResults
    const totalBytes = warmStages.reduce((sum, item) => sum + item.bytes, 0)
    const totalMs = warmStages.reduce((sum, item) => sum + item.elapsedMs, 0)

    onProgress?.({
      ...baseState,
      phase: 'download',
      progress: 20 + Math.round(((i + 1) / DOWNLOAD_STAGES.length) * 45),
      downloadMbps: calculateMbps(totalBytes, totalMs),
    })

    if (result.elapsedMs > SLOW_STAGE_THRESHOLD_MS) {
      break
    }
  }

  const warmStages = stageResults.length > 1 ? stageResults.slice(1) : stageResults
  const totalBytes = warmStages.reduce((sum, item) => sum + item.bytes, 0)
  const totalMs = warmStages.reduce((sum, item) => sum + item.elapsedMs, 0)
  return calculateMbps(totalBytes, totalMs)
}

async function runSingleUpload(byteCount, signal, timeoutMs) {
  const url = `${SPEED_ENDPOINT_BASE}/__up?_nc=${createNonce()}`
  const payload = new Uint8Array(byteCount)
  payload.fill(0x5a)

  const start = getNow()
  const response = await fetchWithTiming(
    url,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/octet-stream' },
      body: payload,
    },
    signal,
    timeoutMs,
  )
  await response.arrayBuffer()
  const elapsedMs = Math.max(1, getNow() - start)
  return { bytes: byteCount, elapsedMs }
}

async function measureUploadSpeed(signal, timeoutMs, baseState, onProgress) {
  const stageResults = []

  for (let i = 0; i < UPLOAD_STAGES.length; i += 1) {
    if (signal?.aborted) {
      throw new DOMException('Speed test cancelled', 'AbortError')
    }

    const byteCount = UPLOAD_STAGES[i]
    const result = await runSingleUpload(byteCount, signal, timeoutMs)
    stageResults.push(result)

    const warmStages = stageResults.length > 1 ? stageResults.slice(1) : stageResults
    const totalBytes = warmStages.reduce((sum, item) => sum + item.bytes, 0)
    const totalMs = warmStages.reduce((sum, item) => sum + item.elapsedMs, 0)

    onProgress?.({
      ...baseState,
      phase: 'upload',
      progress: 65 + Math.round(((i + 1) / UPLOAD_STAGES.length) * 35),
      uploadMbps: calculateMbps(totalBytes, totalMs),
    })

    if (result.elapsedMs > SLOW_STAGE_THRESHOLD_MS) {
      break
    }
  }

  const warmStages = stageResults.length > 1 ? stageResults.slice(1) : stageResults
  const totalBytes = warmStages.reduce((sum, item) => sum + item.bytes, 0)
  const totalMs = warmStages.reduce((sum, item) => sum + item.elapsedMs, 0)
  return calculateMbps(totalBytes, totalMs)
}

/**
 * Runs a real multi-phase HTTP speed test against speed.cloudflare.com:
 * 1) Latency & jitter across multiple HTTP probes
 * 2) Progressive download throughput (Mbps)
 * 3) Progressive upload throughput (Mbps)
 */
export async function runSpeedTest({
  signal,
  onProgress,
  timeoutMs = DEFAULT_REQUEST_TIMEOUT_MS,
} = {}) {
  const latencyResult = await measureLatencyAndJitter(signal, timeoutMs, onProgress)

  const afterLatencyState = {
    latencyMs: latencyResult.latencyMs,
    jitterMs: latencyResult.jitterMs,
    latencySamples: latencyResult.latencySamples,
    downloadMbps: null,
    uploadMbps: null,
  }

  const downloadMbps = await measureDownloadSpeed(
    signal,
    timeoutMs,
    afterLatencyState,
    onProgress,
  )

  const afterDownloadState = {
    ...afterLatencyState,
    downloadMbps,
  }

  onProgress?.({
    ...afterDownloadState,
    phase: 'upload',
    progress: 65,
  })

  const uploadMbps = await measureUploadSpeed(
    signal,
    timeoutMs,
    afterDownloadState,
    onProgress,
  )

  return {
    downloadMbps,
    uploadMbps,
    latencyMs: latencyResult.latencyMs,
    jitterMs: latencyResult.jitterMs,
    latencySamples: latencyResult.latencySamples,
    endpoint: 'speed.cloudflare.com',
    testedAt: new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }),
  }
}
