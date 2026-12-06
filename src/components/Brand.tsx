interface BrandProps {
  compact?: boolean
}

export default function Brand({ compact = false }: BrandProps) {
  return (
    <span className={`brand ${compact ? 'brand-compact' : ''}`}>
      <svg className="brand-mark" viewBox="0 0 32 32" aria-hidden="true">
        <rect x="1" y="1" width="30" height="30" rx="8" fill="currentColor" />
        <path
          d="M9 10.5h14M9 16h9.5M9 21.5h14"
          stroke="var(--paper)"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <circle cx="23" cy="16" r="1.7" fill="var(--accent)" />
      </svg>
      <span className="brand-word">Slugline</span>
    </span>
  )
}
