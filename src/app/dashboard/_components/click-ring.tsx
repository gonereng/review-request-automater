import { pct, viz } from "./chart-tokens";

/** Progress ring for the click-through rate (share of sent requests that were clicked). */
export function ClickRing({ rate }: { rate: number | null }) {
  const size = 168;
  const stroke = 12;
  const r = (size - stroke) / 2 - 4;
  const c = 2 * Math.PI * r;
  const value = Math.min(1, Math.max(0, rate ?? 0));
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`Click-through rate ${pct(rate)}`}>
      <defs>
        <linearGradient id="click-ring" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={viz.ringFrom} />
          <stop offset="100%" stopColor={viz.ringTo} />
        </linearGradient>
      </defs>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={viz.ringTrack} strokeWidth={stroke} />
      {value > 0 && (
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="url(#click-ring)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - value)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      )}
      <text x="50%" y="47%" textAnchor="middle" fontSize={26} fontWeight={600} fill={viz.ink} style={{ fontVariantNumeric: "tabular-nums" }}>
        {pct(rate)}
      </text>
      <text x="50%" y="62%" textAnchor="middle" fontSize={12} fill={viz.inkSecondary}>
        clicked
      </text>
    </svg>
  );
}
