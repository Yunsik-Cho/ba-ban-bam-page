import React, { useEffect, useState } from 'react';

type Member = { id: string; name: string; upload: number; like: number; comment: number; visit: number };
const labels = { upload: '이미지', like: '좋아요', comment: '댓글', visit: '접속' };
type Kind = keyof typeof labels;

export default function ActivityRankings({ token }: { token: string }) {
  const [members, setMembers] = useState<Member[] | null>(null);
  const [self, setSelf] = useState('');
  const [kind, setKind] = useState<Kind>('upload');
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    setError(false);
    fetch('/api/activity', { headers: { Authorization: 'Bearer ' + token }, cache: 'no-store' })
      .then(async res => { if (!res.ok) throw new Error(); return res.json(); })
      .then(data => { if (active) { setMembers(data.members); setSelf(data.self); } })
      .catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [token, retry]);
  const mine = members?.find(m => m.id === self);
  const ranked = [...(members || [])].filter(m => m[kind] > 0).sort((a, b) => b[kind] - a[kind] || a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
  return <section className="mt-12 border-t border-white/10 pt-8">
    <h2 className="text-2xl font-black">활동 명예의 전당</h2>
    <p className="mt-2 text-sm text-gray-400">내 활동 · {Object.entries(labels).map(([key, label]) => label + ' ' + (mine?.[key as Kind] || 0) + '회').join(' · ')}</p>
    <div className="mt-5 flex flex-wrap gap-2">
      {(Object.keys(labels) as Kind[]).map(key => <button key={key} onClick={() => setKind(key)}
        className={`rounded-xl px-4 py-2 font-bold ${kind === key ? 'bg-brand' : 'bg-white/10'}`}>{labels[key]}</button>)}
    </div>
    {error && <p className="mt-4 text-rose-300">활동 통계를 불러오지 못했습니다. <button className="underline" onClick={() => setRetry(n => n + 1)}>다시 시도</button></p>}
    {!members && !error && <p className="mt-4">불러오는 중…</p>}
    {members && !ranked.length && <p className="mt-4 text-gray-400">아직 기록이 없습니다.</p>}
    <ol className="mt-4 space-y-2">{ranked.slice(0, 16).map((m, i) => <li key={m.id} className="flex gap-4 rounded-xl border border-white/10 bg-neutral-900 px-4 py-3">
      <span className="font-black text-brand">{i + 1}위</span><span className="flex-1 font-bold">{m.name}</span><span className="text-amber-300">{m[kind]}회</span>
    </li>)}</ol>
  </section>;
}
