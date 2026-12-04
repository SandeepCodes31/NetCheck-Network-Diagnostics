import { MoonIcon, NetCheckLogo, RefreshIcon, SunIcon } from './Icons'

function Header({ isLoading, onRefresh, theme, onToggleTheme }) {
  const nextThemeLabel = theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'

  return (
    <header className="app-header">
      <div className="brand-lockup">
        <div className="brand-logo">
          <NetCheckLogo size={22} />
        </div>
        <div className="brand-copy">
          <h1 className="brand-title">NetCheck</h1>
          <p className="brand-subtitle">Network Information &amp; Diagnostics</p>
        </div>
      </div>

      <div className="header-actions">
        <button
          type="button"
          className="btn btn-icon"
          onClick={onToggleTheme}
          aria-label={nextThemeLabel}
        >
          {theme === 'dark' ? <SunIcon size={16} /> : <MoonIcon size={16} />}
          <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
        </button>

        <button
          type="button"
          className="btn btn-primary"
          onClick={onRefresh}
          disabled={isLoading}
          aria-busy={isLoading}
        >
          <RefreshIcon size={16} className={isLoading ? 'spin-icon' : ''} />
          <span>{isLoading ? 'Refreshing…' : 'Refresh'}</span>
        </button>
      </div>
    </header>
  )
}

export default Header
