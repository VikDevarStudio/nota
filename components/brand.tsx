import { APP } from "@/lib/auth";

/** Nota receipt mark + wordmark (Nota Resto in the owner app). */
export function Brand({ size = 40, invert = false, owner = APP === "owner" }: { size?: number; invert?: boolean; owner?: boolean }) {
  const fg = invert ? "#fff" : "#1F3FB8";
  const bg = invert ? "#1F3FB8" : "#fff";
  return (
    <span className="flex items-center gap-2.5">
      <svg width={size} height={size} viewBox="0 0 512 512" aria-hidden>
        <rect width="512" height="512" rx="112" fill={fg} />
        <path d="M160 112h192v262l-24-16-24 16-24-16-24 16-24-16-24 16-24-16-24 16z" fill={bg} />
        <rect x="196" y="168" width="120" height="16" rx="8" fill={fg} />
        <rect x="196" y="212" width="84" height="16" rx="8" fill={fg} />
        <rect x="196" y="256" width="104" height="16" rx="8" fill={fg} />
      </svg>
      <span className={`font-display text-section font-bold ${invert ? "text-white" : "text-ink"}`}>
        Nota{owner && <span className="text-cobalt"> Resto</span>}
      </span>
    </span>
  );
}
