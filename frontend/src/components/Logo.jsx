export function LogoMark({ size = 28 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
      <rect width="28" height="28" rx="8" fill="#F2A900" />
      <circle cx="10" cy="10" r="3.2" fill="#102A33" />
      <path d="M9 16.5h6M9 20.5h10" stroke="#102A33" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export default function Logo({ className = "" }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <LogoMark />
      <span className="font-display text-[19px] font-semibold tracking-tight">Asset Tracker</span>
    </span>
  );
}
