import React, { useEffect, useState } from 'react';
import { Medal } from 'lucide-react';

type Member = { id: string; name: string; upload: number; like: number; comment: number; visit: number };
const labels = { upload: '이미지', like: '좋아요', comment: '댓글', visit: '접속' };
type Kind = keyof typeof labels;
type RankedMember = Member & { total: number };

export default function ActivityRankings({ token }: { token: string }) {
  const [members, setMembers] = useState<Member[] | null>(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    setError('');
    fetch('/api/activity', { headers: { Authorization: 'Bearer ' + token }, cache: 'no-store' })
      .then(async res => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.error || '활동 통계를 불러오지 못했습니다.');
        if (!Array.isArray(data.members)) throw new Error('활동 통계 응답 형식이 올바르지 않습니다.');
        return data;
      })
      .then(data => { if (active) setMembers(data.members); })
      .catch(reason => { if (active) setError(reason instanceof Error ? reason.message : '활동 통계를 불러오지 못했습니다.'); });
    return () => { active = false; };
  }, [token, retry]);
  const ranked: RankedMember[] = [...(members || [])]
    .map(member => ({ ...member, total: member.upload + member.like + member.comment + member.visit * 0.1 }))
    .sort((a, b) => b.total - a.total || a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
  const columns: Kind[] = ['upload', 'like', 'comment', 'visit'];
  const medals = [
    'border-amber-200 bg-gradient-to-br from-yellow-200 via-amber-400 to-amber-700 text-amber-950 shadow-[0_0_18px_rgba(251,191,36,0.42)]',
    'border-slate-200 bg-gradient-to-br from-white via-slate-300 to-slate-500 text-slate-900 shadow-[0_0_16px_rgba(203,213,225,0.3)]',
    'border-orange-200 bg-gradient-to-br from-orange-200 via-amber-700 to-orange-950 text-orange-50 shadow-[0_0_16px_rgba(194,65,12,0.3)]',
  ];
  return <section className="mt-12 border-t border-white/10 pt-8">
    <h2 className="text-2xl font-black">활동 명예의 전당</h2>
    <p className="mt-2 text-sm text-gray-400">승인된 회원의 활동 수치와 종합 점수입니다. 이미지·좋아요·댓글은 건당 1점, 접속은 건당 0.1점으로 계산합니다.</p>
    {error && <p role="alert" className="mt-4 text-rose-300">{error} <button className="font-bold underline" onClick={() => setRetry(n => n + 1)}>다시 시도</button></p>}
    {!members && !error && <p role="status" className="mt-4">활동 통계를 불러오는 중…</p>}
    {members && !members.length && <p className="mt-4 text-gray-400">표시할 회원이 없습니다.</p>}
    {!!members?.length && <div className="mt-5 hidden overflow-x-auto rounded-2xl border border-white/10 sm:block">
      <table className="w-full min-w-[620px] border-collapse text-left text-sm">
        <thead className="bg-white/5 text-gray-300">
          <tr>
            <th scope="col" className="px-4 py-3">순위</th>
            <th scope="col" className="px-4 py-3">회원</th>
            <th scope="col" className="px-4 py-3">종합 점수</th>
            {columns.map(column => <th key={column} scope="col" className="px-4 py-3 whitespace-nowrap">{labels[column]}</th>)}
          </tr>
        </thead>
        <tbody>{ranked.map((member, index) => <tr key={member.id} className={`border-t border-white/10 ${index < 3 ? 'bg-white/[0.035]' : ''}`}>
          <td className="px-4 py-3">
            {index < 3
              ? <span aria-label={`${index + 1}위`} className={`inline-flex h-9 w-9 items-center justify-center rounded-full border ${medals[index]}`}><Medal size={18} strokeWidth={2.5} /></span>
              : <span className="pl-2 font-bold tabular-nums text-gray-400">{index + 1}</span>}
          </td>
          <th scope="row" className="px-4 py-3 font-bold text-white">{member.name}</th>
          <td className="px-4 py-3 font-black tabular-nums text-brand">{member.total.toFixed(1)}점</td>
          {columns.map(column => <td key={column} className="px-4 py-3 tabular-nums text-gray-300">{member[column]}회</td>)}
        </tr>)}</tbody>
      </table>
    </div>}
    {!!members?.length && <ol className="mt-5 space-y-2 sm:hidden">{ranked.map((member, index) => <li key={member.id} className="rounded-2xl border border-white/10 bg-neutral-900 p-3"><div className="flex items-center gap-3">{index < 3 ? <span aria-label={`${index + 1}위`} className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${medals[index]}`}><Medal size={16} strokeWidth={2.5} /></span> : <span className="w-8 shrink-0 text-center font-mono text-sm font-black text-gray-400">{index + 1}</span>}<strong className="min-w-0 flex-1 break-keep">{member.name}</strong><span className="shrink-0 font-mono text-sm font-black text-brand">{member.total.toFixed(1)}점</span></div><div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 pl-11 text-[11px] text-gray-400"><span>이미지 {member.upload}회</span><span>좋아요 {member.like}회</span><span>댓글 {member.comment}회</span><span>접속 {member.visit}회</span></div></li>)}</ol>}
  </section>;
}
