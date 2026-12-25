import { randomUUID } from 'node:crypto';
import { createSupabaseContext } from '@supabase/server';
import { requireUser } from './_auth.js';
import { galleryClient } from './_galleryStorage.js';
import { broadcastGalleryEvent } from './_galleryRealtime.js';
import type { LivePoll, PollChoice, PollMember, PollPageData, PollPosition } from '../lib/polls.js';

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const bucket = () => galleryClient().storage.from('gallery-data');

async function readJson(path: string, fallback?: unknown) {
  const { data, error } = await bucket().download(path);
  if (error) {
    if (fallback !== undefined && /not found/i.test(error.message)) return fallback;
    throw error;
  }
  return JSON.parse(await data.text());
}

async function writeJson(path: string, value: unknown) {
  const { error } = await bucket().upload(path, JSON.stringify(value), { contentType: 'application/json', upsert: true });
  if (error) throw error;
}

type StoredPoll = {
  id: string; title: string; author: PollMember; created_at: string;
  status: 'open' | 'closing' | 'closed'; closes_at: string | null;
  votes: Record<string, { member: PollMember; choice: PollChoice; position?: PollPosition }>;
  result: { agree: number; disagree: number } | null;
};

async function applyPoll(action: string, id: string, actor: PollMember | null, payload: unknown = {}) {
  const { data, error } = await galleryClient().rpc('apply_live_poll', {
    p_action: action, p_id: id, p_actor: actor, p_payload: payload,
  });
  if (error) throw error;
  return data as StoredPoll;
}

function present(p: StoredPoll): LivePoll {
  return { id: p.id, title: p.title, author: p.author, createdAt: p.created_at,
    status: p.status, closesAt: p.closes_at, result: p.result,
    votes: Object.values(p.votes).filter(v => v.choice === 'agree' || v.choice === 'disagree') };
}

// 이전 저장소의 안건과 투표는 DB에 없는 경우에만 가져옵니다.
async function importLegacy(existing: Set<string>) {
  const folders = (await files('polls')).filter(item => !item.id && uuid.test(item.name) && !existing.has(item.name));
  for (const folder of folders) {
    const base = 'polls/' + folder.name;
    const proposal = await readJson(base + '/proposal.json');
    const entries = await files(base + '/votes');
    const votes: StoredPoll['votes'] = {};
    for (const entry of entries.filter(file => file.id)) {
      const vote = await readJson(base + '/votes/' + entry.name);
      if (vote.member && (vote.choice === 'agree' || vote.choice === 'disagree')) {
        votes[vote.userId] = { member: vote.member, choice: vote.choice };
      }
    }
    await applyPoll('seed', folder.name, proposal.author, {
      title: proposal.title, createdAt: proposal.createdAt, votes,
    });
  }
}

async function files(folder: string) {
  const result: Array<{ name: string; id: string | null }> = [];
  for (let offset = 0; ; offset += 100) {
    const { data, error } = await bucket().list(folder, { limit: 100, offset });
    if (error) throw error;
    result.push(...(data || []));
    if (!data || data.length < 100) return result;
  }
}

async function context(request: Request, userId: string) {
  const { data: session, error: sessionError } = await createSupabaseContext(request, { auth: 'user' });
  if (sessionError || !session) throw sessionError || new Error('회원 정보를 불러오지 못했습니다.');
  // 일반 회원의 RLS 정책은 본인 프로필만 읽을 수 있으므로 전체 투표 참가자
  // 목록은 서버 전용 service role로 가져옵니다.
  const db = galleryClient();
  const { data: current, error } = await db.from('profiles')
    .select('id, display_name, avatar_url, role').eq('id', userId).maybeSingle();
  if (error || !current) throw error || new Error('회원 정보가 없습니다.');
  const result = await db.from('profiles')
    .select('id, display_name, avatar_url, role').eq('status', 'approved');
  if (result.error) throw result.error;
  const rows = result.data || [];
  const members = rows.map(row => ({ id: row.id, name: row.display_name, avatar: row.avatar_url }));
  const delegates: string[] = await readJson('poll-delegates.json', []);
  const isAdmin = current?.role === 'admin';
  return { members, delegates, isAdmin, canCreate: isAdmin || delegates.includes(userId), current };
}

