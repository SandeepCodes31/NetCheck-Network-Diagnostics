import { useEffect, useState } from 'react'
import { CheckIcon, CopyIcon } from './Icons'

function CopyButton({ value, label, className = 'copy-btn', disabled = false }) {
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!copied) return undefined
    const timer = window.setTimeout(() => setCopied(false), 1800)
    return () => window.clearTimeout(timer)
  }, [copied])

  const hasValue = value !== undefined && value !== null && value !== ''
  const canCopy =
    !disabled &&
    hasValue &&
    typeof navigator !== 'undefined' &&
    typeof navigator.clipboard?.writeText === 'function'

  if (!canCopy) return null

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(String(value))
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  return (
    <button
      type="button"
      className={className}
      data-copied={copied}
      onClick={handleCopy}
      aria-label={copied ? `${label} copied` : `Copy ${label}`}
    >
      {copied ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
      <span>{copied ? 'Copied' : 'Copy'}</span>
    </button>
  )
}

export default CopyButton
