import { NetCheckLogo } from './Icons'

const CURRENT_YEAR = new Date().getFullYear()

function Footer() {
  return (
    <footer className="app-footer">
      <div className="footer-brand">
        <NetCheckLogo size={16} />
        <span>NetCheck</span>
      </div>

      <div className="footer-meta">
        <span>&copy; {CURRENT_YEAR} NetCheck Diagnostics. All rights reserved.</span>
        <span className="version-pill mono">v0.1.0</span>
      </div>
    </footer>
  )
}

export default Footer
