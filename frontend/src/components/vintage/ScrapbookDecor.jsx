import React from 'react';

export function WashiTape({ className = '', variant = 'gold', rotate = '-3deg' }) {
  return (
    <div
      aria-hidden="true"
      style={{ transform: `rotate(${rotate})` }}
      className={`pointer-events-none h-5 w-24 rounded-[1px] ${
        variant === 'olive' ? 'washi-tape-olive' : 'washi-tape'
      } ${className}`}
    />
  );
}

export function PaperClip({ className = '' }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 36 80"
      fill="none"
      className={`pointer-events-none h-14 w-7 text-walnut-brown/80 drop-shadow-sm ${className}`}
    >
      <path
        d="M11 22V58C11 65.1797 16.8203 71 24 71C31.1797 71 33 65.1797 33 58V18C33 10.268 26.732 4 19 4C11.268 4 5 10.268 5 18V54C5 59.5228 9.47715 64 15 64C20.5228 64 25 59.5228 25 54V22"
        stroke="currentColor"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function DateStamp({ dateText, label = 'ARCHIVED', className = '', rotate = '-4deg' }) {
  return (
    <div
      style={{ transform: `rotate(${rotate})` }}
      className={`vintage-stamp inline-flex flex-col items-center rounded-sm bg-cream/60 px-3 py-1 text-center font-ui uppercase tracking-[0.18em] text-walnut-brown ${className}`}
    >
      <span className="text-[9px] font-semibold opacity-75">{label}</span>
      <span className="font-display text-xs font-bold tracking-widest text-text-dark">
        {dateText}
      </span>
    </div>
  );
}

export function PressedFlower({ className = '' }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 120 140"
      fill="none"
      className={`pointer-events-none opacity-45 ${className}`}
    >
      <path
        d="M60 132 C59 98, 56 68, 62 32"
        stroke="#654B38"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M59 92 C40 85, 30 72, 26 58 C40 62, 52 74, 59 92 Z"
        fill="#77745A"
        fillOpacity="0.45"
        stroke="#654B38"
        strokeWidth="1"
      />
      <path
        d="M60 74 C78 68, 90 54, 94 40 C78 44, 66 56, 60 74 Z"
        fill="#77745A"
        fillOpacity="0.4"
        stroke="#654B38"
        strokeWidth="1"
      />
      <ellipse cx="62" cy="22" rx="9" ry="14" fill="#B69A73" fillOpacity="0.55" stroke="#654B38" />
      <ellipse cx="47" cy="30" rx="12" ry="8" transform="rotate(-25 47 30)" fill="#E6D7BB" fillOpacity="0.7" stroke="#654B38" />
      <ellipse cx="77" cy="30" rx="12" ry="8" transform="rotate(25 77 30)" fill="#E6D7BB" fillOpacity="0.7" stroke="#654B38" />
      <circle cx="62" cy="32" r="5" fill="#A67C52" />
    </svg>
  );
}
