import { ClockIcon, CpuIcon, MonitorIcon, TerminalIcon } from './Icons'
import SkeletonText from './SkeletonText'

function buildDefaultFields(device) {
  return [
    {
      id: 'browser',
      label: 'Browser Name',
      value: device?.browser,
      icon: <MonitorIcon size={15} />,
      mono: false,
      wide: false,
    },
    {
      id: 'os',
      label: 'Operating System',
      value: device?.os,
      icon: <CpuIcon size={15} />,
      mono: false,
      wide: false,
    },
    {
      id: 'timezone',
      label: 'Timezone',
      value: device?.timezone,
      icon: <ClockIcon size={15} />,
      mono: true,
      wide: false,
    },
    {
      id: 'user-agent',
      label: 'User Agent',
      value: device?.userAgent,
      icon: <TerminalIcon size={15} />,
      mono: true,
      wide: true,
    },
  ]
}

function DeviceInformation({
  device = {},
  fields,
  isLoading = false,
  title = 'Device Information',
  note = 'Client runtime environment',
  fallbackValue = 'Unavailable',
}) {
  const resolvedFields = fields ?? buildDefaultFields(device)

  return (
    <section className="section-block" aria-labelledby="device-section-heading">
      <div className="section-header">
        <h2 id="device-section-heading" className="section-title">
          {title}
        </h2>
        {note ? <span className="section-note">{note}</span> : null}
      </div>

      <div className="device-panel">
        <dl className="device-grid">
          {resolvedFields.map((field) => (
            <div
              key={field.id}
              className={`device-item ${field.wide ? 'device-item-wide' : ''}`.trim()}
            >
              <dt className="device-label">
                {field.icon}
                <span>{field.label}</span>
              </dt>
              <dd className={`device-value ${field.mono ? 'mono' : ''}`.trim()}>
                {isLoading ? (
                  <SkeletonText
                    width={field.wide ? '92%' : '65%'}
                    height="1.125rem"
                  />
                ) : (
                  field.value || fallbackValue
                )}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}

export default DeviceInformation
