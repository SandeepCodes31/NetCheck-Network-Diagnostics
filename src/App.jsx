import { useEffect, useRef, useState } from 'react'
import './App.css'
import DeviceInfoSection from './components/DeviceInfoSection'
import Footer from './components/Footer'
import Header from './components/Header'
import {
  ActivityIcon,
  GlobeIcon,
  MapPinIcon,
  ServerIcon,
  ShieldIcon,
  SignalIcon,
} from './components/Icons'
import InfoCard from './components/InfoCard'
import StatusBanner from './components/StatusBanner'
import { createMockDiagnostics } from './utils/mockData'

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

function App() {
  const [theme, setTheme] = useState(readInitialTheme)
  const [diagnostics, setDiagnostics] = useState(() => createMockDiagnostics(24))
  const [isLoading, setIsLoading] = useState(false)
  const refreshTimerRef = useRef(null)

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
      if (refreshTimerRef.current) {
        window.clearTimeout(refreshTimerRef.current)
      }
    }
  }, [])

  function handleToggleTheme() {
    const nextTheme = theme === 'dark' ? 'light' : 'dark'
    setTheme(nextTheme)
    applyThemeToDocument(nextTheme)
  }

  function handleRefresh() {
    if (isLoading) return
    setIsLoading(true)

    refreshTimerRef.current = window.setTimeout(() => {
      const simulatedLatency = Math.floor(18 + Math.random() * 24)
      setDiagnostics(createMockDiagnostics(simulatedLatency))
      setIsLoading(false)
    }, 650)
  }

  const { network, device } = diagnostics

  const primaryCards = [
    {
      id: 'public-ip',
      label: 'Public IP Address',
      value: network.publicIp,
      subtext: 'External WAN endpoint',
      icon: <GlobeIcon />,
      mono: true,
      copyable: true,
    },
    {
      id: 'isp-provider',
      label: 'ISP Provider',
      value: network.isp,
      subtext: `Autonomous System ${network.asn}`,
      badge: network.asn,
      badgeTone: 'info',
      icon: <ServerIcon />,
    },
    {
      id: 'location',
      label: 'Approximate Location',
      value: network.location,
      subtext: `${network.country} • IP-based estimate`,
      icon: <MapPinIcon />,
    },
    {
      id: 'latency',
      label: 'Network Latency',
      value: network.latency,
      subtext: 'Estimated HTTP round-trip time',
      badge: network.latencyBadge,
      badgeTone: network.latencyTone,
      icon: <ActivityIcon />,
      mono: true,
    },
    {
      id: 'ip-version',
      label: 'IP Version',
      value: network.ipVersion,
      subtext: '32-bit address protocol active',
      badge: 'Active',
      badgeTone: 'ok',
      icon: <ShieldIcon />,
      mono: true,
    },
    {
      id: 'connection-type',
      label: 'Connection Type',
      value: network.connectionType,
      subtext: network.downlinkEstimate,
      icon: <SignalIcon />,
    },
  ]

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to diagnostic dashboard
      </a>

      <Header
        isLoading={isLoading}
        onRefresh={handleRefresh}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />

      <main id="main-content" className="dashboard-main" tabIndex={-1}>
        <StatusBanner
          isOnline={diagnostics.isOnline}
          isLoading={isLoading}
          lastChecked={diagnostics.lastChecked}
        />

        <section className="section-block" aria-labelledby="network-cards-heading">
          <div className="section-header">
            <h2 id="network-cards-heading" className="section-title">
              Network Diagnostics
            </h2>
            <span className="section-note">6 core connection metrics</span>
          </div>

          <div className="info-grid">
            {primaryCards.map((card) => (
              <InfoCard
                key={card.id}
                icon={card.icon}
                label={card.label}
                value={card.value}
                subtext={card.subtext}
                badge={card.badge}
                badgeTone={card.badgeTone}
                mono={card.mono}
                copyable={card.copyable}
                isLoading={isLoading}
              />
            ))}
          </div>
        </section>

        <DeviceInfoSection device={device} isLoading={isLoading} />
      </main>

      <Footer />
    </div>
  )
}

export default App
