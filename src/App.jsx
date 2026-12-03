import './App.css'

const DIAGNOSTIC_MODULES = [
  {
    id: 'ip-overview',
    title: 'Public IP & ISP',
    description: 'Public IPv4/IPv6 address, ISP organization, and ASN details.',
    stageLabel: 'Pending Stage 3–4 integration',
  },
  {
    id: 'location',
    title: 'Approximate Location',
    description: 'City, region, country, and IP-reported timezone metadata.',
    stageLabel: 'Pending Stage 3–4 integration',
  },
  {
    id: 'latency',
    title: 'Connectivity & Latency',
    description: 'Live online status, effective connection type, and HTTP RTT.',
    stageLabel: 'Pending Stage 3–4 integration',
  },
  {
    id: 'environment',
    title: 'Browser & Environment',
    description: 'Browser engine, operating system, and local system timezone.',
    stageLabel: 'Pending Stage 3–4 integration',
  },
]

function App() {
  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to diagnostic panels
      </a>

      <header className="app-header">
        <div className="brand-group">
          <h1 className="brand-title">NetCheck</h1>
          <p className="brand-subtitle">
            Network Information &amp; Diagnostic Dashboard
          </p>
        </div>

        <div className="status-pill" aria-label="Application setup status">
          <span className="status-dot" aria-hidden="true" />
          <span>Project Shell Ready</span>
        </div>
      </header>

      <main id="main-content" className="dashboard-main" tabIndex={-1}>
        <div className="dashboard-grid">
          {DIAGNOSTIC_MODULES.map((module) => (
            <section
              key={module.id}
              className="panel"
              aria-labelledby={`${module.id}-heading`}
            >
              <h2 id={`${module.id}-heading`} className="panel-title">
                {module.title}
              </h2>
              <p className="panel-description">{module.description}</p>
              <p className="panel-placeholder mono">{module.stageLabel}</p>
            </section>
          ))}
        </div>
      </main>

      <footer className="app-footer">
        <p>NetCheck — Client-side network diagnostics powered by React &amp; Vite.</p>
      </footer>
    </div>
  )
}

export default App
