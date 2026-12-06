import { RefreshIcon } from './Icons'

function RefreshButton({
  isLoading = false,
  onClick,
  label = 'Refresh',
  loadingLabel = 'Refreshing…',
  disabled = false,
  className = '',
}) {
  return (
    <button
      type="button"
      className={`btn btn-primary ${className}`.trim()}
      onClick={onClick}
      disabled={disabled || isLoading}
      aria-busy={isLoading}
    >
      <RefreshIcon size={16} className={isLoading ? 'spin-icon' : ''} />
      <span>{isLoading ? loadingLabel : label}</span>
    </button>
  )
}

export default RefreshButton
