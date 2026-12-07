import { useCallback, useEffect, useState } from 'react'
import './App.css'
import ConnectionDetails from './components/ConnectionDetails'
import DeviceInformation from './components/DeviceInformation'
import DnsLookupSection from './components/DnsLookupSection'
import DownloadReportButton from './components/DownloadReportButton'
import Footer from './components/Footer'
import Header from './components/Header'
import HistoryAnalyticsSection from './components/HistoryAnalyticsSection'
import IpGeolocationMapSection from './components/IpGeolocationMapSection'
import LiveMonitorSection from './components/LiveMonitorSection'
import {
  ActivityIcon,
  AlertIcon,
  GlobeIcon,
  MapPinIcon,
  ServerIcon,
  ShieldIcon,
  SignalIcon,
} from './components/Icons'
import NetworkGrid from './components/NetworkGrid'
import PrivacyNetworkPanel from './components/PrivacyNetworkPanel'
import QualityAnalyzerSection from './components/QualityAnalyzerSection'
import RefreshButton from './components/RefreshButton'
import SpeedTestSection from './components/SpeedTestSection'
import StatusIndicator from './components/StatusIndicator'
import WebsiteCheckerSection from './components/WebsiteCheckerSection'
import { useConnectionInfo } from './hooks/useConnectionInfo'
import { useDnsLookup } from './hooks/useDnsLookup'
import { useLatency } from './hooks/useLatency'
import { useNetworkHistory } from './hooks/useNetworkHistory'
import { useNetworkInfo } from './hooks/useNetworkInfo'
import { useNetworkMonitor } from './hooks/useNetworkMonitor'
import { usePrivacyDiagnostics } from './hooks/usePrivacyDiagnostics'
import { useSpeedTest } from './hooks/useSpeedTest'
import { useWebsiteChecker } from './hooks/useWebsiteChecker'
import { downloadDiagnosticPdfReport } from './services/pdfReportService'
import { getDeviceSnapshot } from './utils/browserInfo'
import { analyzeNetworkQuality } from './utils/networkQualityAnalyzer'

const THEME_STORAGE_KEY = 'netcheck-color-scheme'

function readInitialTheme() {
  const meta = document.querySelector('meta[name="color-scheme"]')
  return meta?.getAttribute('content') === 'light' ? 'light' : 'dark'
}

function applyThemeToDocument(theme) {
  const meta = document.querySelector('meta[name="color-scheme"]')
  if (meta) {
    meta.setAttribute('content', theme)
  }
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme)
  } catch {
    // Ignore storage failures in restricted browsing contexts
  }
}

function formatLocation(network) {
  if (!network) return null
  const parts = [network.city, network.region].filter(Boolean)
  if (parts.length > 0) return parts.join(', ')
  return network.country || null
}

function formatLocationSubtext(network) {
  if (!network?.country) return 'IP-based geolocation'
  const codeSuffix = network.countryCode ? ` (${network.countryCode})` : ''
  const tzSuffix = network.timezone ? ` • IP TZ: ${network.timezone}` : ''
  return `${network.country}${codeSuffix}${tzSuffix}`
}

function formatIpVersionSubtext(ipVersion) {
  if (ipVersion === 'IPv4') return '32-bit dotted-quad protocol'
  if (ipVersion === 'IPv6') return '128-bit hexadecimal protocol'
  return 'Network layer protocol'
}

function formatConnectionSubtext(connection) {
  if (!connection.supported) {
    return 'Network Information API not supported in this browser'
  }
  return `Downlink: ${connection.downlink} • RTT: ${connection.rtt}`
}

function buildLatencyCard(latency, isOnline) {
  const { result, status, isTesting, error, runTest } = latency

  let value = 'Unavailable'
  let badge = 'Idle'
  let badgeTone = 'neutral'
  let subtext = 'HTTP request latency (not ICMP ping)'

  if (!isOnline) {
    value = 'Offline'
    badge = 'Offline'
    badgeTone = 'err'
    subtext = 'Offline — reconnect to measure HTTP latency (not ICMP ping)'
  } else if (isTesting) {
    value = null
    badge = 'Testing'
    badgeTone = 'info'
    subtext = 'Testing HTTP request latency (not ICMP ping)…'
  } else if (status === 'error') {
    value = 'Failed'
    badge = 'Error'
    badgeTone = 'err'
    subtext = error
      ? `${error} (HTTP RTT — not ICMP ping)`
      : 'HTTP request failed (not ICMP ping)'
  } else if (result) {
    value = `${result.latencyMs} ms`
    badge = result.category
    badgeTone = result.tone
    subtext = `HTTP RTT via ${result.endpoint} • ${result.measuredAt} (not ICMP ping)`
  }

  return {
    id: 'latency',
    label: 'Network Latency',
    value,
    subtext,
    badge,
    badgeTone,
    icon: <ActivityIcon />,
    mono: true,
    isLoading: isTesting,
    action: {
      label: 'Test Again',
      loadingLabel: 'Testing…',
      isBusy: isTesting,
      disabled: !isOnline,
      onClick: runTest,
    },
  }
}

