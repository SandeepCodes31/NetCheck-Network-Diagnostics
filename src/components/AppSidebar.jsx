import { useEffect, useRef } from 'react'
import { NAV_GROUPS } from '../utils/navigationConfig'
import { CloseIcon, NetCheckLogo } from './Icons'

function SidebarNavList({ activeView, onSelect, isOnline, idPrefix }) {
  return (
    <div className="sidebar-scroll">
      {NAV_GROUPS.map((group) => (
        <div key={group.id} className="nav-group">
          <p id={`${idPrefix}-${group.id}`} className="nav-group-label">
            {group.label}
          </p>
          <ul className="nav-list" aria-labelledby={`${idPrefix}-${group.id}`}>
            {group.items.map((item) => {
              const IconComponent = item.icon
              const isActive = activeView === item.id
              return (
                <li key={item.id}>
                  <a
                    href={`#/${item.id}`}
                    className="nav-link"
                    data-active={isActive}
                    aria-current={isActive ? 'page' : undefined}
                    onClick={(event) => {
                      event.preventDefault()
                      onSelect(item.id)
                    }}
                  >
                    <IconComponent size={16} />
                    <span>{item.label}</span>
                  </a>
                </li>
              )
            })}
          </ul>
        </div>
      ))}

      <div className="sidebar-status-foot">
        <span
          className="status-indicator-dot"
          data-tone={isOnline ? 'ok' : 'err'}
          aria-hidden="true"
        />
        <span className="sidebar-status-text">
          {isOnline ? 'Interface Online' : 'Interface Offline'}
        </span>
      </div>
    </div>
  )
}

function AppSidebar({
  activeView,
  onSelectView,
  isOnline,
  isMobileOpen,
  onCloseMobile,
}) {
  const dialogRef = useRef(null)
  const scrollerRef = useRef(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (isMobileOpen && !dialog.open) {
      dialog.showModal()
      if (scrollerRef.current) {
        scrollerRef.current.scrollTo({ left: 0, behavior: 'auto' })
      }
    } else if (!isMobileOpen && dialog.open) {
      dialog.close()
    }
  }, [isMobileOpen])

  function handleSelectFromDrawer(viewId) {
    onSelectView(viewId)
    onCloseMobile()
  }

  return (
    <>
      <aside className="app-sidebar" aria-label="Primary sections">
        <div className="sidebar-brand">
          <div className="brand-mark">
            <NetCheckLogo size={18} />
          </div>
          <div className="brand-copy">
            <span className="brand-name">NetCheck</span>
            <span className="brand-tag">Network Console</span>
          </div>
        </div>

        <nav aria-label="Workspace navigation">
          <SidebarNavList
            activeView={activeView}
            onSelect={onSelectView}
            isOnline={isOnline}
            idPrefix="desktop-nav"
          />
        </nav>
      </aside>

      <dialog
        ref={dialogRef}
        id="mobile-nav-drawer"
        className="nav-drawer"
        aria-label="Mobile navigation menu"
        onCancel={(event) => {
          event.preventDefault()
          onCloseMobile()
        }}
        onClick={(event) => {
          if (event.target === dialogRef.current) {
            onCloseMobile()
          }
        }}
      >
        <div ref={scrollerRef} className="nav-drawer-sheet">
          <div className="nav-drawer-head">
            <div className="sidebar-brand sidebar-brand-compact">
              <div className="brand-mark">
                <NetCheckLogo size={18} />
              </div>
              <div className="brand-copy">
                <span className="brand-name">NetCheck</span>
                <span className="brand-tag">Diagnostics</span>
              </div>
            </div>

            <button
              type="button"
              className="btn btn-icon-only"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              autoFocus
            >
              <CloseIcon size={18} />
            </button>
          </div>

          <nav aria-label="Mobile navigation">
            <SidebarNavList
              activeView={activeView}
              onSelect={handleSelectFromDrawer}
              isOnline={isOnline}
              idPrefix="mobile-nav"
            />
          </nav>
        </div>
      </dialog>
    </>
  )
}

export default AppSidebar
