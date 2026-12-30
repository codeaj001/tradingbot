export function MultiMarketIcon({ className = "w-9 h-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <circle cx="24" cy="24" r="13" stroke="#0B0D11" strokeWidth="2.5" strokeDasharray="4 4" />
      <circle cx="24" cy="11" r="4" fill="#6495ED" />
      <circle cx="35.5" cy="30.5" r="4" fill="#0B0D11" />
      <circle cx="12.5" cy="30.5" r="4" fill="#0B0D11" />
      <circle cx="24" cy="24" r="3" fill="#6495ED" />
    </svg>
  );
}

export function CandlesticksIcon({ className = "w-9 h-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <line x1="14" y1="15" x2="14" y2="37" stroke="#0B0D11" strokeWidth="2.4" strokeLinecap="round" />
      <rect x="10.5" y="21" width="7" height="11" rx="2" fill="#0B0D11" />

      <line x1="24" y1="11" x2="24" y2="34" stroke="#0B0D11" strokeWidth="2.4" strokeLinecap="round" />
      <rect x="20.5" y="16" width="7" height="12" rx="2" fill="#0B0D11" />

      <line x1="34" y1="7" x2="34" y2="31" stroke="#6495ED" strokeWidth="2.4" strokeLinecap="round" />
      <rect x="30.5" y="11" width="7" height="15" rx="2" fill="#6495ED" />
    </svg>
  );
}

export function ApexCoreIcon({ className = "w-10 h-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <rect x="4" y="4" width="40" height="40" rx="12" fill="#6495ED" />
      <g transform="translate(8, 12) scale(0.225)">
        <polygon points="14,84 42,20 60,20 74,56 62,74 49,40 31,84" fill="#FFFFFF" />
        <polygon points="65,84 106,16 130,16 86,84" fill="#0B0D11" />
      </g>
    </svg>
  );
}

export function ScalpBoltIcon({ className = "w-9 h-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <polygon points="27,7 12,26 23,26 20,41 36,21 25,21" fill="#6495ED" />
      <circle cx="35" cy="11" r="3" fill="#0B0D11" />
    </svg>
  );
}

export function RiskShieldIcon({ className = "w-9 h-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" className={className} aria-hidden="true">
      <path
        d="M24 7L38 12.5V23.5C38 32.5 31.8 39.2 24 42C16.2 39.2 10 32.5 10 23.5V12.5L24 7Z"
        fill="#0B0D11"
      />
      <path
        d="M18.5 24.5L22.2 28.2L30 20.4"
        stroke="#6495ED"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function MiniChartCardSvg() {
  return (
    <svg viewBox="0 0 72 72" fill="none" className="w-12 h-12" aria-hidden="true">
      <rect x="6" y="6" width="60" height="60" rx="14" fill="#FFFFFF" stroke="#E6E9F0" strokeWidth="1.5" />
      <line x1="16" y1="50" x2="56" y2="50" stroke="#E6E9F0" strokeWidth="1.5" />
      <line x1="16" y1="36" x2="56" y2="36" stroke="#F1F3F8" strokeWidth="1.2" />
      <line x1="16" y1="22" x2="56" y2="22" stroke="#F1F3F8" strokeWidth="1.2" />
      <path
        d="M16 48L26 39L34 43L46 25L55 19"
        stroke="#6495ED"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="55" cy="19" r="3.5" fill="#0B0D11" />
    </svg>
  );
}
