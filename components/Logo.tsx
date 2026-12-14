import { useId } from "react";

export const ARM_PATH =
  "M0 62 C2 36 18 18 40 19 C60 20 70 36 64 54 C67 44 67 36 63 30 C55 26 52 10 62 3 C72 -3 92 -1 96 10 C100 20 96 29 88 31 C97 48 100 70 91 85 C85 96 66 100 48 98 C30 97 12 98 0 98 Z";

/** A flexing, muscular arm (right arm: shoulder on the left, fist up top-right). */
export function FlexArm({ size = 40, mirror = false, className = "" }: { size?: number; mirror?: boolean; className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg
      width={size}
      height={size}
      viewBox="-4 -4 108 108"
      className={className}
      style={mirror ? { transform: "scaleX(-1)" } : undefined}
      aria-hidden
    >
      <defs>
        <linearGradient id={`arm${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff8a3d" />
          <stop offset="1" stopColor="#e0260c" />
        </linearGradient>
      </defs>
      {/* arm silhouette */}
      <path
        d={ARM_PATH}
        fill={`url(#arm${id})`}
        stroke="#09090c"
        strokeWidth="5"
        strokeLinejoin="round"
      />
      {/* bicep shine */}
      <path d="M10 52 C14 36 26 28 40 29" stroke="#ffd0a8" strokeWidth="6" fill="none" strokeLinecap="round" opacity=".85" />
      {/* elbow crease */}
      <path d="M50 62 C56 64 62 60 64 54" stroke="#09090c" strokeWidth="4" fill="none" strokeLinecap="round" />
      {/* knuckles */}
      <path d="M68 6 C66 12 66 16 68 20 M79 4 C77 10 77 15 79 19" stroke="#09090c" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      {/* volt wristband */}
      <rect x="58" y="27" width="34" height="10" rx="3" fill="#d7ff3c" stroke="#09090c" strokeWidth="3.5" transform="rotate(5 75 32)" />
      {/* forearm + tricep muscle lines */}
      <path d="M80 50 C85 60 85 72 80 82" stroke="#b01e08" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      <path d="M18 80 C30 84 42 84 52 80" stroke="#b01e08" strokeWidth="3" fill="none" strokeLinecap="round" opacity=".6" />
    </svg>
  );
}

/**
 * PEAKME wordmark that flexes: the name is held up by two muscular arms.
 * `size` is the text height in px; the arms scale with it.
 */
export function Logo({ size = 26, arms = true, className = "", animate = false, intro = false }: { size?: number; arms?: boolean; className?: string; animate?: boolean; intro?: boolean }) {
  // intro: arms slam in, the name punches in, everything shakes, then the arms keep flexing
  const leftAnim = intro
    ? "slam-left .7s cubic-bezier(.2,1.2,.4,1) both, flex 1.6s ease-in-out 1.1s infinite"
    : animate ? "flex 1.6s ease-in-out infinite" : undefined;
  const rightAnim = intro
    ? "slam-right .7s cubic-bezier(.2,1.2,.4,1) .1s both, flex 1.6s ease-in-out 1.9s infinite"
    : animate ? "flex 1.6s ease-in-out .8s infinite" : undefined;
  const arm = Math.round(size * 1.45);
  const shadow = Math.max(2, Math.round(size / 20));
  return (
    <div
      className={`inline-flex items-end ${className}`}
      aria-label="PeakMe"
      style={intro ? { animation: "shake .4s ease-in-out .75s" } : undefined}
    >
      {arms && (
        <span className="inline-block origin-bottom-right" style={{ animation: leftAnim }}>
          <FlexArm size={arm} mirror />
        </span>
      )}
      <span
        className="font-display italic leading-none text-fg"
        style={{
          fontSize: size,
          paddingBottom: size * 0.12,
          marginLeft: arms ? -size * 0.04 : 0,
          marginRight: arms ? size * 0.1 : 0,
          letterSpacing: size * 0.01,
          transform: "skewX(-6deg)",
          display: "inline-block",
          animation: intro ? "zoom-punch .7s cubic-bezier(.2,1,.3,1) .35s both" : undefined,
          textShadow: `${shadow}px ${shadow}px 0 #b8260a`,
        }}
      >
        PEAK
        <span className="bg-gradient-to-b from-peak-300 to-peak-600 bg-clip-text text-transparent" style={{ textShadow: "none", filter: `drop-shadow(${shadow}px ${shadow}px 0 rgba(255,255,255,.12))` }}>
          ME
        </span>
      </span>
      {arms && (
        <span className="inline-block origin-bottom-left" style={{ animation: rightAnim }}>
          <FlexArm size={arm} />
        </span>
      )}
    </div>
  );
}

/** Square app badge: a flexed arm on a fiery tile. */
export function LogoBadge({ size = 40 }: { size?: number }) {
  return (
    <span
      className="inline-flex items-center justify-center rounded-xl bg-gradient-to-br from-peak-400 to-peak-700 shadow-lg shadow-peak-600/40"
      style={{ width: size, height: size }}
    >
      <FlexArm size={size * 0.8} />
    </span>
  );
}
