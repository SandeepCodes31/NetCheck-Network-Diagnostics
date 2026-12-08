import { MenuIcon, MoonIcon, SunIcon } from './Icons'

function Header({
  pageTitle = 'Dashboard',
  pageDescription = 'Live WAN interface telemetry and connection diagnostics',
  theme = 'dark',
  onToggleTheme,
  isOnline = true,
  isLoading = false,
  hasError = false,
  lastChecked = '—',
  onOpenMobileMenu,
  children,
}) {
  const nextThemeLabel =
    theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'

  const statusTone = isLoading
    ? 'info'
    : !isOnline
      ? 'err'
      : hasError
        ? 'warn'
        : 'ok'

  const statusLabel = isLoading
    ? 'Checking'
    : !isOnline
      ? 'Offline'
      : hasError
        ? 'Limited'
        : 'Online'

  return (
    <header className="app-topbar">
      <div className="topbar-left">
        {onOpenMobileMenu ? (
          <button
            type="button"
            className="btn btn-icon-only mobile-menu-trigger"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            aria-controls="mobile-nav-drawer"
          >
            <MenuIcon size={18} />
          </button>
        ) : null}

        <div className="topbar-heading-group">
          <div className="topbar-title-row">
            <h1 className="topbar-title">{pageTitle}</h1>
            <span
              className="status-pill topbar-status-pill"
              data-tone={statusTone}
              aria-live="polite"
            >
              <span className="status-dot-inline" data-tone={statusTone} aria-hidden="true" />
              <span>{statusLabel}</span>
            </span>
          </div>
          <p className="topbar-subtitle">
            {pageDescription}
            {lastChecked && lastChecked !== '—' ? (
              <span className="topbar-checked mono"> · Checked {lastChecked}</span>
            ) : null}
          </p>
        </div>
      </div>

      <div className="topbar-actions">
        {onToggleTheme ? (
          <button
            type="button"
            className="btn"
            onClick={onToggleTheme}
            aria-label={nextThemeLabel}
          >
            {theme === 'dark' ? <SunIcon size={15} /> : <MoonIcon size={15} />}
            <span className="btn-label-desktop">
              {theme === 'dark' ? 'Light' : 'Dark'}
            </span>
          </button>
        ) : null}

        {children}
      </div>
    </header>
  )
}

export default Header