export async function GET(request: Request) {
  const auth = await requireUser(request);
  if (auth.response) return auth.response;
  try {
    const ctx = await context(request, auth.userId!);
    const db = galleryClient();
    const existing = await db.from('live_polls').select('*').order('created_at', { ascending: false });
    if (existing.error) throw existing.error;
    await importLegacy(new Set((existing.data || []).map(row => row.id)));
    const rows = await db.from('live_polls').select('*').order('created_at', { ascending: false });
    if (rows.error) throw rows.error;
    const polls = await Promise.all((rows.data as StoredPoll[]).map(async row =>
      present(row.status === 'closing' && row.closes_at && Date.parse(row.closes_at) <= Date.now()
        ? await applyPoll('refresh', row.id, null) : row)));
    const result: PollPageData = {
      polls, canCreate: ctx.canCreate, isAdmin: ctx.isAdmin,
      delegates: ctx.isAdmin ? ctx.delegates : [],
      members: ctx.members,
      me: ctx.current ? { id: ctx.current.id, name: ctx.current.display_name, avatar: ctx.current.avatar_url } : null,
    };
    return Response.json(result, { headers: { 'Cache-Control': 'no-store' } });
  } catch (reason) {
    console.error('[polls GET]', reason instanceof Error ? reason.message : (reason as { message?: string })?.message);
    return Response.json({ error: '투표 목록을 불러오지 못했습니다.' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const auth = await requireUser(request);
  if (auth.response) return auth.response;
  try {
    const body = await request.json();
    const ctx = await context(request, auth.userId!);
    if (body.action === 'delegates') {
      if (!ctx.isAdmin) return Response.json({ error: '관리자만 지정할 수 있습니다.' }, { status: 403 });
      if (!Array.isArray(body.ids) || body.ids.some((id: unknown) => typeof id !== 'string' || !ctx.members.some(m => m.id === id))) {
        return Response.json({ error: '회원을 확인해 주세요.' }, { status: 400 });
      }
      await writeJson('poll-delegates.json', [...new Set(body.ids)]);
    } else if (body.action === 'create') {
      if (!ctx.canCreate) return Response.json({ error: '안건 등록 권한이 없습니다.' }, { status: 403 });
      const title = typeof body.title === 'string' ? body.title.trim() : '';
      if (!title || title.length > 120 || !ctx.current) {
        return Response.json({ error: '안건 제목을 확인해 주세요.' }, { status: 400 });
      }
      const id = randomUUID();
      const author: PollMember = { id: ctx.current.id, name: ctx.current.display_name, avatar: ctx.current.avatar_url };
      await applyPoll('create', id, author, { title });
    } else if (body.action === 'vote') {
      const choice: PollChoice | null = body.choice;
      if (typeof body.id !== 'string' || !uuid.test(body.id) || !['agree', 'disagree', null].includes(choice)) {
        return Response.json({ error: '투표 선택을 확인해 주세요.' }, { status: 400 });
      }
      const member = ctx.current && { id: ctx.current.id, name: ctx.current.display_name, avatar: ctx.current.avatar_url };
      const position = body.position;
      if (position != null && (typeof position.x !== 'number' || typeof position.y !== 'number' ||
        !Number.isFinite(position.x) || !Number.isFinite(position.y) ||
        position.x < 0 || position.x > 1 || position.y < 0 || position.y > 1 ||
        (choice === 'agree' && position.x >= 0.5) || (choice === 'disagree' && position.x < 0.5))) {
        return Response.json({ error: '캐릭터 위치를 확인해 주세요.' }, { status: 400 });
      }
      await applyPoll('vote', body.id, member, { choice, position: position ?? null });
    } else if (body.action === 'close') {
      if (typeof body.id !== 'string' || !uuid.test(body.id)) {
        return Response.json({ error: '안건을 확인해 주세요.' }, { status: 400 });
      }
      const member = { id: ctx.current.id, name: ctx.current.display_name, avatar: ctx.current.avatar_url };
      const poll = await applyPoll('close', body.id, member);
      await broadcastGalleryEvent('live-polls', 'changed', {});
      return Response.json({ ok: true, poll: present(poll) });
    } else {
      return Response.json({ error: '요청을 확인해 주세요.' }, { status: 400 });
    }
    await broadcastGalleryEvent('live-polls', 'changed', {});
    return Response.json({ ok: true });
  } catch (reason) {
    if (reason && typeof reason === 'object' && 'message' in reason) {
      if (reason.message === 'not_author') return Response.json({ error: '안건 작성자만 종료할 수 있습니다.' }, { status: 403 });
      if (reason.message === 'poll_closed') return Response.json({ error: '종료된 투표입니다.' }, { status: 409 });
      if (reason.message === 'poll_missing') return Response.json({ error: '안건이 없습니다.' }, { status: 404 });
    }
    return Response.json({ error: '투표 정보를 저장하지 못했습니다.' }, { status: 500 });
  }
}
