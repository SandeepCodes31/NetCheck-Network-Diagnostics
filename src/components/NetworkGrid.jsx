import InfoCard from './InfoCard'

function NetworkGrid({
  title = 'Network Diagnostics',
  note,
  items = [],
  isLoading = false,
  emptyMessage = 'No diagnostic metrics available.',
}) {
  const sectionNote = note ?? `${items.length} core connection metrics`

  return (
    <section className="section-block" aria-labelledby="network-cards-heading">
      <div className="section-header">
        <h2 id="network-cards-heading" className="section-title">
          {title}
        </h2>
        {sectionNote ? <span className="section-note">{sectionNote}</span> : null}
      </div>

      {items.length === 0 && !isLoading ? (
        <div className="device-panel">
          <p className="info-card-subtext">{emptyMessage}</p>
        </div>
      ) : (
        <div className="info-grid">
          {items.map((item) => (
            <InfoCard
              key={item.id}
              icon={item.icon}
              label={item.label}
              value={item.value}
              subtext={item.subtext}
              badge={item.badge}
              badgeTone={item.badgeTone}
              mono={item.mono}
              copyable={item.copyable}
              action={item.action}
              isLoading={item.isLoading ?? isLoading}
            />
          ))}
        </div>
      )}
    </section>
  )
}

export default NetworkGrid
