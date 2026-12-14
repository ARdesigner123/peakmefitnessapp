/* eslint-disable @next/next/no-img-element */
import { useId } from "react";

/** The cute default Peak Me buddy: a round little mountain-blob with a sweatband. */
export function DefaultBuddy({ size = 64, mood = "happy" }: { size?: number; mood?: "happy" | "wink" | "excited" }) {
  const uid = useId().replace(/:/g, "");
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" role="img" aria-label="Default avatar">
      <defs>
        <linearGradient id={`bg${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffe6d5" />
          <stop offset="1" stopColor="#fecaaa" />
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
      <path d="M14 124 C 16 62, 36 30, 60 30 C 84 30, 104 62, 106 124 Z" fill={`url(#body${uid})`} />
      {/* snowy peak tip */}
      <path d="M46 40 C 52 33, 56 30, 60 30 C 64 30, 68 33, 74 40 C 70 43, 66 39, 63 43 C 60 39, 56 44, 52 40 C 50 43, 48 42, 46 40 Z" fill="#fff" />
      {/* sweatband */}
      <rect x="30" y="52" width="60" height="9" rx="4.5" fill="#38bdf8" />
      <rect x="30" y="55" width="60" height="2.5" fill="#fff" opacity="0.7" />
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
      {/* little arms flexing */}
      <path d="M22 96 q-8 -10 -2 -18" stroke="#ea380c" strokeWidth="7" fill="none" strokeLinecap="round" />
      <path d="M98 96 q8 -10 2 -18" stroke="#ea380c" strokeWidth="7" fill="none" strokeLinecap="round" />
      </g>
    </svg>
  );
}

export function Avatar({ src, size = 40, name, className = "" }: { src?: string | null; size?: number; name?: string; className?: string }) {
  return (
    <div
      className={`shrink-0 overflow-hidden rounded-full ring-2 ring-white ${className}`}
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
