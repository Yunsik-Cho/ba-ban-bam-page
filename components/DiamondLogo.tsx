import React from 'react';

export default function DiamondLogo({ className = 'w-20 h-8', color = 'text-brand' }: {
  className?: string; color?: string;
}) {
  return <svg viewBox="0 0 240 80" aria-hidden="true"
    className={`${color} filter drop-shadow-[0_0_8px_rgba(252,110,34,0.5)] ${className}`}>
    <g fill="none" stroke="currentColor" strokeWidth="4" strokeLinejoin="round">
      <path d="M20 40 L50 10 L80 40 L50 70 Z M70 40 L100 10 L130 40 L100 70 Z" />
      <path d="M20 40 H80 M70 40 H130 M170 40 H230" />
      <path d="M120 40 L150 10 L180 40 L150 70 Z" className="text-white" />
      <path d="M170 40 L200 10 L230 40 L200 70 Z" />
    </g>
  </svg>;
}
