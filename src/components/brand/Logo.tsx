import { useId } from "react";

/** Emblema original de REGNUM: escudo con corona y torre estilizada. */
export function LogoMark({ className }: { className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 64 64" className={className} role="img" aria-label="Emblema de REGNUM">
      <defs>
        <linearGradient id={`${id}-g`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff3cc" />
          <stop offset="0.35" stopColor="#f0cf72" />
          <stop offset="0.7" stopColor="#c99a35" />
          <stop offset="1" stopColor="#7c5a1a" />
        </linearGradient>
        <linearGradient id={`${id}-d`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#26262d" />
          <stop offset="1" stopColor="#0a0a0c" />
        </linearGradient>
      </defs>
      <path
        d="M32 3 L56 11 V30 C56 45 45 55 32 61 C19 55 8 45 8 30 V11 Z"
        fill={`url(#${id}-d)`}
        stroke={`url(#${id}-g)`}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path d="M32 8 L51 14.5 V30 C51 42 43 50 32 55.5 C21 50 13 42 13 30 V14.5 Z" fill="none" stroke="#d4af37" strokeOpacity="0.35" strokeWidth="1" />
      {/* corona */}
      <path
        d="M20 22 L23.5 14 L28 19.5 L32 11.5 L36 19.5 L40.5 14 L44 22 Z"
        fill={`url(#${id}-g)`}
        stroke="#5a3f10"
        strokeWidth="0.8"
        strokeLinejoin="round"
      />
      <circle cx="23.5" cy="13.4" r="1.5" fill="#fff3cc" />
      <circle cx="32" cy="10.8" r="1.7" fill="#fff3cc" />
      <circle cx="40.5" cy="13.4" r="1.5" fill="#fff3cc" />
      {/* rey estilizado */}
      <path
        d="M27 25 H37 L35.4 30 C38.6 31.4 39.8 34 38.4 36.4 L36 38 L37.2 44 H26.8 L28 38 L25.6 36.4 C24.2 34 25.4 31.4 28.6 30 Z"
        fill={`url(#${id}-g)`}
        stroke="#5a3f10"
        strokeWidth="0.8"
        strokeLinejoin="round"
      />
      <path d="M23.5 44.5 H40.5 L42 48.5 H22 Z" fill={`url(#${id}-g)`} stroke="#5a3f10" strokeWidth="0.8" strokeLinejoin="round" />
    </svg>
  );
}

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`font-display font-bold tracking-[0.32em] uppercase ${className}`}>
      <span className="gold-text">Regnum</span>
    </span>
  );
}