function buildNetworkItems(network, connection, latency, isOnline) {
  return [
    {
      id: 'public-ip',
      label: 'Public IP Address',
      value: network?.ip,
      subtext: network?.source ? `Resolved via ${network.source}` : 'External WAN endpoint',
      icon: <GlobeIcon />,
      mono: true,
      copyable: true,
    },
    {
      id: 'isp-provider',
      label: 'ISP Provider',
      value: network?.isp,
      subtext: network?.asn
        ? `Autonomous System ${network.asn}`
        : 'Internet service provider',
      badge: network?.asn || undefined,
      badgeTone: 'info',
      icon: <ServerIcon />,
    },
    {
      id: 'location',
      label: 'Approximate Location',
      value: formatLocation(network),
      subtext: formatLocationSubtext(network),
      icon: <MapPinIcon />,
    },
    buildLatencyCard(latency, isOnline),
    {
      id: 'ip-version',
      label: 'IP Version',
      value: network?.ipVersion,
      subtext: formatIpVersionSubtext(network?.ipVersion),
      badge: network?.ipVersion && network.ipVersion !== 'Unknown' ? 'Active' : undefined,
      badgeTone: 'ok',
      icon: <ShieldIcon />,
      mono: true,
    },
    {
      id: 'connection-type',
      label: 'Connection Type',
      value: connection.effectiveType,
      subtext: formatConnectionSubtext(connection),
      badge: connection.supported ? 'Live API' : 'Not supported',
      badgeTone: connection.supported ? 'info' : 'neutral',
      icon: <SignalIcon />,
      mono: connection.supported,
    },
  ]
}

