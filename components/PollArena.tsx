import React, { useEffect, useRef, useState } from 'react';
import type { LivePoll, PollChoice, PollMember, PollPosition } from '../lib/polls';

type Point = { x: number; y: number };
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

function Token({ member, mine = false }: { member: PollMember; mine?: boolean }) {
  return <span title={member.name} aria-label={member.name}
    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border text-[10px] font-black tracking-tighter sm:h-14 sm:w-14 sm:text-sm ${mine
      ? 'border-amber-200 bg-amber-400 text-neutral-950 ring-2 ring-amber-300/50'
      : 'border-white/25 bg-neutral-800 text-white'}`}>{Array.from(member.name).slice(0, 3).join('')}</span>;
}

export default function PollArena({ poll, me, onlineMemberIds, locked, onChoice }: {
  poll: LivePoll; me: PollMember | null; onlineMemberIds: string[]; locked: boolean; onChoice: (choice: PollChoice, position: PollPosition) => void;
}) {
  const myVote = poll.votes.find(vote => vote.member.id === me?.id);
  const choice = myVote?.choice || null;
  const start = (): Point => myVote?.position || ({ x: choice === 'agree' ? 0.25 : choice === 'disagree' ? 0.75 : 0.5, y: 0.8 });
  const [position, setPosition] = useState<Point>(start);
  const [target, setTarget] = useState<Point | null>(null);
  const pos = useRef(position), destination = useRef<Point | null>(null);
  const board = useRef<HTMLDivElement>(null), frame = useRef<number | null>(null), time = useRef(0);
  const lastSent = useRef(0);
  const selected = useRef<PollChoice | null>(choice);
  const callback = useRef(onChoice), frozen = useRef(locked);
  callback.current = onChoice; frozen.current = locked;

  useEffect(() => {
    selected.current = choice;
    if (destination.current) return;
    const x = pos.current.x;
    if ((!choice && Math.abs(x - 0.5) > 0.01) || (choice === 'agree' && x >= 0.5) || (choice === 'disagree' && x < 0.5)) {
      const restored = start(); pos.current = restored; setPosition(restored);
    }
  }, [choice]);
  useEffect(() => {
    if (locked) {
      destination.current = null; setTarget(null);
      if (frame.current !== null) cancelAnimationFrame(frame.current);
      frame.current = null; time.current = 0;
    }
  }, [locked]);
  useEffect(() => () => { if (frame.current !== null) cancelAnimationFrame(frame.current); }, []);

  const step = useRef<(timestamp: number) => void>(() => {});
  step.current = timestamp => {
    const goal = destination.current, area = board.current;
    if (!goal || !area || frozen.current) { frame.current = null; return; }
    const dt = time.current ? Math.min(40, timestamp - time.current) : 16;
    time.current = timestamp;
    const w = area.clientWidth || 1, h = area.clientHeight || 1;
    const dx = (goal.x - pos.current.x) * w, dy = (goal.y - pos.current.y) * h;
    const distance = Math.hypot(dx, dy), travel = 460 * dt / 1000;
    const next = distance <= travel ? goal : {
      x: pos.current.x + dx / distance * travel / w,
      y: pos.current.y + dy / distance * travel / h,
    };
    pos.current = next; setPosition(next);
    const side: PollChoice = next.x < 0.5 ? 'agree' : 'disagree';
    if (Math.abs(next.x - 0.5) > 0.015 && side !== selected.current) {
      selected.current = side; lastSent.current = timestamp; callback.current(side, next);
    } else if (selected.current === side && Math.abs(next.x - 0.5) > 0.015 && timestamp - lastSent.current >= 400) {
      lastSent.current = timestamp; callback.current(side, next);
    }
    if (distance <= travel) {
      if (selected.current !== side || Math.abs(next.x - 0.5) <= 0.015) selected.current = side;
      callback.current(side, next);
      destination.current = null; frame.current = null; time.current = 0; setTarget(null);
    }
    else frame.current = requestAnimationFrame(t => step.current(t));
  };
  const move = (p: Point) => {
    if (!me || frozen.current) return;
    const goal = { x: clamp(p.x, 0.1, 0.9), y: clamp(p.y, 0.16, 0.88) };
    destination.current = goal; setTarget(goal);
    if (frame.current === null) { time.current = 0; frame.current = requestAnimationFrame(t => step.current(t)); }
  };
  const pointAt = (event: React.PointerEvent<HTMLDivElement>) => {
    const r = event.currentTarget.getBoundingClientRect();
    move({ x: (event.clientX - r.left) / r.width, y: (event.clientY - r.top) / r.height });
  };
  const onlineVoters = poll.votes.filter(v => v.member.id === me?.id || onlineMemberIds.includes(v.member.id));
  const counts = { agree: 0, disagree: 0 };
  onlineVoters.forEach(v => { counts[v.choice]++; });
  return <div ref={board} tabIndex={locked || !me ? -1 : 0} role="group" aria-label="투표판. 클릭하거나 터치하여 이동하세요."
    onPointerDown={e => { if (locked || e.button !== 0) return; e.currentTarget.setPointerCapture(e.pointerId); pointAt(e); }}
    onPointerMove={e => { if (e.currentTarget.hasPointerCapture(e.pointerId)) pointAt(e); }}
    onKeyDown={e => {
      const offsets: Record<string, Point> = { ArrowLeft: { x: -0.15, y: 0 }, ArrowRight: { x: 0.15, y: 0 }, ArrowUp: { x: 0, y: -0.15 }, ArrowDown: { x: 0, y: 0.15 } };
      const d = offsets[e.key];
      if (d) { e.preventDefault(); move({ x: pos.current.x + d.x, y: pos.current.y + d.y }); }
    }}
    className={`relative mt-4 h-[min(70svh,480px)] min-h-[360px] touch-none select-none overflow-hidden rounded-3xl border border-white/15 outline-none focus-visible:ring-2 focus-visible:ring-brand sm:h-[560px] ${locked ? '' : 'cursor-crosshair'}`}>
    <div className="absolute inset-0 grid grid-cols-2">
      {(['agree', 'disagree'] as const).map(side => <div key={side}
        className={side === 'agree' ? 'bg-emerald-500/15' : 'bg-rose-500/15'}>
        <div className={`pt-4 text-center ${side === 'agree' ? 'text-emerald-300' : 'text-rose-300'}`}>
          <div className="text-sm font-bold">{side === 'agree' ? '찬성' : '반대'}</div>
          <div className="mt-1 text-[10px] font-medium text-white/45">현재 접속 기준</div>
          <div className="text-3xl font-black tabular-nums">{counts[side]}명</div>
        </div>
      </div>)}
    </div>
    <div className="pointer-events-none absolute inset-y-0 left-1/2 border-l border-dashed border-white/35" />
    {(['agree', 'disagree'] as const).map(side => {
      const others = onlineVoters.filter(v => v.choice === side && v.member.id !== me?.id && !v.position);
      const slots = side === 'agree' ? { left: '1%' } : { left: '51%' };
      return <div key={side} className="pointer-events-none absolute top-[20%] grid w-[48%] grid-cols-4 justify-items-center gap-y-2 sm:gap-y-3" style={slots}>
        {others.map(v => <span key={v.member.id}><Token member={v.member} /></span>)}
      </div>;
    })}
    {onlineVoters.filter(v => v.member.id !== me?.id && v.position).map(v =>
      <div key={v.member.id} className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
        style={{ left: v.position!.x * 100 + '%', top: v.position!.y * 100 + '%' }}><Token member={v.member} /></div>)}
    {target && <span className="pointer-events-none absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/70"
      style={{ left: target.x * 100 + '%', top: target.y * 100 + '%' }} />}
    {me && <div className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2" style={{ left: position.x * 100 + '%', top: position.y * 100 + '%' }}>
      <Token member={me} mine />
    </div>}
  </div>;
}
