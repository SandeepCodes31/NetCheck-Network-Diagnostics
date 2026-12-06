import { MoonIcon, NetCheckLogo, SunIcon } from './Icons'

function Header({
  title = 'NetCheck',
  subtitle = 'Network Information & Diagnostics',
  theme = 'dark',
  onToggleTheme,
  children,
}) {
  const nextThemeLabel =
    theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'

  return (
    <header className="app-header">
      <div className="brand-lockup">
        <div className="brand-logo">
          <NetCheckLogo size={22} />
        </div>
        <div className="brand-copy">
          <h1 className="brand-title">{title}</h1>
          {subtitle ? <p className="brand-subtitle">{subtitle}</p> : null}
        </div>
      </div>

      <div className="header-actions">
        {onToggleTheme ? (
          <button
            type="button"
            className="btn btn-icon"
            onClick={onToggleTheme}
            aria-label={nextThemeLabel}
          >
            {theme === 'dark' ? <SunIcon size={16} /> : <MoonIcon size={16} />}
            <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
          </button>
        ) : null}

        {children}
      </div>
    </header>
  )
}

export default Header
