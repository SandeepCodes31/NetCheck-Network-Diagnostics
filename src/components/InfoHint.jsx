import { useId } from 'react'
import { HelpCircleIcon } from './Icons'

/**
 * Accessible keyboard- and hover-friendly metric tooltip trigger.
 */
function InfoHint({ label, text }) {
  const tooltipId = useId()

  return (
    <span className="hint-wrap">
      <button
        type="button"
        className="hint-trigger"
        aria-label={`About ${label}`}
        aria-describedby={tooltipId}
      >
        <HelpCircleIcon size={13} />
      </button>
      <span id={tooltipId} role="tooltip" className="hint-popover">
        {text}
      </span>
    </span>
  )
}

export default InfoHint
