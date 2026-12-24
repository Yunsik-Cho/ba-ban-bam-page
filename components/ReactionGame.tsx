import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import DiamondLogo from './DiamondLogo';

type Phase = 'ready' | 'wait' | 'go' | 'early' | 'done';
type ReactionBoard = { reaction: { id: string; name: string; score: number }[]; myReaction: { average: number; rounds: number[] } | null };
export default function ReactionGame({ token, onBack }: { token: string; onBack: () => void }) {
  const [phase, setPhase] = useState<Phase>('ready');
  const phaseRef = useRef<Phase>('ready');
  const [rounds, setRounds] = useState<number[]>([]);
  const roundsRef = useRef<number[]>([]);
  const timer = useRef<number | null>(null);
  const signalAt = useRef(0);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle');
  const [board, setBoard] = useState<ReactionBoard | null>(null);
  const [boardError, setBoardError] = useState('');
  const loadBoard = async () => {
    try {
      const response = await fetch('/api/arcade', { headers: { Authorization: 'Bearer ' + token }, cache: 'no-store' });
      if (!response.ok) throw new Error();
      setBoard(await response.json()); setBoardError('');
    } catch { setBoardError('기록을 불러오지 못했습니다.'); }
  };
  useEffect(() => { void loadBoard(); }, [token]);
  const transition = (next: Phase) => { phaseRef.current = next; setPhase(next); };
  useEffect(() => () => { if (timer.current !== null) window.clearTimeout(timer.current); }, []);
  useLayoutEffect(() => { if (phase === 'go') signalAt.current = performance.now(); }, [phase]);
  const save = async (values: number[]) => {
    setSaveState('saving');
    try {
      const response = await fetch('/api/arcade', { method: 'POST', headers: {
        'Content-Type': 'application/json', Authorization: 'Bearer ' + token,
      }, body: JSON.stringify({ rounds: values }) });
      if (!response.ok) throw new Error();
      setSaveState('saved');
      void loadBoard();
    } catch { setSaveState('failed'); }
  };
  const beginRound = () => {
    transition('wait');
    const random = crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296;
    timer.current = window.setTimeout(() => { timer.current = null; transition('go'); }, 1500 + random * 3500);
  };
  const act = () => {
    const current = phaseRef.current;
    if (current === 'ready' || current === 'early') { beginRound(); return; }
    if (current === 'wait') {
      if (timer.current !== null) window.clearTimeout(timer.current);
      timer.current = null; transition('early'); return;
    }
    if (current !== 'go') return;
    const ms = Math.round(performance.now() - signalAt.current);
    if (ms < 80 || ms > 5000) { transition('early'); return; }
    const next = [...roundsRef.current, ms];
    roundsRef.current = next; setRounds(next);
    if (next.length === 3) { transition('done'); void save(next); }
    else transition('ready');
  };
  const reset = () => {
    roundsRef.current = []; setRounds([]); setSaveState('idle'); transition('ready');
  };
  const average = rounds.length ? Math.round(rounds.reduce((a, b) => a + b, 0) / rounds.length) : 0;
  const labels: Record<Phase, string> = { ready: '눌러서 시작', wait: '초록색이 될 때까지 기다리세요', go: '지금 누르세요!', early: '너무 빠르거나 늦었습니다. 다시 시도', done: '측정 완료' };
  return <main className="min-h-screen bg-neutral-950 px-4 py-6 text-white sm:px-8">
    <div className="mx-auto max-w-3xl">
      <button onClick={onBack} className="text-sm font-bold text-gray-400">← 젊음 측정기로 돌아가기</button>
      <header className="mb-10 mt-10 text-center">
        <DiamondLogo className="mx-auto mb-8 h-12 w-32" />
        <h1 className="text-4xl font-black italic leading-none tracking-tighter md:text-7xl">반응속도 <span className="text-brand">측정</span></h1>
        <p className="mt-4 font-mono text-[10px] font-black uppercase tracking-[0.4em] text-brand">Reaction Time</p>
      </header>
      <div className="mb-3 flex justify-between text-sm text-gray-300"><span>측정 {rounds.length} / 3회</span><span>{rounds.length ? '현재 평균 ' + average + 'ms' : '기록 없음'}</span></div>
      {phase !== 'done' ? <button type="button" onPointerDown={e => { e.preventDefault(); act(); }}
        onKeyDown={e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) act(); } }}
        className={`flex h-64 w-full touch-manipulation select-none items-center justify-center rounded-3xl px-6 text-center text-2xl font-black sm:h-80 ${phase === 'go' ? 'bg-emerald-500 text-neutral-950' : phase === 'wait' ? 'bg-rose-700' : 'bg-neutral-800'}`}>
        {labels[phase]}
      </button> : <section className="rounded-3xl border border-white/10 bg-neutral-900 p-6 text-center">
        <h2 className="text-2xl font-black">평균 {average}ms</h2>
        <p className="mt-2 text-sm text-gray-400">{rounds.join(' · ')} ms</p>
        <p className="mt-3 text-sm">{saveState === 'saving' ? '저장 중…' : saveState === 'saved' ? '기록 저장 완료' : '저장 실패'}</p>
        {saveState === 'failed' && <button onClick={() => void save(rounds)} className="mt-3 text-brand underline">다시 저장</button>}
        <button disabled={saveState === 'saving' || saveState === 'failed'} onClick={reset}
          className="mt-4 rounded-xl bg-brand px-5 py-2 font-bold disabled:opacity-50">다시 측정</button>
      </section>}
      <div className="mt-3 grid grid-cols-3 gap-2">
        {[0, 1, 2].map(i => <div key={i} className="rounded-xl bg-white/5 p-3 text-center">
          <p className="text-xs text-gray-400">{i + 1}회</p>
          <p className="mt-1 font-bold tabular-nums">{rounds[i] ? rounds[i] + 'ms' : '—'}</p>
        </div>)}
      </div>
      <section className="mt-6 rounded-3xl border border-white/10 bg-neutral-900 p-5">
        <h2 className="text-xl font-black">반응속도 기록</h2>
        <p className="mt-2 text-sm text-amber-300">내 최고 기록 · {board?.myReaction ? board.myReaction.average + 'ms' : '아직 없음'}</p>
        {boardError && <p className="mt-2 text-sm text-rose-300">{boardError} <button onClick={() => void loadBoard()} className="underline">다시 시도</button></p>}
        <ol className="mt-4 space-y-2">
          {board?.reaction.map((row, i) => <li key={row.id} className="flex justify-between rounded-xl bg-white/5 px-3 py-2 text-sm">
            <span>{i + 1}위 · {row.name}</span><span className="tabular-nums text-brand">{row.score}ms</span>
          </li>)}
        </ol>
        {board && !board.reaction.length && <p className="mt-3 text-sm text-gray-400">아직 등록된 3회 기록이 없습니다.</p>}
      </section>
    </div>
  </main>;
}
