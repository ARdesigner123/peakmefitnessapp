/* eslint-disable @next/next/no-img-element */
import { useId } from "react";
import { ARM_PATH } from "./Logo";

/** The cute default Peak Me buddy: a round little mountain-blob with a sweatband. */
export function DefaultBuddy({ size = 64, mood = "happy" }: { size?: number; mood?: "happy" | "wink" | "excited" }) {
  const uid = useId().replace(/:/g, "");
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" role="img" aria-label="Default avatar">
      <defs>
        <linearGradient id={`bg${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#2b2e3a" />
          <stop offset="1" stopColor="#101015" />
        </linearGradient>
        <linearGradient id={`body${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fb753c" />
          <stop offset="1" stopColor="#ea380c" />
        </linearGradient>
        <clipPath id={`clip${uid}`}>
          <circle cx="60" cy="60" r="60" />
        </clipPath>
      </defs>
      <g clipPath={`url(#clip${uid})`}>
      <circle cx="60" cy="60" r="60" fill={`url(#bg${uid})`} />
      {/* body */}
      <path d="M24 124 C 26 64, 40 32, 60 32 C 80 32, 94 64, 96 124 Z" fill={`url(#body${uid})`} />
      {/* snowy peak tip */}
      <path d="M46 40 C 52 33, 56 30, 60 30 C 64 30, 68 33, 74 40 C 70 43, 66 39, 63 43 C 60 39, 56 44, 52 40 C 50 43, 48 42, 46 40 Z" fill="#fff" />
      {/* sweatband */}
      <rect x="32" y="52" width="56" height="9" rx="4.5" fill="#d7ff3c" />
      <rect x="32" y="55" width="56" height="2.5" fill="#09090c" opacity="0.25" />
      {/* eyes */}
      {mood === "wink" ? (
        <>
          <path d="M44 74 q5 -5 10 0" stroke="#1b1640" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <circle cx="72" cy="74" r="5" fill="#1b1640" />
          <circle cx="73.5" cy="72.5" r="1.6" fill="#fff" />
        </>
      ) : mood === "excited" ? (
        <>
          <path d="M43 76 l6 -5 l6 5" stroke="#1b1640" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M65 76 l6 -5 l6 5" stroke="#1b1640" strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : (
        <>
          <circle cx="49" cy="74" r="5" fill="#1b1640" />
          <circle cx="71" cy="74" r="5" fill="#1b1640" />
          <circle cx="50.5" cy="72.5" r="1.6" fill="#fff" />
          <circle cx="72.5" cy="72.5" r="1.6" fill="#fff" />
        </>
      )}
      {/* cheeks */}
      <ellipse cx="40" cy="84" rx="6" ry="3.5" fill="#ff9ab0" opacity="0.8" />
      <ellipse cx="80" cy="84" rx="6" ry="3.5" fill="#ff9ab0" opacity="0.8" />
      {/* smile */}
      <path d="M53 85 q7 7 14 0" stroke="#1b1640" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      {/* flexing biceps */}
      <g transform="translate(91 66) scale(0.27)">
        <path d={ARM_PATH} fill="#ff6a2b" stroke="#09090c" strokeWidth="9" strokeLinejoin="round" />
        <path d="M10 52 C14 36 26 28 40 29" stroke="#ffd0a8" strokeWidth="8" fill="none" strokeLinecap="round" />
        <rect x="58" y="27" width="34" height="10" rx="3" fill="#d7ff3c" stroke="#09090c" strokeWidth="6" />
      </g>
      <g transform="translate(29 66) scale(-0.27 0.27)">
        <path d={ARM_PATH} fill="#ff6a2b" stroke="#09090c" strokeWidth="9" strokeLinejoin="round" />
        <path d="M10 52 C14 36 26 28 40 29" stroke="#ffd0a8" strokeWidth="8" fill="none" strokeLinecap="round" />
        <rect x="58" y="27" width="34" height="10" rx="3" fill="#d7ff3c" stroke="#09090c" strokeWidth="6" />
      </g>
      </g>
    </svg>
  );
}

export function Avatar({ src, size = 40, name, className = "" }: { src?: string | null; size?: number; name?: string; className?: string }) {
  return (
    <div
      className={`shrink-0 overflow-hidden rounded-full ring-2 ring-coal-800 ${className}`}
      style={{ width: size, height: size }}
      title={name}
    >
      {src ? (
        <img src={src} alt={name ? `${name}'s photo` : "Profile photo"} width={size} height={size} className="h-full w-full object-cover" />
      ) : (
        <DefaultBuddy size={size} />
      )}
    </div>
  );
}
