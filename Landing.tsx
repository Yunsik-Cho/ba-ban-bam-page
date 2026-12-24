import React, { useEffect, useState } from 'react';
import { MousePointer2, Sparkles } from 'lucide-react';

const target = new Date('2026-12-27T17:00:00+09:00').getTime();

function countdown() {
  const seconds = Math.max(0, Math.floor((target - Date.now()) / 1000));
  return {
    days: Math.floor(seconds / 86400),
    hours: Math.floor(seconds / 3600) % 24,
    minutes: Math.floor(seconds / 60) % 60,
    seconds: seconds % 60,
  };
}

function DiamondLogo() {
  return <svg viewBox="0 0 240 80" className="text-brand filter drop-shadow-[0_0_8px_rgba(252,110,34,0.5)] w-40 h-16 mb-12 animate-pulse" aria-hidden="true">
    <g fill="none" stroke="currentColor" strokeWidth="4" strokeLinejoin="round">
      <path d="M20 40 L50 10 L80 40 L50 70 Z" /><line x1="20" y1="40" x2="80" y2="40" />
      <path d="M70 40 L100 10 L130 40 L100 70 Z" /><line x1="70" y1="40" x2="130" y2="40" />
      <path d="M120 40 L150 10 L180 40 L150 70 Z" className="text-white" />
      <path d="M170 40 L200 10 L230 40 L200 70 Z" /><line x1="170" y1="40" x2="230" y2="40" />
    </g>
  </svg>;
}

export default function Landing({ onEnter }: { onEnter: () => void }) {
  const [time, setTime] = useState(countdown);
  useEffect(() => {
    const timer = window.setInterval(() => setTime(countdown()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  return <main onClick={onEnter} role="button" tabIndex={0} aria-label="바보이반 입장하기"
    onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onEnter(); } }}
    className="fixed inset-0 z-[2000] flex flex-col items-center justify-center bg-black cursor-pointer overflow-hidden animate-[fadeIn_1.5s_ease-out] text-white">
    <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(252,110,34,0.15)_0%,transparent_70%)] animate-pulse" />
    <div className="absolute inset-0 bg-[url('/noise.svg')] opacity-30 mix-blend-overlay" />
    <div className="relative z-10 flex flex-col items-center text-center px-6">
      <DiamondLogo />
      <div className="flex items-center gap-3 md:gap-6 mb-8">
        <div className="h-px w-8 md:w-16 bg-brand/50" />
        <Sparkles className="text-brand w-6 h-6 md:w-8 md:h-8 animate-pulse" />
        <span className="text-brand text-sm md:text-xl font-black tracking-[1em] uppercase">babanbam</span>
        <Sparkles className="w-6 h-6 md:w-8 md:h-8 animate-pulse" />
        <div className="h-px w-8 md:w-16 bg-brand/50" />
      </div>
      <h1 className="text-[clamp(2.7rem,11vw,6rem)] md:text-[12rem] font-black tracking-tighter text-white mb-12 uppercase italic leading-none">바보이반의 밤</h1>
      <div className="flex items-center gap-4 md:gap-8 bg-white/5 backdrop-blur-3xl px-6 sm:px-8 py-6 md:px-16 md:py-8 rounded-3xl border border-white/10 shadow-2xl">
        {([['Days', time.days], ['Hours', time.hours], ['Mins', time.minutes], ['Secs', time.seconds]] as const).map(([label, value], index) =>
          <React.Fragment key={label}>
            {index > 0 && <div className="h-12 w-px bg-white/10" />}
            <div className="flex flex-col">
              <span className={`${index === 0 ? 'text-brand' : 'text-white'} text-4xl md:text-6xl font-black tabular-nums`}>{index === 0 ? value : String(value).padStart(2, '0')}</span>
              <span className="text-white/40 text-[10px] font-bold uppercase tracking-widest mt-1">{label}</span>
            </div>
          </React.Fragment>
        )}
      </div>
      <div className="mt-12 flex items-center gap-3 px-8 py-3 rounded-full border border-white/10 bg-white/5 text-white/50 animate-bounce">
        <MousePointer2 size={18} />
        <span className="text-sm font-bold tracking-[0.4em] uppercase">Click to Enter</span>
      </div>
    </div>
  </main>;
}
