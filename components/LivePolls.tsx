import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { RealtimeChannel, Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import PollArena from './PollArena';
import DiamondLogo from './DiamondLogo';
import type { LivePoll, PollChoice, PollPageData, PollPosition } from '../lib/polls';

function overlayPending(data: PollPageData, jobs: Map<string, { choice: PollChoice | null; position?: PollPosition }>): PollPageData {
  const me = data.me;
  if (!me || !jobs.size) return data;
  return { ...data, polls: data.polls.map(poll => {
    const job = jobs.get(poll.id);
    if (!job) return poll;
    const votes = poll.votes.filter(vote => vote.member.id !== me.id);
    if (job.choice) votes.push({ member: me, choice: job.choice, position: job.position });
    return { ...poll, votes };
  }) };
}

export default function LivePolls({ session, onBack }: { session: Session; onBack: () => void }) {
  const [data, setData] = useState<PollPageData | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const [title, setTitle] = useState('');
  const [now, setNow] = useState(Date.now);
  const [editingDelegates, setEditingDelegates] = useState(false);
  const [realtimeConnected, setRealtimeConnected] = useState(false);
  const [onlineMemberIds, setOnlineMemberIds] = useState<string[]>([]);
  const [selectedDelegates, setSelectedDelegates] = useState<string[]>([]);
  const voteJobs = useRef(new Map<string, { choice: PollChoice | null; position?: PollPosition; version: number }>());
  const presenceChannel = useRef<RealtimeChannel | null>(null);
  const token = session.access_token;

  const load = useCallback(async () => {
    try {
      const response = await fetch('/api/polls', { headers: { Authorization: 'Bearer ' + token }, cache: 'no-store' });
      if (!response.ok) {
        const detail = await response.json().catch(() => ({}));
        throw new Error(detail.error || '투표를 불러오지 못했습니다.');
      }
      const result: PollPageData = await response.json();
      setData(overlayPending(result, voteJobs.current));
      setError('');
    } catch (reason) { setError(reason instanceof Error ? reason.message : '투표를 불러오지 못했습니다.'); }
  }, [token]);

  useEffect(() => {
    void load();
    const client = supabase;
    let active = true;
    let channel: RealtimeChannel | null = null;
    const connect = () => {
      if (!client || !active || channel) return;
      channel = client.channel('live-polls', { config: { presence: { key: session.user.id } } })
        .on('broadcast', { event: 'changed' }, () => { void load(); })
        .on('presence', { event: 'sync' }, () => {
          if (!channel) return;
          const current = channel.presenceState<{ memberId?: string }>();
          const ids = new Set<string>();
          Object.values(current).flat().forEach(presence => {
            if (presence.memberId) ids.add(presence.memberId);
          });
          setOnlineMemberIds([...ids]);
        })
        .subscribe(status => {
          if (!active) return;
          if (status === 'SUBSCRIBED') presenceChannel.current = channel;
          setRealtimeConnected(status === 'SUBSCRIBED');
          if (status === 'SUBSCRIBED') void load();
          if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
            const failedChannel = channel;
            channel = null;
            presenceChannel.current = null;
            setOnlineMemberIds([]);
            if (failedChannel) void client.removeChannel(failedChannel);
            window.setTimeout(connect, 1000);
          }
        });
    };
    connect();
    const onVisibility = () => {
      if (!active || !client) return;
      if (document.hidden) {
        if (channel) void client.removeChannel(channel);
        channel = null;
        presenceChannel.current = null;
        setOnlineMemberIds([]);
        setRealtimeConnected(false);
        return;
      }
      void load();
      connect();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', onVisibility);
      setRealtimeConnected(false);
      if (client && channel) void client.removeChannel(channel);
      presenceChannel.current = null;
      setOnlineMemberIds([]);
    };
  }, [load, session.user.id]);

  useEffect(() => {
    const channel = presenceChannel.current;
    const memberId = data?.me?.id;
    if (!realtimeConnected || !channel || !memberId || document.hidden) return;
    void channel.track({ memberId, onlineAt: new Date().toISOString() });
  }, [realtimeConnected, data?.me?.id]);

  const closingKey = (data?.polls || []).filter(p => p.status === 'closing')
    .map(p => p.id + ':' + p.closesAt).join('|');
  useEffect(() => {
    if (!closingKey) return;
    const deadlines = (data?.polls || []).filter(p => p.status === 'closing' && p.closesAt)
      .map(p => Date.parse(p.closesAt!));
    const deadline = Math.min(...deadlines);
    const timer = window.setInterval(() => setNow(Date.now()), 100);
    const refresh = window.setTimeout(() => { void load(); }, Math.max(0, deadline - Date.now()) + 250);
    return () => { window.clearInterval(timer); window.clearTimeout(refresh); };
  }, [closingKey, load]);

  const post = async (body: Record<string, unknown>, key: string) => {
    if (busy) return false;
    setBusy(key); setError('');
    try {
      const response = await fetch('/api/polls', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify(body),
      });
      if (!response.ok) {
        const detail = await response.json().catch(() => ({}));
        throw new Error(detail.error || '투표를 저장하지 못했습니다.');
      }
      await load();
      return true;
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '투표를 저장하지 못했습니다.');
      return false;
    } finally { setBusy(''); }
  };

  const vote = (pollId: string, choice: PollChoice | null, position?: PollPosition) => {
    if (!data?.me) return;
    const existing = voteJobs.current.get(pollId);
    if (existing) {
      existing.choice = choice;
      existing.position = position;
      existing.version++;
      setData(prev => prev ? overlayPending(prev, voteJobs.current) : prev);
      return;
    }
    const job = { choice, position, version: 0 };
    voteJobs.current.set(pollId, job);
    setError('');
    setData(prev => prev ? overlayPending(prev, voteJobs.current) : prev);
    void (async () => {
      try {
        while (true) {
          const version = job.version;
          const response = await fetch('/api/polls', {
            method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
            body: JSON.stringify({ action: 'vote', id: pollId, choice: job.choice, position: job.position }),
          });
          if (!response.ok) throw new Error('투표를 저장하지 못했습니다.');
          if (version === job.version) break;
        }
      } catch (reason) {
        setError(reason instanceof Error ? reason.message : '투표를 저장하지 못했습니다.');
      } finally {
        voteJobs.current.delete(pollId);
        void load();
      }
    })();
  };

  const closePoll = async (id: string) => {
    const timestamp = Date.now();
    setNow(timestamp);
    setData(prev => prev && ({ ...prev, polls: prev.polls.map(p =>
      p.id === id ? { ...p, status: 'closing', closesAt: new Date(timestamp + 5000).toISOString() } : p) }));
    if (!await post({ action: 'close', id }, 'close-' + id)) await load();
  };


  const renderPoll = (poll: LivePoll) => {
    const myChoice = poll.votes.find(vote => vote.member.id === data?.me?.id)?.choice || null;
    const remaining = poll.closesAt ? Math.max(0, Math.ceil((Date.parse(poll.closesAt) - now) / 1000)) : 0;
    const locked = poll.status === 'closed' || (poll.status === 'closing' && remaining === 0);
    const agree = poll.result?.agree ?? poll.votes.filter(v => v.choice === 'agree').length;
    const disagree = poll.result?.disagree ?? poll.votes.filter(v => v.choice === 'disagree').length;
    if (poll.status === 'closed') return <div key={poll.id}
      className="flex items-center gap-3 rounded-xl border border-white/10 bg-neutral-900 px-4 py-3">
      <span className="min-w-0 flex-1 truncate font-bold" title={poll.title}>{poll.title}</span>
      <span className="shrink-0 text-sm font-bold text-emerald-300">찬성 {agree}</span>
      <span className="shrink-0 text-sm font-bold text-rose-300">반대 {disagree}</span>
    </div>;
    const author = data?.me?.id === poll.author.id;
    return <article key={poll.id} className="rounded-3xl border border-white/10 bg-neutral-900 p-4 shadow-xl sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${locked ? 'bg-white/10 text-gray-300' : 'bg-emerald-400/15 text-emerald-300'}`}>
            {locked ? '투표 종료' : poll.status === 'closing' ? `종료까지 ${remaining}초` : '투표 진행 중'}
          </span>
          <h2 className="mt-3 break-words text-2xl font-black text-white sm:text-3xl">{poll.title}</h2>
          <p className="mt-1 text-xs text-gray-400">{poll.author.name} · {new Date(poll.createdAt).toLocaleString('ko-KR')}</p>
        </div>
        {author && poll.status === 'open' && <button disabled={!!busy} onClick={() => {
          void closePoll(poll.id);
        }} className="rounded-xl border border-rose-400/40 bg-rose-400/10 px-4 py-2 text-sm font-bold text-rose-300 disabled:opacity-50">투표 종료</button>}
      </div>
      {poll.status === 'closing' && remaining > 0 && <div role="status" aria-live="polite"
        className="mt-4 flex items-center justify-between rounded-2xl border border-amber-300/40 bg-amber-300/10 px-5 py-3 text-amber-200">
        <span className="font-bold">투표 종료까지</span><strong className="text-4xl font-black tabular-nums">{remaining}초</strong>
      </div>}
      <p className="mt-5 text-sm text-gray-300">{locked ? '투표가 종료되어 캐릭터를 이동할 수 없습니다.' : '판을 클릭하거나 터치해 캐릭터를 이동하세요.'}</p>
      <PollArena poll={poll} me={data?.me || null} onlineMemberIds={onlineMemberIds} locked={locked} onChoice={(choice, position) => vote(poll.id, choice, position)} />
      {locked && <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 p-4" aria-live="polite">
        <p className="text-xs font-bold text-gray-400">결과 저장 중</p>
        <p className="mt-2 text-xl font-black"><span className="text-emerald-300">찬성 {agree}명</span> <span className="text-gray-500">·</span> <span className="text-rose-300">반대 {disagree}명</span></p>
      </div>}
      {!locked && myChoice && <button onClick={() => vote(poll.id, null)} className="mt-3 text-xs font-bold text-gray-300 underline">내 선택 취소</button>}
    </article>;
  };

  return <main className="min-h-screen bg-neutral-950 px-3 py-6 text-white sm:px-6 sm:py-10">
    <div className="mx-auto max-w-6xl">
      <button onClick={onBack} className="text-sm font-bold text-gray-400 hover:text-brand">← 허브로 돌아가기</button>
      <header className="mb-8 mt-8 text-center md:mb-12 md:mt-12">
        <DiamondLogo className="mx-auto mb-8 h-12 w-32" />
        <h1 className="text-4xl font-black uppercase italic leading-none tracking-tighter md:text-7xl">실시간 <span className="text-brand">투표</span></h1>
        <p className="mt-4 font-mono text-[10px] font-black uppercase tracking-[0.4em] text-brand">Live Polls</p>
      </header>
      {error && <div role="alert" className="mt-4 text-sm text-red-300">{error} <button onClick={() => void load()} className="ml-2 font-bold underline">다시 불러오기</button></div>}
      <p role="status" className={`mt-4 text-xs ${realtimeConnected ? 'text-emerald-300' : 'text-amber-300'}`}>
        {realtimeConnected ? `실시간 연결됨 · 현재 접속 ${onlineMemberIds.length}명` : '실시간 연결 중'}
      </p>
      {data && !data.canCreate && <p className="mt-4 text-sm text-gray-400">안건 등록은 관리자와 지정된 회원이 할 수 있습니다. 모든 승인 회원은 투표할 수 있습니다.</p>}
      {data?.canCreate && <form className="mt-6 space-y-3 rounded-2xl border border-white/10 p-5" onSubmit={async event => {
        event.preventDefault();
        if (await post({ action: 'create', title }, 'create')) setTitle('');
      }}>
        <h2 className="font-black">새 안건 등록</h2>
        <input required maxLength={120} value={title} onChange={event => setTitle(event.target.value)} placeholder="안건 제목"
          className="w-full rounded-xl bg-white/10 px-4 py-3" />
        <button disabled={!!busy || !title.trim()} className="rounded-xl bg-brand px-5 py-3 font-bold disabled:opacity-50">안건 등록</button>
      </form>}
      {data?.isAdmin && <section className="mt-4 rounded-2xl border border-white/10 p-5">
        <button onClick={() => { setSelectedDelegates(data.delegates); setEditingDelegates(!editingDelegates); }} className="font-bold text-orange-300">안건 등록자 지정 {editingDelegates ? '닫기' : '열기'}</button>
        {editingDelegates && <div className="mt-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {data.members.map(member => <label key={member.id} className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={selectedDelegates.includes(member.id)} onChange={event => setSelectedDelegates(prev => event.target.checked
                ? [...prev, member.id] : prev.filter(id => id !== member.id))} />{member.name}
            </label>)}
          </div>
          <button disabled={!!busy} onClick={async () => {
            if (await post({ action: 'delegates', ids: selectedDelegates }, 'delegates')) setEditingDelegates(false);
          }} className="mt-4 rounded-xl bg-brand px-4 py-2 font-bold">지정 저장</button>
        </div>}
      </section>}
      <div className="mt-8 space-y-6">
        {!data && !error && <p>투표 불러오는 중…</p>}
        {data?.polls.length === 0 && <p className="text-gray-400">등록된 안건이 없습니다.</p>}
        {data?.polls.filter(p => p.status !== 'closed').map(renderPoll)}
        {!!data?.polls.some(p => p.status === 'closed') && <section className="space-y-2">
          <h2 className="mb-3 text-sm font-black text-gray-400">종료된 투표</h2>
          {data.polls.filter(p => p.status === 'closed').map(renderPoll)}
        </section>}
      </div>
    </div>
  </main>;
}
