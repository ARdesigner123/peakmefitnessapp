/* eslint-disable @next/next/no-img-element */
import { useId } from "react";
import { getCharacter } from "@/lib/characters";
import { ARM_PATH } from "./Logo";

type Mood = "happy" | "wink" | "excited";
const INK = "#1b1640";

/** A Peak Me buddy character: a little mountain-blob with flexing biceps. */
export function Buddy({ size = 64, mood = "happy", character }: { size?: number; mood?: Mood; character?: string | null }) {
  const uid = useId().replace(/:/g, "");
  const c = getCharacter(character);
  const acc = c.accessory;
  const armFill = c.body[0];

  const arm = (transform: string) => (
    <g transform={transform}>
      <path d={ARM_PATH} fill={armFill} stroke="#09090c" strokeWidth="9" strokeLinejoin="round" />
      <path d="M10 52 C14 36 26 28 40 29" stroke="#fff" strokeOpacity=".55" strokeWidth="8" fill="none" strokeLinecap="round" />
      <rect x="58" y="27" width="34" height="10" rx="3" fill={c.band} stroke="#09090c" strokeWidth="6" />
    </g>
  );

  const eyesHidden = acc === "shades" || acc === "visor";
  const eyeColor = acc === "mask" ? "#fff" : INK;

  return (
    <svg width={size} height={size} viewBox="0 0 120 120" role="img" aria-label={`${c.name} avatar`}>
      <defs>
        <linearGradient id={`bg${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={c.bg[0]} />
          <stop offset="1" stopColor={c.bg[1]} />
        </linearGradient>
        <linearGradient id={`body${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={c.body[0]} />
          <stop offset="1" stopColor={c.body[1]} />
        </linearGradient>
        <clipPath id={`clip${uid}`}>
          <circle cx="60" cy="60" r="60" />
        </clipPath>
      </defs>
      <g clipPath={`url(#clip${uid})`}>
        <circle cx="60" cy="60" r="60" fill={`url(#bg${uid})`} />
        {/* body */}
        <path d="M24 124 C 26 64, 40 32, 60 32 C 80 32, 94 64, 96 124 Z" fill={`url(#body${uid})`} />

        {/* horns sit behind the head line */}
        {acc === "horns" && (
          <>
            <path d="M42 46 C 32 40, 30 28, 34 18 C 38 28, 44 34, 50 38 Z" fill="#f4ead7" stroke="#09090c" strokeWidth="2.5" />
            <path d="M78 46 C 88 40, 90 28, 86 18 C 82 28, 76 34, 70 38 Z" fill="#f4ead7" stroke="#09090c" strokeWidth="2.5" />
          </>
        )}

        {/* snowy peak tip */}
        {acc !== "beanie" && (
          <path d="M46 40 C 52 33, 56 30, 60 30 C 64 30, 68 33, 74 40 C 70 43, 66 39, 63 43 C 60 39, 56 44, 52 40 C 50 43, 48 42, 46 40 Z" fill="#fff" />
        )}

        {/* sweatband */}
        {acc !== "beanie" && acc !== "mask" && (
          <>
            <rect x="32" y="52" width="56" height="9" rx="4.5" fill={c.band} />
            <rect x="32" y="55" width="56" height="2.5" fill="#09090c" opacity="0.25" />
          </>
        )}

        {/* ninja mask */}
        {acc === "mask" && (
          <>
            <rect x="26" y="64" width="68" height="18" rx="6" fill={c.band} />
            <path d="M92 70 l14 -6 l-4 10 z" fill={c.band} />
          </>
        )}

        {/* eyes */}
        {!eyesHidden &&
          (mood === "wink" ? (
            <>
              <path d="M44 74 q5 -5 10 0" stroke={eyeColor} strokeWidth="3.5" fill="none" strokeLinecap="round" />
              <circle cx="72" cy="74" r="5" fill={eyeColor} />
            </>
          ) : mood === "excited" ? (
            <>
              <path d="M43 76 l6 -5 l6 5" stroke={eyeColor} strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M65 76 l6 -5 l6 5" stroke={eyeColor} strokeWidth="3.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </>
          ) : (
            <>
              <circle cx="49" cy="74" r="5" fill={eyeColor} />
              <circle cx="71" cy="74" r="5" fill={eyeColor} />
              {acc !== "mask" && (
                <>
                  <circle cx="50.5" cy="72.5" r="1.6" fill="#fff" />
                  <circle cx="72.5" cy="72.5" r="1.6" fill="#fff" />
                </>
              )}
            </>
          ))}

        {/* sunglasses */}
        {acc === "shades" && (
          <>
            <path d="M36 68 h20 a2 2 0 0 1 2 2 v4 a8 8 0 0 1 -8 8 h-6 a8 8 0 0 1 -8 -8 v-4 a2 2 0 0 1 2 -2 z" fill="#09090c" />
            <path d="M62 68 h20 a2 2 0 0 1 2 2 v4 a8 8 0 0 1 -8 8 h-6 a8 8 0 0 1 -8 -8 v-4 a2 2 0 0 1 2 -2 z" fill="#09090c" />
            <rect x="56" y="69" width="8" height="3" fill="#09090c" />
            <path d="M40 71 l6 0" stroke="#fff" strokeOpacity=".6" strokeWidth="2" strokeLinecap="round" />
            <path d="M66 71 l6 0" stroke="#fff" strokeOpacity=".6" strokeWidth="2" strokeLinecap="round" />
          </>
        )}

        {/* cyber visor */}
        {acc === "visor" && (
          <>
            <rect x="30" y="66" width="60" height="14" rx="7" fill={c.band} opacity="0.9" />
            <rect x="34" y="69" width="52" height="3" rx="1.5" fill="#fff" opacity="0.8" />
          </>
        )}

        {/* cheeks + smile */}
        {acc !== "mask" && (
          <>
            <ellipse cx="40" cy="86" rx="6" ry="3.5" fill="#ff9ab0" opacity="0.8" />
            <ellipse cx="80" cy="86" rx="6" ry="3.5" fill="#ff9ab0" opacity="0.8" />
          </>
        )}
        <path d="M53 88 q7 7 14 0" stroke={INK} strokeWidth="3.5" fill="none" strokeLinecap="round" />

        {/* beanie */}
        {acc === "beanie" && (
          <>
            <path d="M30 58 C 30 34, 44 24, 60 24 C 76 24, 90 34, 90 58 Z" fill="#ff5a1f" />
            <rect x="28" y="52" width="64" height="10" rx="5" fill="#fff" />
            <circle cx="60" cy="22" r="7" fill="#fff" />
          </>
        )}

        {/* crown */}
        {acc === "crown" && (
          <>
            <path d="M42 34 L44 14 L52 24 L60 8 L68 24 L76 14 L78 34 Z" fill="#ffd43b" stroke="#09090c" strokeWidth="2.5" strokeLinejoin="round" />
            <circle cx="60" cy="26" r="3" fill="#e11d48" />
            <circle cx="49" cy="29" r="2" fill="#22d3ee" />
            <circle cx="71" cy="29" r="2" fill="#22d3ee" />
          </>
        )}

        {/* flexing biceps */}
        {arm("translate(91 66) scale(0.27)")}
        {arm("translate(29 66) scale(-0.27 0.27)")}
      </g>
    </svg>
  );
}

/** Backwards-compatible name for the default character */
export function DefaultBuddy(props: { size?: number; mood?: Mood; character?: string | null }) {
  return <Buddy {...props} />;
}

export function Avatar({
  src,
  character,
  size = 40,
  name,
  premium = false,
  className = "",
}: {
  src?: string | null;
  character?: string | null;
  size?: number;
  name?: string;
  premium?: boolean;
  className?: string;
}) {
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} title={name}>
      <div className={`h-full w-full overflow-hidden rounded-full ring-2 ${premium ? "ring-amber-400" : "ring-coal-800"} ${className}`}>
        {src ? (
          <img src={src} alt={name ? `${name}'s photo` : "Profile photo"} width={size} height={size} className="h-full w-full object-cover" />
        ) : (
          <Buddy size={size} character={character} />
        )}
      </div>
      {premium && size >= 32 && (
        <span
          className="absolute -right-1 -top-1 flex items-center justify-center rounded-full bg-gradient-to-br from-amber-300 to-amber-500 shadow"
          style={{ width: size * 0.38, height: size * 0.38, fontSize: size * 0.22 }}
          aria-label="Premium member"
        >
          👑
        </span>
      )}
    </div>
  );
}
