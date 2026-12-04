function SkeletonText({ width = '72%', height = '1.375rem', className = '' }) {
  return (
    <span
      className={`skeleton-bar ${className}`.trim()}
      style={{
        '--skeleton-width': width,
        '--skeleton-height': height,
      }}
      aria-hidden="true"
    />
  )
}

export default SkeletonText