function App() {
  const [theme, setTheme] = useState(readInitialTheme)
  const {
    data: networkInfo,
    isLoading: isNetworkLoading,
    error,
    lastChecked,
    isOnline,
    refresh: refreshNetwork,
  } = useNetworkInfo()

  const latency = useLatency()
  const history = useNetworkHistory()
  const { addSession } = history

  const handleSpeedTestComplete = useCallback(
    (finalResults) => {
      const completedAnalysis = analyzeNetworkQuality({
        isOnline: true,
        latencyMs: finalResults.latencyMs,
        latencySource: 'speedtest',
        jitterMs: finalResults.jitterMs,
        latencySamples: finalResults.latencySamples,
        downloadMbps: finalResults.downloadMbps,
        uploadMbps: finalResults.uploadMbps,
      })

      addSession({
        timestamp: Date.now(),
        latencyMs: finalResults.latencyMs,
        jitterMs: finalResults.jitterMs,
        downloadMbps: finalResults.downloadMbps,
        uploadMbps: finalResults.uploadMbps,
        qualityScore: completedAnalysis.score,
        qualityLabel: completedAnalysis.classification.label,
        endpoint: finalResults.endpoint,
      })
    },
    [addSession],
  )

  const speedTest = useSpeedTest({ onComplete: handleSpeedTestComplete })
  const dns = useDnsLookup()
  const websiteChecker = useWebsiteChecker()
  const liveMonitor = useNetworkMonitor()
  const privacy = usePrivacyDiagnostics()
  const { connection, refreshConnection } = useConnectionInfo()
  const [deviceInfo, setDeviceInfo] = useState(() => getDeviceSnapshot())

  useEffect(() => {
    function handleStorageChange(event) {
      if (event.key !== THEME_STORAGE_KEY) return
      const nextTheme = event.newValue === 'light' ? 'light' : 'dark'
      setTheme(nextTheme)
      const meta = document.querySelector('meta[name="color-scheme"]')
      if (meta) {
        meta.setAttribute('content', nextTheme)
      }
    }

    window.addEventListener('storage', handleStorageChange)
    return () => {
      window.removeEventListener('storage', handleStorageChange)
    }
  }, [])

  function handleToggleTheme() {
    const nextTheme = theme === 'dark' ? 'light' : 'dark'
    setTheme(nextTheme)
    applyThemeToDocument(nextTheme)
  }

  function handleRefreshAll() {
    refreshConnection()
    setDeviceInfo(getDeviceSnapshot())
    refreshNetwork()
    latency.runTest()
    privacy.runResolverCheck()
  }

  const isRefreshingAny = isNetworkLoading || latency.isTesting
  const networkItems = buildNetworkItems(networkInfo, connection, latency, isOnline)

  const hasSpeedTestLatency = typeof speedTest.results.latencyMs === 'number'
  const effectiveLatencyMs = hasSpeedTestLatency
    ? speedTest.results.latencyMs
    : latency.result?.latencyMs ?? null
  const latencySource = hasSpeedTestLatency
    ? 'speedtest'
    : typeof latency.result?.latencyMs === 'number'
      ? 'probe'
      : null

  const qualityAnalysis = analyzeNetworkQuality({
    isOnline,
    latencyMs: effectiveLatencyMs,
    latencySource,
    jitterMs: speedTest.results.jitterMs,
    latencySamples: speedTest.results.latencySamples,
    downloadMbps: speedTest.results.downloadMbps,
    uploadMbps: speedTest.results.uploadMbps,
    hasNetworkError: Boolean(error),
    hasLatencyError: latency.status === 'error' && isOnline,
    hasSpeedTestError: speedTest.phase === 'error' && isOnline,
  })

  function handleDownloadReport() {
    downloadDiagnosticPdfReport({
      networkInfo,
      isOnline,
      networkError: error,
      latency,
      speedTest,
      qualityAnalysis,
      connection,
      deviceInfo,
      generatedAt: new Date(),
    })
  }

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to diagnostic dashboard
      </a>

      <Header
        title="NetCheck"
        subtitle="Network Information & Diagnostics"
        theme={theme}
        onToggleTheme={handleToggleTheme}
      >
        <DownloadReportButton onDownload={handleDownloadReport} />
        <RefreshButton isLoading={isRefreshingAny} onClick={handleRefreshAll} />
      </Header>

      <main id="main-content" className="dashboard-main" tabIndex={-1}>
        <StatusIndicator
          isOnline={isOnline}
          isLoading={isNetworkLoading}
          hasError={Boolean(error)}
          lastChecked={lastChecked}
          sectionNote={
            networkInfo?.source ? `Provider: ${networkInfo.source}` : 'Live diagnostics'
          }
        />

        {error && !isNetworkLoading ? (
          <div className="error-banner" role="alert">
            <div className="error-banner-content">
              <span className="error-banner-icon">
                <AlertIcon size={18} />
              </span>
              <div>
                <p className="error-banner-title">Network lookup error</p>
                <p className="error-banner-message">
                  {error}
                  {networkInfo ? ' Showing last retrieved values.' : ''}
                </p>
              </div>
            </div>

            <button
              type="button"
              className="btn"
              onClick={handleRefreshAll}
              disabled={isRefreshingAny}
            >
              Retry lookup
            </button>
          </div>
        ) : null}

        <NetworkGrid
          items={networkItems}
          isLoading={isNetworkLoading}
          note={
            networkInfo?.source
              ? `Resolved via ${networkInfo.source}`
              : '6 core connection metrics'
          }
        />

        <IpGeolocationMapSection
          networkInfo={networkInfo}
          isLoading={isNetworkLoading}
          isOnline={isOnline}
          error={error}
          onRefresh={refreshNetwork}
        />

        <SpeedTestSection speedTest={speedTest} />

        <QualityAnalyzerSection
          analysis={qualityAnalysis}
          isOnline={isOnline}
          isSpeedTestRunning={speedTest.isRunning}
          onRunSpeedTest={speedTest.startTest}
        />

        <HistoryAnalyticsSection history={history} />

        <DnsLookupSection dns={dns} />

        <WebsiteCheckerSection checker={websiteChecker} />

        <LiveMonitorSection monitor={liveMonitor} />

        <PrivacyNetworkPanel
          networkInfo={networkInfo}
          isNetworkLoading={isNetworkLoading}
          isOnline={isOnline}
          privacy={privacy}
        />

        <ConnectionDetails connection={connection} />

        <DeviceInformation device={deviceInfo} />
      </main>

      <Footer />
    </div>
  )
}

export default App
