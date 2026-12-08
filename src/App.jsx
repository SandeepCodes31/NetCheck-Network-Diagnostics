import { useCallback, useEffect, useState } from 'react'
import './App.css'
import AppSidebar from './components/AppSidebar'
import { ALL_NAV_ITEMS } from './utils/navigationConfig'
import DeviceInformation from './components/DeviceInformation'
import DiagnosticReportsSection from './components/DiagnosticReportsSection'
import DnsLookupSection from './components/DnsLookupSection'
import DownloadReportButton from './components/DownloadReportButton'
import Footer from './components/Footer'
import Header from './components/Header'
import HistoryAnalyticsSection from './components/HistoryAnalyticsSection'
import IpGeolocationMapSection from './components/IpGeolocationMapSection'
import LiveMonitorSection from './components/LiveMonitorSection'
import OverviewDashboard from './components/OverviewDashboard'
import PrivacyNetworkPanel from './components/PrivacyNetworkPanel'
import QualityAnalyzerSection from './components/QualityAnalyzerSection'
import RefreshButton from './components/RefreshButton'
import SpeedTestSection from './components/SpeedTestSection'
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
const VALID_VIEW_IDS = new Set(ALL_NAV_ITEMS.map((item) => item.id))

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

function readViewFromHash() {
  if (typeof window === 'undefined') return 'dashboard'
  const raw = window.location.hash.replace(/^#\/?/, '').trim()
  return VALID_VIEW_IDS.has(raw) ? raw : 'dashboard'
}

function App() {
  const [theme, setTheme] = useState(readInitialTheme)
  const [activeView, setActiveView] = useState(readViewFromHash)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)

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

    function handleHashChange() {
      setActiveView(readViewFromHash())
    }

    window.addEventListener('storage', handleStorageChange)
    window.addEventListener('hashchange', handleHashChange)
    return () => {
      window.removeEventListener('storage', handleStorageChange)
      window.removeEventListener('hashchange', handleHashChange)
    }
  }, [])

  function handleNavigate(viewId) {
    if (!VALID_VIEW_IDS.has(viewId)) return
    setActiveView(viewId)
    const nextHash = `#/${viewId}`
    if (window.location.hash !== nextHash) {
      window.history.pushState(null, '', nextHash)
    }
    window.scrollTo({ top: 0, behavior: 'auto' })
  }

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

  const currentNavItem =
    ALL_NAV_ITEMS.find((item) => item.id === activeView) || ALL_NAV_ITEMS[0]

  function renderActiveWorkspace() {
    switch (activeView) {
      case 'geolocation':
        return (
          <IpGeolocationMapSection
            networkInfo={networkInfo}
            isLoading={isNetworkLoading}
            isOnline={isOnline}
            error={error}
            onRefresh={refreshNetwork}
          />
        )
      case 'speed-test':
        return <SpeedTestSection speedTest={speedTest} />
      case 'quality':
        return (
          <QualityAnalyzerSection
            analysis={qualityAnalysis}
            isOnline={isOnline}
            isSpeedTestRunning={speedTest.isRunning}
            onRunSpeedTest={() => {
              speedTest.startTest()
              handleNavigate('speed-test')
            }}
          />
        )
      case 'dns':
        return <DnsLookupSection dns={dns} />
      case 'website-checker':
        return <WebsiteCheckerSection checker={websiteChecker} />
      case 'live-monitor':
        return (
          <LiveMonitorSection monitor={liveMonitor} connection={connection} />
        )
      case 'history':
        return <HistoryAnalyticsSection history={history} />
      case 'privacy':
        return (
          <PrivacyNetworkPanel
            networkInfo={networkInfo}
            isNetworkLoading={isNetworkLoading}
            isOnline={isOnline}
            privacy={privacy}
          />
        )
      case 'device':
        return (
          <DeviceInformation
            device={deviceInfo}
            connection={connection}
            privacy={privacy}
          />
        )
      case 'reports':
        return (
          <DiagnosticReportsSection
            networkInfo={networkInfo}
            isOnline={isOnline}
            networkError={error}
            latency={latency}
            speedTest={speedTest}
            qualityAnalysis={qualityAnalysis}
            connection={connection}
            deviceInfo={deviceInfo}
            onDownloadReport={handleDownloadReport}
          />
        )
      case 'dashboard':
      default:
        return (
          <OverviewDashboard
            networkInfo={networkInfo}
            isNetworkLoading={isNetworkLoading}
            networkError={error}
            isOnline={isOnline}
            latency={latency}
            connection={connection}
            speedTest={speedTest}
            qualityAnalysis={qualityAnalysis}
            history={history}
            liveMonitor={liveMonitor}
            privacy={privacy}
            deviceInfo={deviceInfo}
            onRefreshAll={handleRefreshAll}
            onNavigate={handleNavigate}
          />
        )
    }
  }

  return (
    <div className="console-shell">
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to diagnostic workspace
      </a>

      <AppSidebar
        activeView={activeView}
        onSelectView={handleNavigate}
        isOnline={isOnline}
        isMobileOpen={isMobileMenuOpen}
        onCloseMobile={() => setIsMobileMenuOpen(false)}
      />

      <div className="console-body">
        <Header
          pageTitle={currentNavItem.label}
          pageDescription={currentNavItem.description}
          theme={theme}
          onToggleTheme={handleToggleTheme}
          isOnline={isOnline}
          isLoading={isNetworkLoading}
          hasError={Boolean(error)}
          lastChecked={lastChecked}
          onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
        >
          <DownloadReportButton onDownload={handleDownloadReport} />
          <RefreshButton isLoading={isRefreshingAny} onClick={handleRefreshAll} />
        </Header>

        <main id="main-content" className="workspace-main" tabIndex={-1}>
          {renderActiveWorkspace()}
        </main>

        <Footer />
      </div>
    </div>
  )
}

export default App
