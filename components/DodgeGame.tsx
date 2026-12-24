import React, { useCallback, useEffect, useRef, useState } from 'react';
import { WIDTH, HEIGHT, MAX_MS, STEP_MS, buildHazardPattern, hazardsAt, replayPosition } from '../lib/dodge';
import type { DodgeRecord, Keyframe, HazardPattern, Hazard } from '../lib/dodge';
import DiamondLogo from './DiamondLogo';

type Point = { x: number; y: number };
type Run = { seed: number; rulesVersion: number; tick: number; player: Point; keys: Keyframe[]; active: boolean; sweepFrom: Point | null; pattern: HazardPattern; hazards: Hazard[] };
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const format = (ms: number) => (ms / 1000).toFixed(2) + '초';
function randomSeed() { return crypto.getRandomValues(new Uint32Array(1))[0]; }
function frameAt(ms: number, p: Point): Keyframe {
  return [Math.round(ms), Math.round(p.x / WIDTH * 1000), Math.round(p.y / HEIGHT * 1000)];
}

function hitsPath(h: Hazard, from: Point, to: Point) {
  const dx = to.x - from.x, dy = to.y - from.y;
  const t = dx || dy ? clamp(((h.x - from.x) * dx + (h.y - from.y) * dy) / (dx * dx + dy * dy), 0, 1) : 0;
  return Math.hypot(h.x - (from.x + t * dx), h.y - (from.y + t * dy)) < h.radius + 8;
}

