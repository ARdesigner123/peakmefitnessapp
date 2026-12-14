export function Logo({ className = "" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <svg viewBox="0 0 40 40" className="h-8 w-8" aria-hidden>
        <rect width="40" height="40" rx="12" fill="#f95316" />
        <path d="M6 31 L16 13 L21 21 L25 15 L34 31 Z" fill="#fff" />
        <path d="M13.5 17.5 L16 13 L18.6 17.2 L16.5 16.2 Z" fill="#ffe6d5" />
      </svg>
      <span className="text-xl font-black tracking-tight">
        Peak<span className="text-peak-500">Me</span>
      </span>
    </div>
  );
}
