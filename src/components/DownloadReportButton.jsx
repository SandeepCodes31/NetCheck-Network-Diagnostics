import { useEffect, useState } from 'react'
import { CheckIcon, DownloadIcon } from './Icons'

function DownloadReportButton({
  onDownload,
  disabled = false,
  variant = 'default',
  label = 'Download PDF Report',
}) {
  const [status, setStatus] = useState('idle')

  useEffect(() => {
    if (status === 'idle') return undefined
    const timer = setTimeout(() => setStatus('idle'), 2200)
    return () => clearTimeout(timer)
  }, [status])

  function handleClick() {
    if (disabled) return
    try {
      onDownload()
      setStatus('done')
    } catch {
      setStatus('error')
    }
  }

  return (
    <button
      type="button"
      className={`btn ${variant === 'primary' ? 'btn-primary' : ''}`.trim()}
      onClick={handleClick}
      disabled={disabled}
      data-report-status={status}
    >
      {status === 'done' ? <CheckIcon size={16} /> : <DownloadIcon size={16} />}
      <span>
        {status === 'done'
          ? 'PDF Downloaded'
          : status === 'error'
            ? 'Export Failed'
            : label}
      </span>
    </button>
  )
}

export default DownloadReportButton