export default function DodgeGame({ token, onBack }: {
  token: string; onBack: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const timerText = useRef<HTMLElement>(null);
  const run = useRef<Run>({ seed: 0, rulesVersion: 2, tick: 0, player: { x: WIDTH / 2, y: HEIGHT * 0.8 }, keys: [], active: false, sweepFrom: null, pattern: [], hazards: [] });
  const pressed = useRef(new Set<string>());
  const [records, setRecords] = useState<DodgeRecord[]>([]);
  const [phase, setPhase] = useState<'ready' | 'playing' | 'finished'>('ready');
  const [elapsed, setElapsed] = useState(0);
  const [challenge, setChallenge] = useState<DodgeRecord | null>(null);
  const [error, setError] = useState('');
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle');
  const pending = useRef<{ survivalMs: number; seed: number; keyframes: Keyframe[]; rulesVersion: number } | null>(null);
  const challengeRef = useRef<DodgeRecord | null>(null);
  challengeRef.current = challenge;

  const load = useCallback(async () => {
    try {
      const response = await fetch('/api/dodge', { headers: { Authorization: 'Bearer ' + token }, cache: 'no-store' });
      if (!response.ok) throw new Error();
      const data = await response.json() as { records: DodgeRecord[] };
      setRecords(data.records); setError('');
    } catch { setError('순위표를 불러오지 못했습니다.'); }
  }, [token]);
  useEffect(() => {
    void load();
    const timer = window.setInterval(() => { if (!document.hidden) void load(); }, 15000);
    return () => window.clearInterval(timer);
  }, [load]);

  const save = useCallback(async () => {
    if (!pending.current) return;
    setSaveState('saving');
    try {
      const response = await fetch('/api/dodge', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify(pending.current) });
      if (!response.ok) throw new Error();
      pending.current = null; setSaveState('saved'); await load();
    } catch { setSaveState('failed'); }
  }, [token, load]);

  const finish = useCallback(() => {
    const r = run.current;
    if (!r.active) return;
    r.active = false;
    const ms = Math.min(MAX_MS, Math.round(r.tick * STEP_MS));
    const final = frameAt(ms, r.player);
    if (r.keys.at(-1)?.[0] === ms) r.keys[r.keys.length - 1] = final; else r.keys.push(final);
    pending.current = { survivalMs: ms, seed: r.seed, keyframes: r.keys, rulesVersion: r.rulesVersion };
    setElapsed(ms); setPhase('finished'); void save();
  }, [save]);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (!run.current.active || !['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd'].includes(e.key)) return;
      e.preventDefault(); pressed.current.add(e.key);
    };
    const up = (e: KeyboardEvent) => { pressed.current.delete(e.key); };
    const blur = () => pressed.current.clear();
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', blur);
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', blur); };
  }, []);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const ctx = el.getContext('2d');
    if (!ctx) return;
    const scale = Math.min(2, window.devicePixelRatio || 1);
    el.width = WIDTH * scale; el.height = HEIGHT * scale;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    let frame = 0, previous = 0, accumulator = 0;
    const loop = (stamp: number) => {
      const r = run.current;
      const delta = previous ? Math.min(100, stamp - previous) : 0;
      previous = stamp;
      if (r.active && !document.hidden) {
        accumulator += delta;
        while (accumulator >= STEP_MS && r.active) {
          accumulator -= STEP_MS;
          const k = pressed.current;
          let dx = Number(k.has('ArrowRight') || k.has('d')) - Number(k.has('ArrowLeft') || k.has('a'));
          let dy = Number(k.has('ArrowDown') || k.has('s')) - Number(k.has('ArrowUp') || k.has('w'));
          const distance = Math.hypot(dx, dy);
          if (distance) {
            const travel = 260 / 60;
            r.player.x = clamp(r.player.x + dx / distance * travel, 10, WIDTH - 10);
            r.player.y = clamp(r.player.y + dy / distance * travel, 10, HEIGHT - 10);
          }
          r.tick++;
          const ms = Math.min(MAX_MS, Math.round(r.tick * STEP_MS));
          if (r.tick % 6 === 0) r.keys.push(frameAt(ms, r.player));
          if (r.tick % 6 === 0 && timerText.current) timerText.current.textContent = format(ms);
          r.hazards = hazardsAt(r.pattern, ms);
          const hit = r.hazards.some(h => hitsPath(h, r.sweepFrom || r.player, r.player));
          r.sweepFrom = null;
          if (hit || ms >= MAX_MS) finish();
        }
      } else accumulator = 0;
      const ms = Math.min(MAX_MS, Math.round(r.tick * STEP_MS));
      ctx.fillStyle = '#101522'; ctx.fillRect(0, 0, WIDTH, HEIGHT);
      ctx.strokeStyle = '#ffffff0c'; ctx.lineWidth = 1;
      for (let x = 0; x < WIDTH; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, HEIGHT); ctx.stroke(); }
      for (let y = 0; y < HEIGHT; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(WIDTH, y); ctx.stroke(); }
      const circle = (x: number, y: number, radius: number, color: string) => {
        ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fill();
      };
      if (r.tick) for (const h of r.hazards) circle(h.x, h.y, h.radius, '#fb7185');
      const ghosts = challengeRef.current && ms <= challengeRef.current.survivalMs ? [challengeRef.current] : [];
      if (r.tick) for (const ghost of ghosts) {
        const p = replayPosition(ghost.keyframes, ms);
        circle(p.x, p.y, 10, '#60a5fa88');
      }
      circle(r.player.x, r.player.y, 10, '#fbbf24'); circle(r.player.x, r.player.y, 4, '#fff7ed');
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [finish]);

  const start = () => {
    if (saveState === 'saving' || saveState === 'failed') return;
    const seed = challengeRef.current?.seed ?? randomSeed();
    const rulesVersion = 2;
    const player = { x: WIDTH / 2, y: HEIGHT * 0.8 };
    run.current = { seed, rulesVersion, tick: 0, player, keys: [frameAt(0, player)], active: true, sweepFrom: null, pattern: buildHazardPattern(seed), hazards: [] };
    pressed.current.clear(); setElapsed(0); setError(''); setSaveState('idle'); setPhase('playing');
  };
  const aim = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!run.current.active) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const r = run.current;
    if (!r.sweepFrom) r.sweepFrom = { ...r.player };
    r.player = { x: clamp((e.clientX - rect.left) / rect.width * WIDTH, 10, WIDTH - 10),
      y: clamp((e.clientY - rect.top) / rect.height * HEIGHT, 10, HEIGHT - 10) };
  };
  return <main className="min-h-screen bg-neutral-950 px-4 py-6 text-white sm:px-8">
    <div className="mx-auto max-w-5xl">
      <button onClick={onBack} className="text-sm font-bold text-gray-400">← 젊음 측정기로 돌아가기</button>
      <header className="mb-8 mt-8 text-center md:mb-12 md:mt-12">
        <DiamondLogo className="mx-auto mb-8 h-12 w-32" />
        <h1 className="text-4xl font-black uppercase italic leading-none tracking-tighter md:text-7xl">탄막 <span className="text-brand">피하기</span></h1>
        <p className="mt-4 font-mono text-[10px] font-black uppercase tracking-[0.4em] text-brand">Dodge Game</p>
      </header>
      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <section className="rounded-3xl border border-white/10 bg-neutral-900 p-3 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <span className="text-sm text-gray-400">생존 시간</span>
            <strong ref={timerText} className="text-2xl tabular-nums text-amber-300">{format(elapsed)}</strong>
            {phase !== 'playing' && <button onClick={start} disabled={saveState === 'saving' || saveState === 'failed'}
              className="rounded-xl bg-brand px-4 py-2 font-black disabled:opacity-50">{phase === 'ready' ? '게임 시작' : '다시 시작'}</button>}
          </div>
          <canvas ref={canvas} className="mx-auto block w-full max-w-[480px] touch-none rounded-2xl border border-white/10"
            style={{ aspectRatio: WIDTH + '/' + HEIGHT }} aria-label="탄막 피하기 게임 화면"
            onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); aim(e); }}
            onPointerMove={e => { if (e.pointerType === 'mouse' || e.currentTarget.hasPointerCapture(e.pointerId)) aim(e); }}
            />
          <div className="mt-4 text-center">
            {phase === 'playing' && <button onClick={finish} className="rounded-xl bg-white/10 px-5 py-2 text-sm font-bold">플레이 종료</button>}
            {challenge && <p className="mt-2 text-sm text-blue-300">{challenge.name} 잔상에 도전 중</p>}
            {saveState === 'saving' && <p className="mt-2 text-sm">기록 저장 중…</p>}
            {saveState === 'saved' && <p className="mt-2 text-sm text-emerald-300">기록 저장 완료</p>}
            {saveState === 'failed' && <button onClick={() => void save()} className="mt-2 text-sm text-rose-300 underline">저장 실패 · 다시 시도</button>}
          </div>
        </section>
        <aside className="rounded-3xl border border-white/10 bg-neutral-900 p-5">
          <h2 className="text-xl font-black">16명 순위표</h2>
          <p className="mt-1 text-xs text-gray-400">일반 게임은 새 탄막을 생성하고, 잔상 도전은 해당 기록의 탄막을 재현합니다.</p>
          {error && <p className="mt-3 text-sm text-rose-300">{error}</p>}
          <ol className="mt-4 space-y-2">
            {records.map((record, index) => <li key={record.userId} className="rounded-xl bg-white/5 p-3">
              <div className="flex justify-between gap-2 text-sm"><span className="font-bold">{index + 1}. {record.name}</span><span className="tabular-nums text-amber-300">{format(record.survivalMs)}</span></div>
              <button disabled={phase === 'playing'} onClick={() => { setChallenge(record); setPhase('ready'); setElapsed(0); }}
                className="mt-2 text-xs font-bold text-blue-300 underline disabled:opacity-40">이 잔상에 도전</button>
            </li>)}
          </ol>
          {!records.length && <p className="mt-4 text-sm text-gray-400">아직 기록이 없습니다.</p>}
          {challenge && phase !== 'playing' && <button onClick={() => setChallenge(null)} className="mt-4 text-xs text-gray-300 underline">잔상 도전 해제</button>}
        </aside>
      </div>
    </div>
  </main>;
}
