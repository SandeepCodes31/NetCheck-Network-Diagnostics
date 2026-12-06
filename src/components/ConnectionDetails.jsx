import { ActivityIcon, ShieldIcon, SignalIcon } from './Icons'

function ConnectionDetails({ connection }) {
  const safeConnection = connection || {}
  const supported = Boolean(safeConnection.supported)

  const fields = [
    {
      id: 'effective-type',
      label: 'Effective Connection Type',
      value: safeConnection.effectiveType || 'Not supported',
      icon: <SignalIcon size={15} />,
      mono: true,
    },
    {
      id: 'downlink',
      label: 'Downlink Estimate',
      value: safeConnection.downlink || 'Not supported',
      icon: <ActivityIcon size={15} />,
      mono: true,
    },
    {
      id: 'rtt',
      label: 'Round-Trip Time (RTT)',
      value: safeConnection.rtt || 'Not supported',
      icon: <ActivityIcon size={15} />,
      mono: true,
    },
    {
      id: 'save-data',
      label: 'Save Data Preference',
      value: safeConnection.saveData || 'Not supported',
      icon: <ShieldIcon size={15} />,
      mono: false,
    },
  ]

  return (
    <section className="section-block" aria-labelledby="connection-details-heading">
      <div className="section-header">
        <h2 id="connection-details-heading" className="section-title">
          Network Connection Details
        </h2>
        <span className="section-note">
          {supported
            ? 'navigator.connection live telemetry'
            : 'Network Information API not supported'}
        </span>
      </div>

      <div className="device-panel">
        <dl className="device-grid">
          {fields.map((field) => (
            <div key={field.id} className="device-item">
              <dt className="device-label">
                {field.icon}
                <span>{field.label}</span>
              </dt>
              <dd className={`device-value ${field.mono ? 'mono' : ''}`.trim()}>
                {field.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}

export default ConnectionDetails
