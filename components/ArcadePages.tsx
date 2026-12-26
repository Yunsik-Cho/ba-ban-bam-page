import React, { useEffect, useState } from 'react';
import DiamondLogo from './DiamondLogo';
import ActivityRankings from './ActivityRankings';
import { Medal } from 'lucide-react';

export function YouthHub({ onBack, onDodge, onReaction }: { onBack: () => void; onDodge: () => void; onReaction: () => void }) {
  return <main className="min-h-screen bg-neutral-950 px-4 py-6 text-white sm:px-8">
    <div className="mx-auto max-w-5xl">
      <button onClick={onBack} className="text-sm font-bold text-gray-400">← 허브로 돌아가기</button>
      <header className="mb-12 mt-10 text-center">
        <DiamondLogo className="mx-auto mb-8 h-12 w-32" />
        <h1 className="text-4xl font-black italic leading-none tracking-tighter md:text-7xl">바보이반 <span className="text-brand">젊음 측정기</span></h1>
        <p className="mt-4 font-mono text-[10px] font-black uppercase tracking-[0.4em] text-brand">Youth Arcade</p>
      </header>
      <div className="grid gap-4 md:grid-cols-2">
        {[{ title: '탄막 피하기', sub: 'Dodge Game', action: onDodge }, { title: '반응속도 측정', sub: 'Reaction Time', action: onReaction }].map(item =>
          <button key={item.title} onClick={item.action} className="rounded-3xl border border-white/10 bg-neutral-900 p-7 text-left transition-colors hover:border-brand/60">
            <p className="font-mono text-xs font-bold uppercase tracking-widest text-brand">{item.sub}</p>
            <h2 className="mt-3 text-2xl font-black">{item.title}</h2>
            <span className="mt-5 inline-block text-sm text-gray-400">게임 시작 →</span>
          </button>)}
      </div>
    </div>
  </main>;
}

type Ranked = { id: string; name: string; score: number };
type Rankings = { dodge: Ranked[]; reaction: Ranked[] };
export function HallOfFame({ token, onBack }: { token: string; onBack: () => void }) {
  const [rankings, setRankings] = useState<Rankings | null>(null);
  const [category, setCategory] = useState<'dodge' | 'reaction'>('dodge');
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const medals = [
    'border-amber-200 bg-gradient-to-br from-yellow-200 via-amber-400 to-amber-700 text-amber-950 shadow-[0_0_18px_rgba(251,191,36,0.42)]',
    'border-slate-200 bg-gradient-to-br from-white via-slate-300 to-slate-500 text-slate-900 shadow-[0_0_16px_rgba(203,213,225,0.3)]',
    'border-orange-200 bg-gradient-to-br from-orange-200 via-amber-700 to-orange-950 text-orange-50 shadow-[0_0_16px_rgba(194,65,12,0.3)]',
  ];
  useEffect(() => {
    let active = true;
    fetch('/api/arcade', { headers: { Authorization: 'Bearer ' + token }, cache: 'no-store' })
      .then(async response => { if (!response.ok) throw new Error(); return response.json(); })
      .then(data => { if (active) { setRankings(data); setError(''); } })
      .catch(() => { if (active) setError('순위표를 불러오지 못했습니다.'); });
    return () => { active = false; };
  }, [token, retry]);
  return <main className="min-h-screen bg-neutral-950 px-4 py-6 text-white sm:px-8">
    <div className="mx-auto max-w-3xl">
      <button onClick={onBack} className="text-sm font-bold text-gray-400">← 허브로 돌아가기</button>
      <header className="mb-10 mt-10 text-center">
        <DiamondLogo className="mx-auto mb-8 h-12 w-32" />
        <h1 className="text-4xl font-black italic leading-none tracking-tighter md:text-7xl">명예의 <span className="text-brand">전당</span></h1>
        <p className="mt-4 font-mono text-[10px] font-black uppercase tracking-[0.4em] text-brand">Hall of Fame</p>
      </header>
      <div className="flex gap-2">
        {(['dodge', 'reaction'] as const).map(key => <button key={key} onClick={() => setCategory(key)}
          className={`rounded-xl px-4 py-2 font-bold ${category === key ? 'bg-brand' : 'bg-white/10'}`}>
          {key === 'dodge' ? '탄막 피하기' : '반응속도'}
        </button>)}
      </div>
      <p className="mt-3 text-xs text-gray-400">{category === 'dodge' ? '생존 시간이 긴 순서' : '3회 평균 반응시간이 짧은 순서'}</p>
      {error && <p className="mt-4 text-rose-300">{error} <button onClick={() => setRetry(n => n + 1)} className="underline">다시 시도</button></p>}
      {!rankings && !error && <p className="mt-4">순위표 불러오는 중…</p>}
      <ol className="mt-4 space-y-2">
        {rankings?.[category].map((row, index) => <li key={row.id} className="flex items-center gap-4 rounded-xl border border-white/10 bg-neutral-900 px-4 py-3">
          {index < 3
            ? <span aria-label={`${index + 1}위`} className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border ${medals[index]}`}><Medal size={18} strokeWidth={2.5} /></span>
            : <span className="w-9 shrink-0 pl-2 font-bold tabular-nums text-gray-400">{index + 1}</span>}
          <span className="flex-1 font-bold">{row.name}</span>
          <span className="tabular-nums text-amber-300">{category === 'dodge' ? (row.score / 1000).toFixed(2) + '초' : row.score + 'ms'}</span>
        </li>)}
      </ol>
      {rankings && !rankings[category].length && <p className="mt-4 text-gray-400">아직 기록이 없습니다.</p>}
      <ActivityRankings token={token} />
    </div>
  </main>;
}
