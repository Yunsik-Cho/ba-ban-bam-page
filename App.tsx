import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import DiamondLogo from './components/DiamondLogo';
import type { Session, RealtimeChannel } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from './lib/supabase.ts';
import { preparePhoto, encodePhotoName, decodePhotoName } from './lib/photos.ts';
const LivePolls = React.lazy(() => import('./components/LivePolls'));
const DodgeGame = React.lazy(() => import('./components/DodgeGame'));
const ReactionGame = React.lazy(() => import('./components/ReactionGame'));
const YouthHub = React.lazy(() => import('./components/ArcadePages').then(m => ({ default: m.YouthHub })));
const HallOfFame = React.lazy(() => import('./components/ArcadePages').then(m => ({ default: m.HallOfFame })));
const YearArchive = React.lazy(() => import('./components/YearArchive'));
const LifeScenario = React.lazy(() => import('./components/LifeScenario'));
import { CHARACTERS, SAMPLE_IMAGE, EXTENSIONS } from './constants.ts';
import { PulitzerSubmission } from './types.ts';
import { 
  ChevronLeft, ChevronRight, RefreshCw,
  ShieldCheck, PieChart, Briefcase, Heart, Rocket, Building2,
  Users, LayoutDashboard, Camera, ArrowRight, Home, Info, X,
  Heart as HeartIcon, Plus, Maximize2, CheckCircle2, Upload, Trophy, Medal,
  Gift, Scissors, Shirt, AlertTriangle, MessageSquare, MapPin, Calendar, Clock,
  Zap, CalendarDays
} from 'lucide-react';

type ViewState = 'landing' | 'portal' | 'showcase' | 'org_chart' | 'pulitzer' | 'intro' | 'members_admin' | 'my_profile' | 'live_polls' | 'dodge_game' | 'youth_hub' | 'reaction_game' | 'hall_fame' | 'year_archive' | 'life_scenario';

const NAME_MAPPING: Record<string, number> = {
  '안치훈': 1, '김성민': 2, '김성휘': 3, '김태호': 4, '김태훈': 5,
  '박영민': 6, '박준형': 7, '변정욱': 8, '송현섭': 9, '신준휘': 10,
  '이민재': 11, '전시완': 12, '조윤식': 13, '김상우': 14
};

const ID_TO_NAME: Record<number, string> = Object.entries(NAME_MAPPING).reduce((acc, [name, id]) => {
  acc[id] = name;
  return acc;
}, {} as Record<number, string>);

const SORTED_NAMES = Object.keys(NAME_MAPPING).sort((a, b) => a.localeCompare(b, 'ko'));
const INITIAL_SUBMISSIONS: PulitzerSubmission[] = [];

// 지수 백오프를 이용한 fetch 래퍼 함수
async function fetchWithRetry(url: string, options: RequestInit = {}, maxRetries = 3): Promise<Response> {
  const defaultOptions: RequestInit = {
    cache: 'no-store',
    headers: {
      'Pragma': 'no-cache',
      'Cache-Control': 'no-cache, no-store, must-revalidate',
    },
    ...options
  };

  let lastError: any;
  for (let i = 0; i < maxRetries; i++) {
    try {
      const response = await fetch(url, defaultOptions);
      if (response.status === 429) {
        const delay = Math.pow(2, i) * 1000;
        console.warn(`429 Error detected for ${url}. Retrying in ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }
      // 500번대 에러도 재시도 대상에 포함 (일시적 서버 오류)
      if (response.status >= 500) {
        throw new Error(`Server error ${response.status}`);
      }
      return response;
    } catch (error) {
      lastError = error;
      const delay = Math.pow(2, i) * 1000;
      console.error(`Fetch error for ${url}, retrying in ${delay}ms:`, error);
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  throw lastError || new Error(`Failed to fetch ${url} after ${maxRetries} retries`);
}


const AuthModal: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [isSignUp, setIsSignUp] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!supabase) {
      setMessage('로컬 Supabase 설정이 없습니다. .env.local에 VITE_SUPABASE_URL과 VITE_SUPABASE_PUBLISHABLE_KEY를 입력한 뒤 개발 서버를 다시 시작해 주세요.');
      return;
    }
    setBusy(true);
    setMessage('');
    const result = isSignUp
      ? await supabase.auth.signUp({ email, password, options: { data: { display_name: displayName.trim() || email.split('@')[0] } } })
      : await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (result.error) setMessage(isSignUp && /database error saving new user|duplicate|unique/i.test(result.error.message)
      ? '이미 사용 중인 이름인지 확인해 주세요. 다른 이름으로 다시 시도할 수 있습니다.'
      : result.error.message);
    else if (isSignUp && !result.data.session) setMessage('인증 이메일의 링크를 눌러 주세요. 이메일 인증 후 별도 승인 없이 바로 이용할 수 있습니다.');
    else onClose();
  };

  return (
    <div className="fixed inset-0 z-[5000] flex items-center justify-center overflow-y-auto bg-black/90 p-4 backdrop-blur-2xl sm:p-6">
      <div className="relative my-auto max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-3xl border border-white/10 bg-neutral-900 p-6 shadow-2xl sm:rounded-[2rem] sm:p-8">
        <button onClick={onClose} aria-label="닫기" className="absolute right-3 top-3 rounded-full p-2 text-gray-400 hover:text-white sm:right-5 sm:top-5"><X size={22} /></button>
        <h2 className="text-3xl font-black text-white mb-2">{isSignUp ? '회원가입' : '로그인'}</h2>
        <p className="text-gray-400 text-sm mb-7">{isSignUp ? '이메일 인증을 완료하면 별도 승인 없이 바로 이용할 수 있습니다.' : '이메일 계정으로 회원 기능을 이용하세요.'}</p>
        <form onSubmit={submit} className="space-y-4">
          <input type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="이메일" className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-white outline-none focus:border-brand" />
          {isSignUp && <input type="text" required maxLength={40} value={displayName} onChange={e => setDisplayName(e.target.value)} placeholder="표시 이름" className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-white outline-none focus:border-brand" />}
          <input type="password" required minLength={isSignUp ? 8 : undefined} autoComplete={isSignUp ? 'new-password' : 'current-password'} value={password} onChange={e => setPassword(e.target.value)} placeholder={isSignUp ? '비밀번호 (8자 이상)' : '비밀번호'} className="w-full rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-white outline-none focus:border-brand" />
          <button disabled={busy} className="w-full rounded-xl bg-brand py-3 font-bold text-white disabled:opacity-50">{busy ? '처리 중…' : isSignUp ? '가입하기' : '로그인'}</button>
        </form>
        {message && <p role="status" className="mt-4 text-sm text-orange-300">{message}</p>}
        <button onClick={() => { setIsSignUp(v => !v); setMessage(''); }} className="mt-5 text-sm text-gray-300 underline underline-offset-4">{isSignUp ? '이미 계정이 있나요? 로그인' : '처음 오셨나요? 회원가입'}</button>
      </div>
    </div>
  );
};

type MemberProfile = { id: string; email: string; display_name: string; role: 'member' | 'admin'; status: 'pending' | 'approved' | 'suspended'; created_at: string };

const MyProfilePage: React.FC<{ session: Session; fallbackName?: string; onBack: () => void; onAdmin?: () => void }> = ({ session, fallbackName, onBack, onAdmin }) => {
  const [name, setName] = useState(session.user.user_metadata?.display_name || fallbackName || '');
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [processing, setProcessing] = useState(false);

  const selectPhoto = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0];
    event.target.value = '';
    if (!selected) return;
    setProcessing(true);
    setMessage('');
    try { setFile(await preparePhoto(selected)); }
    catch (error) { setMessage(error instanceof Error ? error.message : '사진을 처리하지 못했습니다.'); }
    finally { setProcessing(false); }
  };

  useEffect(() => {
    if (!file) { setPreview(''); return; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!supabase || !name.trim()) return;
    setSaving(true);
    setMessage('');
    try {
      let avatarUrl = session.user.user_metadata?.avatar_url || '';
      const originalName = session.user.user_metadata?.display_name || fallbackName || '';
      const { error: profileError } = await supabase.auth.updateUser({ data: { display_name: name.trim() } });
      if (profileError) {
        if (/duplicate|unique|database error updating user/i.test(profileError.message)) throw new Error('이미 사용 중인 이름인지 확인해 주세요.');
        throw profileError;
      }
      if (file || (avatarUrl && originalName !== name.trim())) {
        const form = new FormData();
        form.set('name', name.trim());
        if (file) form.set('file', file);
        else form.set('previousUrl', avatarUrl);
        const response = await fetch('/api/avatars', { method: 'POST', headers: { Authorization: `Bearer ${session.access_token}` }, body: form });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || '사진을 저장하지 못했습니다.');
        avatarUrl = result.url;
        const { error: avatarError } = await supabase.auth.updateUser({ data: { avatar_url: avatarUrl } });
        if (avatarError) throw avatarError;
      }
      setFile(null);
      setMessage('프로필을 저장했습니다.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : '프로필을 저장하지 못했습니다.');
    } finally {
      setSaving(false);
    }
  };

  return <main className="min-h-screen bg-neutral-950 px-6 py-10 text-white md:py-20">
    <div className="mx-auto w-full max-w-xl">
      <button onClick={onBack} className="mb-8 flex items-center gap-2 text-sm text-gray-400 hover:text-white"><ChevronLeft size={18} /> 허브로 돌아가기</button>
      <h1 className="mb-2 text-4xl font-black">내 정보</h1>
      <p className="mb-6 text-sm text-gray-400">프로필에 표시할 정보를 설정하세요.</p>
      <form onSubmit={save} className="space-y-4">
        <label className="block text-sm text-gray-300">프로필 사진
          {(preview || session.user.user_metadata?.avatar_url) && <img src={preview || session.user.user_metadata.avatar_url} alt="프로필 사진 미리보기" className="my-3 h-32 w-32 rounded-2xl object-cover" />}
          <input type="file" accept="image/*" onChange={selectPhoto} className="mt-2 block w-full rounded-xl border border-white/10 bg-white/5 p-3" />
        </label>
        <label className="inline-block cursor-pointer rounded-xl border border-white/15 px-4 py-3 text-sm">카메라로 촬영<input type="file" accept="image/*" capture="user" onChange={selectPhoto} className="sr-only" /></label>
        {processing && <p role="status" className="text-sm text-orange-300">사진을 준비하고 있습니다…</p>}
        <label className="block text-sm text-gray-300">표시 이름<input required maxLength={40} value={name} onChange={e => setName(e.target.value)} className="mt-2 w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-white outline-none focus:border-brand" /></label>
        <button disabled={saving || processing || !name.trim()} className="w-full rounded-xl bg-brand py-3 font-bold disabled:opacity-50">{saving ? '저장 중…' : '프로필 저장'}</button>
      </form>
      {message && <p role="status" className="mt-4 text-sm text-orange-300">{message}</p>}
      {onAdmin && <button onClick={onAdmin} className="mt-5 block text-sm text-orange-300 underline">회원 관리</button>}
      <button onClick={() => void supabase?.auth.signOut().then(() => onBack())} className="mt-5 text-sm text-gray-400 underline">로그아웃</button>
    </div>
  </main>;
};

const MemberAdminPage: React.FC<{ onBack: () => void; session: Session }> = ({ onBack, session }) => {
  const [members, setMembers] = useState<MemberProfile[]>([]);
  const [error, setError] = useState('');
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [creating, setCreating] = useState(false);
  const [notice, setNotice] = useState('');
  const [editingId, setEditingId] = useState('');
  const [editingName, setEditingName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [deletingId, setDeletingId] = useState('');

  const loadMembers = useCallback(async () => {
    if (!supabase) return;
    const { data, error: queryError } = await supabase.from('profiles').select('*').order('created_at', { ascending: false });
    if (queryError) setError(queryError.message);
    else setMembers((data || []) as MemberProfile[]);
  }, []);

  useEffect(() => { void loadMembers(); }, [loadMembers]);

  const updateMember = async (id: string, values: Partial<Pick<MemberProfile, 'role' | 'status'>>) => {
    if (!supabase) return;
    const { error: updateError } = await supabase.from('profiles').update(values).eq('id', id);
    if (updateError) setError(updateError.message);
    else { setError(''); await loadMembers(); }
  };

  const createMember = async (event: React.FormEvent) => {
    event.preventDefault();
    setCreating(true);
    setError('');
    setNotice('');
    try {
      const response = await fetch('/api/members', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ email, displayName, password }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || '계정을 만들지 못했습니다.');
      setEmail(''); setDisplayName(''); setPassword('');
      setNotice('계정을 만들었습니다. 입력한 이메일과 비밀번호로 바로 로그인할 수 있습니다.');
      await loadMembers();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '계정을 만들지 못했습니다.');
    } finally { setCreating(false); }
  };

  const saveMember = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editingId) return;
    setSavingEdit(true); setError(''); setNotice('');
    try {
      const response = await fetch('/api/members', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ action: 'update', id: editingId, displayName: editingName, password: newPassword }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || '회원 정보를 변경하지 못했습니다.');
      setNotice(result.passwordChanged ? '이름과 비밀번호를 변경했습니다. 새 비밀번호를 회원에게 안전하게 전달해 주세요.' : '표시 이름을 변경했습니다.');
      setEditingId(''); setNewPassword('');
      await loadMembers();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '회원 정보를 변경하지 못했습니다.');
    } finally { setSavingEdit(false); }
  };

  const deleteMember = async (member: MemberProfile) => {
    if (!window.confirm(`${member.display_name} (${member.email}) 계정을 삭제할까요?\n프로필과 활동 기록도 함께 삭제됩니다. 업로드한 사진 파일은 갤러리에 남습니다.`)) return;
    setDeletingId(member.id); setError(''); setNotice('');
    try {
      const response = await fetch('/api/members', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${session.access_token}` },
        body: JSON.stringify({ id: member.id }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || '회원을 삭제하지 못했습니다.');
      if (editingId === member.id) setEditingId('');
      setNotice(`${member.display_name} 회원 계정을 삭제했습니다.`);
      await loadMembers();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : '회원을 삭제하지 못했습니다.');
    } finally { setDeletingId(''); }
  };

  return <div className="min-h-screen bg-neutral-950 px-4 py-6 text-white sm:p-8 md:p-12">
    <button onClick={onBack} className="mb-8 rounded-xl border border-white/10 px-4 py-2">허브로</button>
    <h1 className="mb-2 text-4xl font-black">회원 관리</h1>
    <p className="mb-8 text-gray-400">회원 가입이 어려운 경우 계정을 대신 만들고 초기 비밀번호를 설정할 수 있습니다.</p>
    {error && <p role="alert" className="mb-5 text-orange-300">{error}</p>}
    {notice && <p role="status" className="mb-5 text-emerald-300">{notice}</p>}
    <form onSubmit={createMember} className="mb-8 grid gap-3 rounded-2xl border border-white/10 bg-white/[0.03] p-5 md:grid-cols-2">
      <h2 className="text-xl font-black md:col-span-2">회원 계정 만들기</h2>
      <input type="text" required maxLength={40} value={displayName} onChange={e => setDisplayName(e.target.value)} placeholder="표시 이름" className="rounded-xl border border-white/10 bg-neutral-900 px-4 py-3" />
      <input type="email" required maxLength={254} value={email} onChange={e => setEmail(e.target.value)} placeholder="이메일" className="rounded-xl border border-white/10 bg-neutral-900 px-4 py-3" />
      <input type="password" required minLength={8} maxLength={72} autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} placeholder="초기 비밀번호 (8자 이상)" className="rounded-xl border border-white/10 bg-neutral-900 px-4 py-3" />
      <button disabled={creating} className="rounded-xl bg-brand px-5 py-3 font-bold disabled:opacity-50">{creating ? '계정 생성 중…' : '계정 생성'}</button>
      <p className="text-xs text-gray-400 md:col-span-2">계정은 이메일 인증 완료 상태로 생성되어 바로 로그인할 수 있습니다. 비밀번호는 회원에게 별도로 안전하게 전달해 주세요.</p>
    </form>
    <div className="overflow-x-auto rounded-2xl border border-white/10">
      <table className="w-full min-w-[680px] text-left text-sm">
        <thead className="bg-white/5 text-gray-300"><tr><th className="p-4">이름</th><th className="p-4">이메일</th><th className="p-4">가입일</th><th className="p-4">상태</th><th className="p-4">역할</th><th className="p-4">계정 관리</th></tr></thead>
        <tbody>{members.map(member => <React.Fragment key={member.id}><tr className="border-t border-white/10">
          <td className="p-4">{member.display_name}</td><td className="p-4">{member.email}</td><td className="p-4">{new Date(member.created_at).toLocaleDateString('ko-KR')}</td>
          <td className="p-4"><select aria-label={`${member.email} 상태`} value={member.status} onChange={e => void updateMember(member.id, { status: e.target.value as MemberProfile['status'] })} className="rounded-lg bg-neutral-800 p-2"><option value="pending">승인 대기</option><option value="approved">승인</option><option value="suspended">정지</option></select></td>
          <td className="p-4"><select aria-label={`${member.email} 역할`} value={member.role} onChange={e => void updateMember(member.id, { role: e.target.value as MemberProfile['role'] })} className="rounded-lg bg-neutral-800 p-2"><option value="member">회원</option><option value="admin">관리자</option></select></td>
          <td className="p-4"><div className="flex items-center gap-2"><button onClick={() => { setError(''); setEditingId(editingId === member.id ? '' : member.id); setEditingName(member.display_name); setNewPassword(''); }} className="whitespace-nowrap rounded-lg border border-white/15 px-3 py-2 text-xs font-bold">이름 / 비밀번호</button><button disabled={deletingId === member.id} onClick={() => void deleteMember(member)} className="whitespace-nowrap rounded-lg border border-rose-400/30 px-3 py-2 text-xs font-bold text-rose-300 disabled:opacity-50">{deletingId === member.id ? '삭제 중…' : '삭제'}</button></div></td>
        </tr>{editingId === member.id && <tr><td colSpan={6} className="px-4 pb-4">
            <form onSubmit={saveMember} className="grid gap-3 rounded-xl bg-white/5 p-4 md:grid-cols-[1fr_1fr_auto_auto]">
              <input required maxLength={40} aria-label="새 표시 이름" value={editingName} onChange={e => setEditingName(e.target.value)} placeholder="새 표시 이름" className="rounded-lg bg-neutral-900 px-3 py-2" />
              <input type="password" minLength={8} maxLength={72} autoComplete="new-password" aria-label="새 비밀번호" value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="새 비밀번호 (비우면 유지)" className="rounded-lg bg-neutral-900 px-3 py-2" />
              <button disabled={savingEdit} className="rounded-lg bg-brand px-4 py-2 font-bold disabled:opacity-50">{savingEdit ? '저장 중…' : '저장'}</button>
              <button type="button" onClick={() => setEditingId('')} className="rounded-lg border border-white/15 px-4 py-2">취소</button>
            </form>
          </td></tr>}</React.Fragment>)}</tbody>
      </table>
      {!members.length && !error && <p className="p-6 text-gray-400">등록된 회원이 없습니다.</p>}
    </div>
  </div>;
};

const IntroPage: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans selection:bg-brand/30 selection:text-brand animate-[fadeIn_0.5s_ease-out] overflow-x-hidden">
      <div className="fixed inset-0 pointer-events-none opacity-20 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] mix-blend-overlay" />
      <div className="fixed top-[-10%] right-[-10%] w-[50%] h-[50%] bg-brand/5 rounded-full blur-[150px] pointer-events-none" />
      
      <header className="relative z-10 container mx-auto flex max-w-4xl flex-col items-center px-4 py-12 sm:px-6 md:py-20">
        <button onClick={onBack} className="absolute left-4 top-3 flex min-h-11 items-center gap-2 text-gray-500 transition-colors group hover:text-brand sm:left-6 sm:top-12">
          <Home size={20} className="group-hover:scale-110" />
          <span className="text-[10px] font-black uppercase tracking-widest">babanbam Hub</span>
        </button>
        <DiamondLogo className="mb-10 mt-8 h-12 w-32 animate-pulse sm:mb-12 sm:mt-0" />
        <h1 className="mb-4 text-[clamp(2rem,9vw,4.5rem)] text-center font-black italic uppercase leading-none tracking-tighter sm:text-6xl md:text-7xl">
          2026 바보이반 <span className="text-brand">송년회</span>
        </h1>
        <div className="h-1 w-20 bg-brand mb-8" />
        <p className="text-gray-400 text-center max-w-2xl leading-relaxed text-sm md:text-base font-medium">
          바보이반 회원 여러분, 2026년 송년회에서 함께 즐거운 시간을 보내요!
        </p>
      </header>

      <main className="relative z-10 container mx-auto max-w-4xl px-6 pb-32 flex flex-col gap-12">
        <section className="rounded-3xl border border-white/10 bg-white/5 p-6 shadow-2xl sm:rounded-[2.5rem] sm:p-8 md:p-12">
          <div className="flex items-center gap-4 mb-10">
            <div className="p-3 bg-brand/20 rounded-2xl"><Shirt className="text-brand" size={28} /></div>
            <h2 className="text-2xl md:text-3xl font-black uppercase italic tracking-tight">🎩 필수 준비 사항</h2>
          </div>
          <div className="grid grid-cols-1 gap-6">
            <div className="flex flex-col gap-4 p-6 bg-white/[0.03] rounded-3xl border border-white/5">
              <div className="text-brand font-black text-xs tracking-widest uppercase">🎁 준비물</div>
              <div className="text-xl font-black italic">멤버를 위한 선물</div>
              <p className="text-gray-400 text-sm leading-relaxed">친구들에게 주고 싶은 깜짝 비밀 선물!</p>
            </div>
          </div>
        </section>

        <section className="grid grid-cols-1 gap-6">
          <div className="flex flex-col gap-6 rounded-3xl border border-white/10 bg-white/5 p-6 sm:rounded-[2.5rem] sm:p-8">
            <div className="flex items-center gap-3">
              <Camera className="text-brand" />
              <h3 className="text-xl font-black uppercase italic">📸 퓰리처상 응모</h3>
            </div>
            <p className="text-gray-500 text-xs leading-relaxed">
              가장 뛰어난 사진에는 소정의 경품과 상장이 수여됩니다. 회원 여러분의 활발한 참여를 기다립니다!
            </p>
            <div className="mt-auto flex items-center gap-2 text-brand font-black text-[10px] tracking-widest uppercase animate-pulse">
              <span>Participate in Pulitzer awards menu</span>
            </div>
          </div>
        </section>

        <section className="rounded-3xl border border-white/10 bg-white/5 p-6 sm:rounded-[2.5rem] sm:p-8 md:p-12">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
            <div>
              <h3 className="text-2xl font-black uppercase italic mb-8 flex items-center gap-3">
                <Calendar className="text-brand" /> 행사 개요
              </h3>
              <div className="space-y-6">
                <div className="flex items-center gap-4">
                  <div className="p-2 bg-white/5 rounded-xl"><Clock className="text-gray-400" size={20} /></div>
                  <div>
                    <div className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">🕔 시간</div>
                    <div className="font-bold">17:00 ~ 22:00</div>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="p-2 bg-white/5 rounded-xl"><MapPin className="text-gray-400" size={20} /></div>
                  <div>
                    <div className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">📍 장소</div>
                    <div className="font-bold">우프 라운지 을지로 (2층)</div>
                    <p className="text-sm text-gray-400">서울 중구 퇴계로41가길 11-14</p>
                    <a href="https://naver.me/Gqf57NQR" target="_blank" rel="noreferrer" className="text-brand hover:underline">🗺️ 지도 보기</a>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="p-2 bg-white/5 rounded-xl"><Shirt className="text-brand" size={20} /></div>
                  <div>
                    <div className="text-[10px] text-brand font-bold uppercase tracking-widest">👕 복장 규정</div>
                    <div className="font-bold">자율 복장 (편하게 입고 오세요!)</div>
                  </div>
                </div>
                <p className="text-sm leading-relaxed text-gray-400">당일 식사, 주류, 음료는 공금에서 지출할 예정이오니 참고 바랍니다.</p>
              </div>
            </div>
            <div>
              <h3 className="text-2xl font-black uppercase italic mb-8 flex items-center gap-3">
                <Users className="text-brand" /> 참석자 명단
              </h3>
              <div className="flex flex-wrap gap-2">
                {[...SORTED_NAMES, '이창선'].sort((a, b) => a.localeCompare(b, 'ko')).map(name => (
                  <span key={name} className="px-3 py-1.5 bg-white/5 border border-white/10 rounded-full text-[11px] font-black uppercase tracking-tight hover:bg-brand hover:text-white transition-colors cursor-default">
                    {name}
                  </span>
                ))}
                <span className="px-3 py-1.5 bg-brand/10 border border-brand/20 rounded-full text-[11px] font-black text-brand uppercase">총 {SORTED_NAMES.length + 1}명</span>
              </div>
            </div>
          </div>
        </section>

        <footer className="text-center">
          <p className="text-gray-600 text-[10px] font-bold uppercase tracking-[0.4em]">Diamond Foundation Present</p>
        </footer>
      </main>
    </div>
  );
};

type GalleryComment = { id: string; displayName: string; text: string; createdAt: string; pending?: boolean };
const commentCache = new Map<string, { rows: GalleryComment[]; time: number }>();
const commentRequests = new Map<string, Promise<GalleryComment[]>>();
const commentKey = (userId: string, url: string) => userId + ':' + url;

function updateCommentCache(key: string, update: (rows: GalleryComment[]) => GalleryComment[]) {
  const rows = update(commentCache.get(key)?.rows || []);
  commentCache.set(key, { rows, time: Date.now() });
  return rows;
}

function loadPhotoComments(imageUrl: string, session: Session, force = false): Promise<GalleryComment[]> {
  const key = commentKey(session.user.id, imageUrl);
  const cached = commentCache.get(key);
  if (!force && cached && Date.now() - cached.time < 60000) return Promise.resolve(cached.rows);
  const existing = commentRequests.get(key);
  if (existing) return existing;
  const started = Date.now();
  const request = (async () => {
    const response = await fetch('/api/comments?imageUrl=' + encodeURIComponent(imageUrl), {
      headers: { Authorization: 'Bearer ' + session.access_token }, cache: 'no-store'
    });
    if (!response.ok) throw new Error('댓글을 불러오지 못했습니다.');
    const rows: GalleryComment[] = await response.json();
    const local = commentCache.get(key);
    const extra = (local?.rows || []).filter(row => (row.pending || (local?.time || 0) > started) && !rows.some(server => server.id === row.id));
    const merged = [...rows, ...extra].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    commentCache.set(key, { rows: merged, time: Date.now() });
    return merged;
  })().finally(() => commentRequests.delete(key));
  commentRequests.set(key, request);
  return request;
}

const PhotoComments: React.FC<{ imageUrl: string; session: Session; userName: string; revision: number; onChanged: () => void }> = ({ imageUrl, session, userName, revision, onChanged }) => {
  const key = commentKey(session.user.id, imageUrl);
  const [loading, setLoading] = useState(!commentCache.has(key));
  const [comments, setComments] = useState<GalleryComment[]>(() => commentCache.get(key)?.rows || []);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [sending, setSending] = useState(false);
  const token = session.access_token;
  useEffect(() => {
    let active = true;
    const refresh = async () => {
      if (document.hidden) return;
      try {
        const rows = await loadPhotoComments(imageUrl, session, revision > 0);
        if (active) {
          setComments(rows);
          setError('');
        }
      } catch { if (active) setError('댓글을 불러오지 못했습니다.'); }
      finally { if (active) setLoading(false); }
    };
    void refresh();
    const timer = window.setInterval(refresh, 15000);
    document.addEventListener('visibilitychange', refresh);
    return () => { active = false; window.clearInterval(timer); document.removeEventListener('visibilitychange', refresh); };
  }, [imageUrl, token, revision]);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!draft.trim() || sending) return;
    const text = draft.trim();
    const temporary: GalleryComment = {
      id: 'pending-' + Date.now() + '-' + Math.random().toString(36).slice(2),
      displayName: userName, text, createdAt: new Date().toISOString(), pending: true
    };
    setComments(updateCommentCache(key, rows => [...rows, temporary]));
    setDraft('');
    setSending(true); setError('');
    try {
      const response = await fetch('/api/comments', {
        method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: JSON.stringify({ imageUrl, text, displayName: userName })
      });
      if (!response.ok) throw new Error();
      const comment = await response.json();
      setComments(updateCommentCache(key, rows => rows.filter(item => item.id !== comment.id).map(item => item.id === temporary.id ? comment : item)));
      onChanged();
    } catch {
      setComments(updateCommentCache(key, rows => rows.filter(item => item.id !== temporary.id)));
      setDraft(previous => previous || text);
      setError('댓글을 저장하지 못했습니다.');
    }
    finally { setSending(false); }
  };
  return <section className="flex flex-col gap-3 text-sm">
    <h4 className="font-bold text-white">댓글 {comments.length}</h4>
    <div className="max-h-[28vh] overflow-y-auto space-y-3 md:max-h-60">
      {comments.map(comment => <div key={comment.id} className={`rounded-xl bg-white/5 p-3 ${comment.pending ? 'opacity-60' : ''}`}>
        <p className="font-bold text-orange-300">{comment.displayName}</p>
        <p className="whitespace-pre-wrap break-words text-gray-200">{comment.text}</p>
      </div>)}
      {loading && <p className="text-gray-400">댓글 불러오는 중…</p>}
      {!loading && !error && !comments.length && <p className="text-gray-400">첫 댓글을 남겨보세요.</p>}
    </div>
    <form onSubmit={submit} className="flex gap-2">
      <input value={draft} onChange={event => setDraft(event.target.value)} maxLength={500} placeholder="댓글 입력" className="min-w-0 flex-1 rounded-xl bg-white/10 px-3 py-3 text-white" />
      <button disabled={sending || !draft.trim()} className="rounded-xl bg-brand px-4 font-bold disabled:opacity-50">등록</button>
    </form>
    {error && <p role="alert" className="text-red-400">{error}</p>}
  </section>;
};

const PulitzerAwardPage: React.FC<{ onBack: () => void; session: Session }> = ({ onBack, session }) => {
  const userName: string = session.user.user_metadata?.display_name || session.user.email?.split('@')[0] || '회원';
  const [submissions, setSubmissions] = useState<PulitzerSubmission[]>(INITIAL_SUBMISSIONS);
  const [galleryYear, setGalleryYear] = useState(2026);
  const [legacyAvailable, setLegacyAvailable] = useState(true);
  const [revision, setRevision] = useState(0);
  const galleryChannel = useRef<RealtimeChannel | null>(null);
  const likedRef = useRef(new Set<string>());
  const likeJobs = useRef(new Map<string, { desired: boolean; confirmed: boolean }>());
  useEffect(() => {
    if (!supabase) return;
    const client = supabase;
    const channel = client.channel('gallery-updates')
      .on('broadcast', { event: 'changed' }, () => setRevision(value => value + 1))
      .on('broadcast', { event: 'likes-changed' }, ({ payload }) => {
        if (typeof payload?.imageUrl !== 'string' || !Number.isInteger(payload.count) || payload.count < 0) return;
        if (likeJobs.current.has(payload.imageUrl)) return;
        setSubmissions(previous => previous.map(item => item.id === payload.imageUrl
          ? { ...item, likes: payload.count } : item));
        setRevision(value => value + 1);
      })
      .subscribe();
    galleryChannel.current = channel;
    return () => { galleryChannel.current = null; void client.removeChannel(channel); };
  }, []);
  const notifyGallery = useCallback(() => {
    const channel = galleryChannel.current;
    if (channel) void channel.send({ type: 'broadcast', event: 'changed', payload: {} });
  }, []);
  useEffect(() => {
    setLightboxSub(previous => previous ? submissions.find(item => item.id === previous.id) || previous : null);
  }, [submissions]);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isPreparing, setIsPreparing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null); // New error state
  const [lightboxSub, setLightboxSub] = useState<PulitzerSubmission | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [userLikedIds, setUserLikedIds] = useState<Record<string, Set<string>>>({});

  useEffect(() => () => { if (previewUrl) URL.revokeObjectURL(previewUrl); }, [previewUrl]);

  const fetchSubmissions = useCallback(async () => {
    if (!userName) return;

    setIsLoading(true);
    setErrorMsg(null); // Reset error before fetch
    try {
      // 캐시 방지를 위해 타임스탬프 추가 (더 정교하게)
      const t = `${Date.now()}-${Math.random().toString(36).substring(7)}`;
      
      const [blobsRes, likesRes] = await Promise.all([
        fetchWithRetry(`/api/list?t=${t}`, { headers: { Authorization: `Bearer ${session.access_token}` } }),
        fetch(`/api/likes?t=${t}`, { headers: { Authorization: `Bearer ${session.access_token}` }, cache: 'no-store' }).catch(() => null)
      ]);
      
      if (!blobsRes.ok) throw new Error(`Failed to fetch list: ${blobsRes.status}`);
      setLegacyAvailable(blobsRes.headers.get('X-Legacy-Archive-Available') !== 'false');

      let blobs: any[] = [];
      let likesMap: Record<string, string[]> = {};

      if (blobsRes.ok) {
          const res = await blobsRes.json();
          blobs = Array.isArray(res) ? res : [];
      }
      if (likesRes?.ok) {
          const res = await likesRes.json();
          likesMap = res && typeof res === 'object' ? res : {};
      }

      // Explicitly define the return type of map to resolve type predicate assignability error.
      const mapped: PulitzerSubmission[] = blobs.map((b: any): PulitzerSubmission | null => {
        if (!b || !b.pathname) return null;
        const parts = b.pathname.split('/');
        const userId = /^\d+$/.test(parts[1] || '') ? Number(parts[1]) : 0;
        const name = parts[2]?.startsWith('n-') ? decodePhotoName(parts[2].slice(2)) || '회원' : ID_TO_NAME[userId] || '회원';
        const submissionLikes = Array.isArray(likesMap[b.url]) ? likesMap[b.url] : [];
        
        return {
          id: b.url,
          userId,
          userName: name,
          imageUrl: b.url,
          thumbnailUrl: b.thumbnailUrl,
          likes: submissionLikes.length,
          timestamp: b.uploadedAt ? new Date(b.uploadedAt).getTime() : Date.now(),
          year: Number(parts[3]?.match(/^(20\d{2})-/)?.[1] || 2025),
          // isLiked is removed from object to prevent stale data usage
        };
      }).filter((item): item is PulitzerSubmission => item !== null);

      // 현재 사용자에 대한 좋아요 상태를 새로 구축
      const newUserLikedIds: Record<string, Set<string>> = { [session.user.id]: new Set() };
      Object.entries(likesMap).forEach(([url, users]) => {
        if (Array.isArray(users) && users.includes(session.user.id)) {
          newUserLikedIds[session.user.id].add(url);
        }
      });
      setUserLikedIds(newUserLikedIds);
      likedRef.current = new Set(newUserLikedIds[session.user.id]);

      setSubmissions(mapped);
    } catch (err: any) {
      console.error("퓰리처상 데이터 로드 중 치명적 오류:", err);
      // 에러 메시지 설정
      let msg = "데이터를 불러오는데 실패했습니다.";
      if (err.message && err.message.includes('500')) {
        msg += " (사진 저장소 연결을 확인해 주세요.)";
      } else {
        msg += " (네트워크 상태를 확인해주세요)";
      }
      setErrorMsg(msg);
    } finally {
      setIsLoading(false);
    }
  }, [userName, session.access_token, session.user.id]);

  useEffect(() => {
    if (userName) {
      fetchSubmissions();
    }
  }, [userName, fetchSubmissions]);

  const sortedSubmissions = useMemo(() => {
    const sorted = submissions.filter(item => (item.year || 2025) === galleryYear).sort((a, b) => {
      if (b.likes !== a.likes) {
        return b.likes - a.likes;
      }
      return b.timestamp - a.timestamp;
    });
    return galleryYear === 2025 ? sorted.slice(0, 3) : sorted;
  }, [submissions, galleryYear]);

  useEffect(() => {
    let active = true;
    const refreshLikes = async () => {
      if (document.hidden) return;
      try {
        const response = await fetch('/api/likes?t=' + Date.now(), {
          headers: { Authorization: 'Bearer ' + session.access_token }, cache: 'no-store'
        });
        if (!response.ok) return;
        const likes: Record<string, string[]> = await response.json();
        if (!active) return;
        setSubmissions(previous => previous.map(item => likeJobs.current.has(item.id) ? item : ({ ...item, likes: Array.isArray(likes[item.id]) ? likes[item.id].length : 0 })));
        const mine = new Set(Object.keys(likes).filter(id => Array.isArray(likes[id]) && likes[id].includes(session.user.id)));
        for (const id of likeJobs.current.keys()) {
          if (likedRef.current.has(id)) mine.add(id);
          else mine.delete(id);
        }
        likedRef.current = mine;
        setUserLikedIds({ [session.user.id]: mine });
      } catch { /* 다음 주기에 다시 조회합니다. */ }
    };
    void refreshLikes();
    const timer = window.setInterval(refreshLikes, 15000);
    document.addEventListener('visibilitychange', refreshLikes);
    return () => { active = false; window.clearInterval(timer); document.removeEventListener('visibilitychange', refreshLikes); };
  }, [session.access_token, session.user.id, revision]);

  const top3 = useMemo(() => sortedSubmissions.slice(0, 3), [sortedSubmissions]);
  const rest = useMemo(() => sortedSubmissions.slice(3), [sortedSubmissions]);
  const commentPrefetchIds = sortedSubmissions.slice(0, 6).map(item => item.imageUrl).join('\n');
  useEffect(() => {
    if (!commentPrefetchIds) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      const urls = commentPrefetchIds.split('\n');
      const worker = async () => {
        while (!cancelled && urls.length) {
          const url = urls.shift()!;
          await loadPhotoComments(url, session).catch(() => {});
        }
      };
      void Promise.all([worker(), worker(), worker()]);
    }, 300);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [commentPrefetchIds, session.user.id, session.access_token]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setIsPreparing(true);
    setErrorMsg(null);
    try {
      const prepared = await preparePhoto(file);
      setSelectedFile(prepared);
      setPreviewUrl(URL.createObjectURL(prepared));
    } catch (error) {
      setErrorMsg(error instanceof Error ? error.message : '사진을 준비하지 못했습니다.');
    } finally { setIsPreparing(false); }
  };

  const handleUpload = async () => {
    if (!selectedFile || !userName) return;
    setIsUploading(true);
    
    try {
      const userId = NAME_MAPPING[userName] || 0;
      const timestamp = Date.now();
      const blobPath = `pulitzer/${session.user.id}/n-${encodePhotoName(userName)}/${new Date().getFullYear()}-${timestamp}.jpg`;
      
      const response = await fetch(`/api/upload?filename=${encodeURIComponent(blobPath)}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${session.access_token}` },
        body: selectedFile,
      });

      if (response.ok) {
        const data = await response.json();
        const newSubmission: PulitzerSubmission = {
          id: data.url,
          userId,
          userName,
          imageUrl: data.url,
          thumbnailUrl: data.thumbnailUrl,
          likes: 0,
          timestamp,
          year: new Date().getFullYear(),
        };
        setSubmissions(prev => [newSubmission, ...prev]);
        setGalleryYear(new Date().getFullYear());
        setSelectedFile(null);
        setPreviewUrl(null);
      } else {
        const detail = await response.json().catch(() => null);
        throw new Error(detail?.error || '사진 업로드에 실패했습니다. 다시 시도해 주세요.');
      }
    } catch (err) {
      console.error("업로드 중 오류 발생:", err);
      setErrorMsg(err instanceof Error ? err.message : '사진 업로드에 실패했습니다.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleLike = async (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (galleryYear === 2025) return;
    const apply = (liked: boolean) => {
      const wasLiked = likedRef.current.has(id);
      if (wasLiked === liked) return;
      const next = new Set(likedRef.current);
      if (liked) next.add(id); else next.delete(id);
      likedRef.current = next;
      setUserLikedIds(previous => ({ ...previous, [session.user.id]: next }));
      setSubmissions(previous => previous.map(item => item.id === id
        ? { ...item, likes: Math.max(0, item.likes + (liked ? 1 : -1)) } : item));
    };
    const confirmed = likedRef.current.has(id);
    const desired = !confirmed;
    apply(desired);
    const running = likeJobs.current.get(id);
    if (running) { running.desired = desired; return; }
    const job = { desired, confirmed };
    likeJobs.current.set(id, job);
    try {
      while (job.desired !== job.confirmed) {
        const sent = job.desired;
        const response = await fetch('/api/likes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token },
          body: JSON.stringify({ imageUrl: id, liked: sent }),
        });
        if (!response.ok) throw new Error();
        const result: Record<string, string[]> = await response.json();
        job.confirmed = sent;
        if (Array.isArray(result[id])) {
          const count = result[id].length + Number(job.desired) - Number(sent);
          setSubmissions(previous => previous.map(item => item.id === id ? { ...item, likes: Math.max(0, count) } : item));
        }
      }
    } catch {
      apply(job.confirmed);
      setErrorMsg('좋아요를 저장하지 못해 이전 상태로 되돌렸습니다.');
    } finally {
      likeJobs.current.delete(id);
    }
  };

  // 실시간 렌더링을 위해 컴포넌트 내부에서 계산 (상태로 관리하지 않음)
  const isLikedByUser = (id: string) => userName && userLikedIds[session.user.id]?.has(id);

  return (
    <div className="min-h-screen bg-[#050505] text-gray-100 font-sans pb-32 flex flex-col animate-[fadeIn_0.5s_ease-out]">
      {lightboxSub && (
        <div className="fixed inset-0 z-[3000] flex items-start md:items-center justify-center overflow-y-auto bg-black/95 backdrop-blur-xl animate-[fadeIn_0.3s_ease-out] px-4 py-10 md:py-8" onClick={() => setLightboxSub(null)}>
           <button aria-label="사진 닫기" className="fixed top-2 right-3 p-2 text-white/70 hover:text-white transition-colors z-50"><X size={28} /></button>
           <div className="relative w-full max-w-5xl overflow-hidden rounded-2xl border border-white/10 bg-neutral-950 flex flex-col md:flex-row items-center md:items-stretch" onClick={e => e.stopPropagation()}>
              <div className="relative flex min-w-0 w-full items-center justify-center bg-black md:flex-1">
                <img src={lightboxSub.imageUrl} className="max-w-full max-h-[42svh] md:max-h-[80vh] object-contain" alt="사진 전체 보기" />
              </div>
              <div className="flex flex-col gap-3 w-full p-4 md:w-80 md:shrink-0 md:border-l md:border-white/10 md:p-5">
                <div className="flex items-center gap-3 border-b border-white/10 pb-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand/20 font-black text-brand">{lightboxSub.userName.slice(0, 1)}</div>
                  <div className="min-w-0">
                    <h3 className="truncate font-bold text-white">{lightboxSub.userName}</h3>
                    <p className="text-xs text-gray-500">{new Date(lightboxSub.timestamp).toLocaleDateString('ko-KR')}</p>
                  </div>
                </div>
                <button 
                  onClick={() => handleLike(lightboxSub.id)}
                  disabled={(lightboxSub.year || 2025) === 2025}
                  aria-label="좋아요"
                  className={`flex w-fit items-center gap-2 rounded-full px-2 py-1 transition-colors
                    ${(lightboxSub.year || 2025) === 2025 ? 'text-gray-500 cursor-not-allowed' : isLikedByUser(lightboxSub.id) ? 'text-red-500' : 'text-white hover:text-red-400'}`}
                >
                  <HeartIcon size={24} fill={isLikedByUser(lightboxSub.id) ? "currentColor" : "none"} />
                  <span className="text-sm font-bold tabular-nums">좋아요 {lightboxSub.likes}개</span>
                  {(lightboxSub.year || 2025) === 2025 && <span className="text-xs text-gray-400">투표 종료</span>}
                </button>
                {errorMsg?.startsWith('좋아요를') && <p role="alert" className="text-xs text-red-300">{errorMsg}</p>}
                <PhotoComments key={lightboxSub.id} imageUrl={lightboxSub.id} session={session} userName={userName} revision={revision} onChanged={notifyGallery} />
              </div>
           </div>
        </div>
      )}

      <header className="relative z-10 container mx-auto max-w-7xl px-6 py-8 md:py-12 flex flex-col">
        <div className="flex justify-between items-center mb-12">
          <button onClick={onBack} className="flex items-center gap-2 text-gray-500 hover:text-brand transition-colors group">
            <Home size={20} className="group-hover:scale-110" />
            <span className="text-[10px] font-black uppercase tracking-widest">babanbam Hub</span>
          </button>
          <DiamondLogo className="w-24 h-8" />
          <div className="flex items-center gap-4 bg-brand/10 px-4 py-2 rounded-full border border-brand/20">
            <Users size={14} className="text-brand" />
            <span className="text-[10px] font-black text-white uppercase tracking-widest">{userName} 님</span>
          </div>
        </div>

        <div className="text-center w-full mb-16">
          <h1 className="text-4xl md:text-8xl font-black text-white mb-4 uppercase tracking-tighter italic drop-shadow-2xl">
            바보이반 <span className="text-brand">갤러리</span>
          </h1>
          <p className="text-gray-500 text-xs md:text-sm font-bold uppercase tracking-[0.2em] mb-4">사진 갤러리</p>
          <div className="flex justify-center gap-3 mt-6">
            {[...new Set([2025, new Date().getFullYear(), ...submissions.map(item => item.year || 2025)])].sort((a,b) => b-a).map(year =>
                  <button key={year} onClick={() => setGalleryYear(year)} className={`rounded-full px-5 py-2 font-bold ${galleryYear === year ? 'bg-brand text-white' : 'bg-white/10 text-gray-300'}`}>{year}년{year === 2025 ? ' 퓰리처상' : ''}</button>
            )}
          </div>
          
          {galleryYear !== 2025 && <div className="block mt-12">
          {!previewUrl ? (
            <div className="flex flex-col items-center gap-3">
            <button 
              onClick={() => fileInputRef.current?.click()} 
              disabled={isPreparing}
              className="group relative inline-flex items-center gap-3 px-7 py-4 md:px-16 md:py-8 bg-brand text-white font-black text-base md:text-xl rounded-2xl md:rounded-[2.5rem] hover:scale-105 transition-all shadow-[0_30px_80px_rgba(252,110,34,0.4)] uppercase tracking-[0.2em] overflow-hidden"
            >
              <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-500" />
              <Camera size={28} className="relative z-10" />
              <span className="relative z-10">{isPreparing ? '사진 준비 중…' : '사진 작품 선택'}</span>
            </button>
            <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden" />
            <label className="cursor-pointer rounded-xl border border-white/15 px-5 py-3 text-sm font-bold text-white">카메라로 촬영
              <input type="file" accept="image/*" capture="environment" onChange={handleFileChange} disabled={isPreparing} className="sr-only" />
            </label>
            </div>
          ) : (
            <div className="w-full max-w-xl mx-auto bg-[#111] border border-brand/30 rounded-[2.5rem] p-6 shadow-2xl animate-[fadeInUp_0.5s_ease-out] mb-20">
              <div className="relative aspect-[4/3] rounded-2xl overflow-hidden mb-6 group">
                  <img src={previewUrl} className="w-full h-full object-contain" alt="사진 미리보기" />
                  <button onClick={() => {setSelectedFile(null); setPreviewUrl(null);}} className="absolute top-3 right-3 p-2 bg-black/60 text-white rounded-full hover:bg-red-500 transition-colors"><X size={18} /></button>
                  {isUploading && (
                    <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center backdrop-blur-sm">
                      <div className="w-10 h-10 border-2 border-brand/20 border-t-brand rounded-full animate-spin-slow mb-4" />
                      <p className="text-brand text-xs font-black animate-pulse">SAVING TO MEMBER FOLDER...</p>
                    </div>
                  )}
              </div>
              <button disabled={isUploading} onClick={handleUpload} className="w-full py-5 bg-brand text-white font-black text-xl rounded-2xl hover:brightness-110 transition-all shadow-xl uppercase tracking-widest flex items-center justify-center gap-3">
                {isUploading ? <Upload className="animate-bounce" /> : <CheckCircle2 />}
                SUBMIT AS {userName}
              </button>
            </div>
          )}
          </div>}
        </div>
      </header>

      {/* 에러 메시지 표시 영역 추가 */}
      {errorMsg && (
        <div className="w-full max-w-md mx-auto mb-8 p-4 bg-red-500/10 border border-red-500/20 rounded-2xl flex items-center gap-3 animate-[fadeIn_0.5s]">
          <AlertTriangle className="text-red-500 shrink-0" size={24} />
          <p className="text-red-400 text-sm font-bold">{errorMsg}</p>
          <button onClick={() => fetchSubmissions()} className="ml-auto text-red-500 hover:text-white transition-colors"><RefreshCw size={16} /></button>
        </div>
      )}

      {isLoading ? (
        <div className="flex-grow flex flex-col items-center justify-center py-20">
           <div className="w-16 h-16 border-4 border-brand/20 border-t-brand rounded-full animate-spin-slow mb-6" />
           <p className="text-brand font-black uppercase tracking-widest">Loading Archives...</p>
        </div>
      ) : sortedSubmissions.length > 0 ? (
        <>
          <section className="relative z-10 mx-auto mb-16 w-full max-w-7xl px-3 sm:mb-24 sm:px-6">
            <div className="mb-8 flex items-center gap-2 sm:mb-12 sm:gap-4">
               <div className="h-px flex-grow bg-brand/30" />
               <Trophy className="text-brand animate-pulse" size={32} />
               <span className="whitespace-nowrap text-lg font-black italic uppercase tracking-tighter text-white sm:text-2xl md:text-4xl">HALL OF FAME</span>
               <div className="h-px flex-grow bg-brand/30" />
            </div>
            
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-6 md:gap-10">
               {top3.map((sub, idx) => (
                 <div 
                  key={`top-${sub.id}`} 
                  onClick={() => setLightboxSub(sub)} 
                  className={`group relative bg-neutral-900 rounded-[2rem] overflow-hidden cursor-pointer border-2 border-white/10 hover:border-brand transition-all duration-700 hover:-translate-y-2 
                    ${idx === 0 ? 'col-span-2 sm:col-span-1 sm:order-2 scale-105 z-20 shadow-[0_20px_60px_rgba(252,110,34,0.2)]' : idx === 1 ? 'sm:order-1' : 'sm:order-3'}`}
                  >
                   <div className="relative aspect-[3/4] bg-black">
                   <img src={sub.thumbnailUrl || sub.imageUrl} loading="eager" fetchPriority={idx === 0 ? 'high' : 'auto'} decoding="async" onError={event => { if (event.currentTarget.src !== sub.imageUrl) event.currentTarget.src = sub.imageUrl; }} className="w-full h-full object-contain" alt={`Top ${idx+1}`} />
                   </div>
                  <div className="flex items-center gap-2 px-3 pt-3 sm:px-5 sm:pt-4">
                      <Medal size={14} className={idx === 0 ? 'text-yellow-400' : idx === 1 ? 'text-gray-300' : 'text-orange-400'} />
                      <span className="text-[9px] font-black uppercase tracking-widest">RANK #{idx+1}</span>
                   </div>
                   <div className="px-3 pb-3 pt-2 sm:px-5 sm:pb-5">
                      <div className="flex items-end justify-between">
                        <div className="flex flex-col">
                          <h4 className="break-keep text-base font-black italic uppercase tracking-tighter text-white sm:text-xl md:text-2xl">{sub.userName}</h4>
                        </div>
                        <button 
                          onClick={(e) => handleLike(sub.id, e)}
                          disabled={(sub.year || 2025) === 2025}
                          aria-label={(sub.year || 2025) === 2025 ? '투표 종료' : '좋아요'}
                          className={`flex items-center gap-1.5 text-xl font-black transition-colors ${(sub.year || 2025) === 2025 ? 'text-white/50 cursor-not-allowed' : isLikedByUser(sub.id) ? 'text-brand' : 'text-white/60 hover:text-brand'}`}
                        >
                           <HeartIcon size={20} fill={isLikedByUser(sub.id) ? "currentColor" : "none"} />
                           <span className="tabular-nums">{sub.likes}</span>
                        </button>
                      </div>
                   </div>
                 </div>
               ))}
            </div>
          </section>

          <main className="relative z-10 w-full max-w-[1800px] mx-auto px-4 md:px-8">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2 md:gap-4">
              {rest.map((sub, idx) => (
                <div key={sub.id} onClick={() => setLightboxSub(sub)} className="group relative bg-neutral-900 rounded-lg md:rounded-2xl overflow-hidden cursor-pointer border border-white/5 hover:border-brand/40 transition-all duration-700 hover:-translate-y-1 animate-[fadeInUp_0.8s_ease-out_forwards] opacity-0" style={{ animationDelay: `${0.1 + idx * 0.05}s` }}>
                  <div className="aspect-[3/4] bg-black">
                  <img src={sub.thumbnailUrl || sub.imageUrl} loading="lazy" decoding="async" onError={event => { if (event.currentTarget.src !== sub.imageUrl) event.currentTarget.src = sub.imageUrl; }} className="w-full h-full object-contain" alt={sub.userName + ' 사진'} />
                  </div>
                  <div className="flex flex-col gap-2 p-2 sm:p-4">
                    <div className="flex flex-col">
                        <span className="text-sm font-black text-white uppercase tracking-tighter italic">{sub.userName}</span>
                      </div>
                      <button 
                        onClick={(e) => handleLike(sub.id, e)} 
                        disabled={(sub.year || 2025) === 2025}
                        aria-label={(sub.year || 2025) === 2025 ? '투표 종료' : '좋아요'}
                        className={`flex items-center gap-1 px-3 py-1.5 rounded-full backdrop-blur-md border transition-all 
                          ${isLikedByUser(sub.id) ? 'bg-brand/20 border-brand text-brand shadow-[0_0_10px_brand]' : 'bg-black/40 border-white/20 text-white hover:bg-brand'}`}>
                        <HeartIcon size={12} fill={isLikedByUser(sub.id) ? "currentColor" : "none"} />
                        <span className="text-[10px] font-black tabular-nums">{sub.likes}</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </main>
          </>
        ) : (
          <div className="flex-grow flex flex-col items-center justify-center p-12 text-center">
             <div className="p-12 rounded-[3rem] border border-white/5 bg-white/[0.02] backdrop-blur-3xl">
                <Camera size={64} className="text-gray-700 mx-auto mb-8 opacity-20" />
                <h3 className="text-2xl font-black text-white uppercase tracking-tighter italic mb-4">{galleryYear === 2025 && !legacyAvailable ? '2025년 사진 연결 필요' : '아직 제출된 작품이 없습니다'}</h3>
                <p className="text-gray-500 text-sm max-w-sm leading-relaxed font-medium">{galleryYear === 2025 && !legacyAvailable ? '기존 Vercel Blob 저장소에 연결하면 퓰리처상 사진을 불러올 수 있습니다.' : '바보이반 최고의 순간을 담은 사진을 가장 먼저 올려보세요!'}</p>
             </div>
          </div>
        )}
      </div>
    );
  };
  
  const PortalScreen: React.FC<{ onNavigate: (view: ViewState | string, label: string, externalUrl?: string) => void }> = ({ onNavigate }) => {
    const menuItems = [
      { id: 'intro', label: '2026 바보이반 송년회', sub: '송년회 안내', icon: Info, color: 'brand' },
      { id: 'pulitzer', label: '바보이반 갤러리', sub: '사진 갤러리', icon: Camera, color: 'brand' },
      { id: 'year_archive', label: '올해의 바보이반', sub: '2026 YEARBOOK', icon: Calendar, color: 'brand' },
      { id: 'life_scenario', label: '인생 시나리오', sub: 'Life Simulator · 취업과 이직의 다양한 경로', icon: Zap, color: 'brand' },
      { id: 'org_chart', label: '바보이반 조직도', sub: 'Architecture', icon: LayoutDashboard, color: 'white' },
      { id: 'live_polls', label: '실시간 투표', sub: 'Live Polls', icon: MessageSquare, color: 'brand' },
      { id: 'youth_hub', label: '바보이반 젊음 측정기', sub: 'Youth Arcade', icon: Zap, color: 'brand' },
      { id: 'hall_fame', label: '명예의 전당', sub: 'Hall of Fame', icon: Trophy, color: 'brand' },
    ];
  
    return (
      <div className="fixed inset-0 z-[1500] flex flex-col items-center justify-center overflow-y-auto bg-neutral-950 px-3 py-5 sm:p-6 animate-[fadeIn_1s_ease-out] no-scrollbar">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[150%] h-[150%] bg-[radial-gradient(circle_at_center,rgba(252,110,34,0.05)_0%,transparent_60%)] pointer-events-none" />
        <div className="relative z-10 w-full max-w-5xl py-8 sm:py-12">
          <header className="mb-8 text-center sm:mb-12 md:mb-20">
            <DiamondLogo className="mx-auto mb-6 h-12 w-32 sm:mb-8" />
            <h3 className="text-[clamp(2rem,9vw,3rem)] font-black italic uppercase leading-none tracking-tighter text-white sm:text-6xl md:text-8xl">babanbam <span className="text-brand">HUB</span></h3>
          </header>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-8">
            {menuItems.map((item, i) => (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id as ViewState, item.label)}
                className="group relative flex min-h-28 items-center overflow-hidden rounded-3xl border border-white/10 bg-white/[0.03] p-5 text-left transition-all duration-700 hover:border-brand/50 hover:bg-brand/5 sm:rounded-[2rem] sm:p-6 md:min-h-0 md:rounded-[3rem] md:p-10 animate-[fadeInUp_0.8s_ease-out_forwards] opacity-0 disabled:cursor-not-allowed"
                style={{ animationDelay: `${0.1 + i * 0.1}s` }}
              >
                <div className="absolute top-0 right-0 p-8 opacity-[0.03] group-hover:opacity-[0.1] transition-opacity"><item.icon size={150} /></div>
                <div className="relative z-10 flex flex-col">
                  <div className={`mb-3 md:mb-6 p-3 md:p-4 rounded-2xl w-fit ${item.color === 'brand' ? 'bg-brand text-white' : 'bg-white/10 text-white'}`}><item.icon size={24} /></div>
                  <span className="mb-2 text-[8px] font-black uppercase tracking-[0.3em] text-white/40 sm:text-[10px] sm:tracking-[0.4em]">{item.sub}</span>
                  <span className="min-w-0 break-keep text-lg font-black uppercase leading-tight tracking-tighter text-white transition-colors group-hover:text-brand sm:text-2xl md:text-4xl">{item.label}</span>
                </div>
                {item.id === 'life_scenario' && <span className="relative ml-4 hidden max-w-xs text-sm leading-6 text-gray-400 lg:block">취업 준비부터 이직까지, 매번 달라지는 기회와 선택으로 나만의 인생을 살아보세요.</span>}
                <div className="ml-auto hidden md:block opacity-0 group-hover:opacity-100 transform translate-x-4 group-hover:translate-x-0 transition-all"><ArrowRight size={32} className="text-brand" /></div>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  };
  
  const OrgNode: React.FC<{ character: any, label?: string, delay?: number, size?: 'sm' | 'lg', badge?: string, isFlipped?: boolean, avatarUrl?: string }> = ({ character, label, delay = 0, size = 'sm', badge, isFlipped = false, avatarUrl }) => {
    const [avatarFailed, setAvatarFailed] = useState(false);
    useEffect(() => { setAvatarFailed(false); }, [avatarUrl]);
  
    const getV2Path = (url: string) => {
      const urlWithoutQuery = url.split('?')[0];
      const pathParts = urlWithoutQuery.split('.');
      const ext = pathParts.pop();
      const base = pathParts.join('.');
      return `${base}_v2.${ext}`;
    };
  
    const [backSrc, setBackSrc] = useState(`${getV2Path(character.orgImageUrl)}?v=${character.id}`);
    const [backRetryIdx, setBackRetryIdx] = useState(0);
  
    const handleBackImgError = () => {
      const originalV2 = getV2Path(character.orgImageUrl);
      if (backRetryIdx < EXTENSIONS.length) {
        const basePath = originalV2.replace(/\.[^/.]+$/, "");
        setBackSrc(`${basePath}${EXTENSIONS[backRetryIdx]}?id=${character.id}&v2r=${backRetryIdx}`);
        setBackRetryIdx(prev => prev + 1);
      } else if (backRetryIdx === EXTENSIONS.length) {
        setBackSrc(avatarUrl || SAMPLE_IMAGE);
        setBackRetryIdx(prev => prev + 1);
      }
    };
  
    const baseClasses = "relative mb-4 aspect-[3/4] transform-style-3d transition-all duration-1000"; // Reduced mb
    const sizeClasses = size === 'lg' 
      ? "w-full max-w-[200px] sm:max-w-[250px] md:max-w-[300px] lg:max-w-[380px]" // Larger for 'lg' size, though not used for Hokage anymore
      // Reduced max-width values for 'sm' size to make images consistently smaller
      : "w-full max-w-[100px] sm:max-w-[120px] md:max-w-[140px] lg:max-w-[160px]"; 
  
    return (
      <div className={`flex flex-col items-center group perspective-[2000px] ${isFlipped ? 'animate-[fadeInUp_0.8s_ease-out_forwards] opacity-0' : ''}`}
        style={isFlipped ? { animationDelay: `${delay}s` } : undefined}>
        {badge && <div className="mb-2 md:mb-4 animate-pulse"><span className="text-xl md:text-5xl font-black text-brand drop-shadow-2xl italic tracking-widest">{badge}</span></div>} {/* Reduced badge font size and mb */}
        
        <div className={`${baseClasses} ${sizeClasses} ${isFlipped ? 'rotate-y-180' : ''}`}>
          
          <div className="absolute inset-0 w-full h-full backface-hidden rounded-[1rem] md:rounded-[2rem] border-2 border-white/10 overflow-hidden group-hover:border-brand transition-all duration-700 bg-neutral-900 shadow-2xl"> {/* Reduced border radius */}
            {avatarUrl && !avatarFailed
              ? <img src={avatarUrl} alt={character.name} className="h-full w-full object-cover" onError={() => setAvatarFailed(true)} />
              : <div className="flex h-full w-full items-center justify-center bg-neutral-800 text-3xl font-black text-brand">{Array.from(character.name).slice(0, 3).join('')}</div>}
          </div>
  
          {/* BACK SIDE (V2 mode) - Removed V2 badge and brand filter */}
          <div className={`absolute inset-0 w-full h-full backface-hidden rotate-y-180 rounded-[1rem] md:rounded-[2rem] border-2 overflow-hidden bg-neutral-900 transition-all duration-700 
            ${isFlipped ? 'border-white/10 shadow-2xl' : 'border-brand shadow-[0_0_50px_rgba(252,110,34,0.3)]'}`}> {/* Conditional styling for V2 */}
            {isFlipped && <img src={backSrc} alt={`${character.name} V2`} className="w-full h-full object-contain" onError={handleBackImgError} />}
            {/* V2 badge and brand filter removed for flipped state */}
          </div>
  
        </div>
  
        <p className={`${size === 'lg' ? 'text-lg md:text-3xl' : 'text-md md:text-xl'} font-black text-white uppercase tracking-tighter mb-1 group-hover:text-brand transition-colors text-center`}>{character.name}</p> {/* Reduced font size and mb */}
        {/* Adjusted font size and padding for label, and added whitespace-nowrap */}
        {label && <p className="text-[8px] md:text-[10px] font-extrabold text-white uppercase tracking-widest bg-white/5 px-1.5 md:px-2 py-0.5 md:py-1 rounded-lg border border-white/10 group-hover:bg-brand transition-colors whitespace-nowrap text-center">{label}</p>}
      </div>
    );
  };
  
  const OrgSection: React.FC<{ title: string, icon: any, members: any[], delayStart: number, isFlipped?: boolean, avatars: Record<string, string> }> = ({ title, icon: Icon, members, delayStart, isFlipped = false, avatars }) => (
    // Increased vertical padding (pt/pb) for OrgSection to create space for the title badge.
    // The px-4 md:px-6 is kept for horizontal padding.
    <div className="relative flex flex-col items-center py-10 md:py-14 px-4 md:px-6 rounded-[1.5rem] md:rounded-[2.5rem] bg-white/[0.03] border border-white/5 backdrop-blur-3xl group/section hover:bg-white/[0.06] transition-all shadow-inner">
      {/* Adjusted -top- value to sit higher relative to the increased parent padding.
          Adjusted horizontal padding (px) and font size for the title container */}
      <div className="absolute -top-6 md:-top-8 left-1/2 -translate-x-1/2 p-2 md:p-4 px-6 md:px-10 border border-brand/30 rounded-[1rem] md:rounded-[1.5rem] bg-neutral-900 flex items-center gap-2 z-20 group-hover/section:scale-105 transition-transform shadow-2xl">
        <Icon size={20} className="text-brand animate-pulse" />
        <span className="text-[10px] md:text-[14px] font-black text-white uppercase tracking-widest whitespace-nowrap">{title}</span>
      </div>
      <div className="flex flex-col gap-y-4 md:gap-y-8 w-full mt-4"> {/* mt-4 is applied relative to the parent's padding-top, providing spacing below the badge. */}
        {members.map((member, i) => (
          <OrgNode key={`org-${member.id}`} character={member} label={member.role} delay={delayStart + 0.3 + (i * 0.3)} isFlipped={isFlipped} avatarUrl={avatars[member.name]} />
        ))}
      </div>
    </div>
  );
  
  export default function App() { // Changed to export default function App()
    const [view, setView] = useState<ViewState>('portal');
    const [session, setSession] = useState<Session | null>(null);
    useEffect(() => {
      if (!session?.user.id) return;
      const key = 'babanbam-visit-' + session.user.id;
      let visit = sessionStorage.getItem(key);
      if (!visit) {
        visit = crypto.randomUUID();
        sessionStorage.setItem(key, visit);
      }
      void fetch('/api/activity', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token },
        body: JSON.stringify({ session: visit }),
      }).catch(() => {});
    }, [session?.user.id, session?.access_token]);
    const [currentMember, setCurrentMember] = useState<{ role: string; status: string; display_name: string; avatar_url?: string | null } | null>(null);
    const [authOpen, setAuthOpen] = useState(false);
    const [avatars, setAvatars] = useState<Record<string, string>>({});
    const [isOrgFlipped, setIsOrgFlipped] = useState(false);

    useEffect(() => {
      if (!supabase) return;
      supabase.auth.getSession().then(({ data }) => setSession(data.session));
      const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => setSession(nextSession));
      return () => listener.subscription.unsubscribe();
    }, []);

    useEffect(() => {
      if (!supabase || !session) { setCurrentMember(null); return; }
      let cancelled = false;
      supabase.from('profiles').select('role, status, display_name, avatar_url').eq('id', session.user.id).maybeSingle()
        .then(({ data }) => { if (!cancelled) setCurrentMember(data); });
      return () => { cancelled = true; };
    }, [session?.user.id]);

    useEffect(() => {
      if (!session) { setAvatars({}); return; }
      if (view !== 'org_chart') return;
      const controller = new AbortController();
      const ownName = session.user.user_metadata?.display_name || currentMember?.display_name;
      const ownPhoto = session.user.user_metadata?.avatar_url;
      const own = ownName && ownPhoto ? { [ownName.trim()]: ownPhoto } : {};
      setAvatars(previous => ({ ...previous, ...own }));
      fetch('/api/avatars', { signal: controller.signal, cache: 'no-store',
        headers: { Authorization: 'Bearer ' + session.access_token } })
        .then(response => response.ok ? response.json() : {})
        .then(data => { if (!controller.signal.aborted) setAvatars({ ...data, ...own }); })
        .catch(() => {});
      return () => controller.abort();
    }, [view, session?.access_token, session?.user.user_metadata?.avatar_url, session?.user.user_metadata?.display_name, currentMember?.display_name]);
  
    const handleNavigate = (target: ViewState | string, label: string, externalUrl?: string) => {
      if (target === 'showcase') return;
      if (externalUrl) {
        window.location.href = externalUrl;
        return;
      }
      setView(target as ViewState);
    };
  
    return (
      <>
        {authOpen && <AuthModal onClose={() => setAuthOpen(false)} />}
        {!isSupabaseConfigured && view === 'portal' && <div role="status" className="fixed bottom-3 left-1/2 z-[4000] w-[calc(100%-1.5rem)] max-w-lg -translate-x-1/2 rounded-xl border border-orange-400/30 bg-neutral-900 px-4 py-3 text-xs leading-5 text-orange-200 shadow-xl sm:bottom-4 sm:text-sm">Supabase 환경 변수 설정이 필요합니다. .env.local 설정 후 개발 서버를 다시 시작하세요.</div>}
        {view === 'portal' && <div className="fixed right-2 top-2 z-[3000] flex max-w-[calc(100vw-1rem)] items-center gap-2 rounded-full border border-white/10 bg-black/80 px-3 py-2 text-white sm:right-4 sm:top-4 sm:gap-3 sm:px-4">
          {session ? <button onClick={() => setView('my_profile')} className="max-w-40 truncate text-xs font-bold text-orange-300">{session.user.user_metadata?.display_name || currentMember?.display_name || session.user.email?.split('@')[0] || '회원'}</button> : <button onClick={() => setAuthOpen(true)} className="text-xs font-bold">로그인 / 가입</button>}
        </div>}
        {view === 'portal' && <PortalScreen onNavigate={handleNavigate} />}
        {view === 'year_archive' && <React.Suspense fallback={<main className="min-h-screen grid place-items-center bg-neutral-950 text-white">앨범 불러오는 중…</main>}><YearArchive onBack={() => setView('portal')} /></React.Suspense>}
        {view === 'life_scenario' && <React.Suspense fallback={<main className="min-h-screen grid place-items-center bg-neutral-950 text-white">인생 시나리오 준비 중…</main>}><LifeScenario onBack={() => setView('portal')} memberName={session ? currentMember?.display_name || session.user.user_metadata?.display_name || '회원' : null} avatarUrl={currentMember?.avatar_url || session?.user.user_metadata?.avatar_url || null} token={session?.access_token || null} onLogin={() => setAuthOpen(true)} /></React.Suspense>}
        {view === 'my_profile' && session && <MyProfilePage session={session} fallbackName={currentMember?.display_name} onBack={() => setView('portal')} onAdmin={currentMember?.role === 'admin' && currentMember.status === 'approved' ? () => setView('members_admin') : undefined} />}
        {view === 'intro' && <IntroPage onBack={() => setView('portal')} />}
        {view === 'pulitzer' && (session && currentMember?.status === 'approved' ? <PulitzerAwardPage onBack={() => setView('portal')} session={session} /> : <div className="min-h-screen bg-neutral-950 flex flex-col items-center justify-center gap-5 text-white"><p>{session ? '회원 승인 후 사진 공모전에 참여할 수 있습니다.' : '사진 공모전에 참여하려면 로그인해 주세요.'}</p>{!session && <button onClick={() => { setView('portal'); setAuthOpen(true); }} className="rounded-xl bg-brand px-6 py-3 font-bold">로그인하기</button>}<button onClick={() => setView('portal')} className="text-sm text-gray-400">돌아가기</button></div>)}
        {view === 'members_admin' && session && currentMember?.role === 'admin' && currentMember.status === 'approved' && <MemberAdminPage session={session} onBack={() => setView('portal')} />}
        {view === 'live_polls' && (session && currentMember?.status === 'approved'
          ? <React.Suspense fallback={<div className="min-h-screen bg-neutral-950 p-8 text-white">투표 페이지 불러오는 중…</div>}><LivePolls session={session} onBack={() => setView('portal')} /></React.Suspense>
          : <div className="min-h-screen bg-neutral-950 flex flex-col items-center justify-center gap-5 text-white"><p>승인된 회원으로 로그인해 주세요.</p><button onClick={() => { setView('portal'); if (!session) setAuthOpen(true); }} className="rounded-xl bg-brand px-5 py-3">허브로 돌아가기</button></div>)}
        {view === 'dodge_game' && (session && currentMember?.status === 'approved'
          ? <React.Suspense fallback={<div className="min-h-screen bg-neutral-950 p-8 text-white">게임 불러오는 중…</div>}>
              <DodgeGame token={session.access_token} onBack={() => setView('youth_hub')} />
            </React.Suspense>
          : <div className="min-h-screen bg-neutral-950 flex flex-col items-center justify-center gap-5 text-white"><p>승인된 회원으로 로그인해 주세요.</p><button onClick={() => { setView('portal'); if (!session) setAuthOpen(true); }} className="rounded-xl bg-brand px-5 py-3">허브로 돌아가기</button></div>)}
  
        {(['youth_hub', 'reaction_game', 'hall_fame'] as ViewState[]).includes(view) && (session && currentMember?.status === 'approved'
          ? <React.Suspense fallback={<div className="min-h-screen bg-neutral-950 p-8 text-white">페이지 불러오는 중…</div>}>
              {view === 'youth_hub' && <YouthHub onBack={() => setView('portal')} onDodge={() => setView('dodge_game')} onReaction={() => setView('reaction_game')} />}
              {view === 'reaction_game' && <ReactionGame token={session.access_token} onBack={() => setView('youth_hub')} />}
              {view === 'hall_fame' && <HallOfFame token={session.access_token} onBack={() => setView('portal')} />}
            </React.Suspense>
          : <div className="min-h-screen bg-neutral-950 flex flex-col items-center justify-center gap-5 text-white"><p>승인된 회원으로 로그인해 주세요.</p><button onClick={() => { setView('portal'); if (!session) setAuthOpen(true); }} className="rounded-xl bg-brand px-5 py-3 font-bold">허브로 돌아가기</button></div>)}
        {view === 'org_chart' && (
      <div className="min-h-screen bg-neutral-950 text-white flex flex-col items-center py-8 sm:py-10 md:py-20 px-3 sm:px-4 animate-[fadeIn_1s] overflow-x-hidden">
            <button onClick={() => setView('portal')} className="fixed top-4 right-4 md:top-8 md:right-8 z-[100] p-3 bg-white/5 border border-white/10 rounded-full hover:bg-brand transition-all shadow-xl"><Home size={20} /></button>
            
            <div className="fixed top-4 left-4 md:top-8 md:left-8 z-[100] flex flex-col items-start gap-2">
               <button 
                 onClick={() => setIsOrgFlipped(!isOrgFlipped)} 
                 className={`group flex items-center gap-2 px-4 py-2 rounded-xl border transition-all shadow-xl ${isOrgFlipped ? 'bg-brand text-white border-brand scale-105' : 'bg-white/5 border-white/10 hover:border-brand/50'}`}
               >
                 <Zap size={16} className={isOrgFlipped ? 'animate-bounce' : ''} />
                 <div className="flex flex-col items-start">
                    <span className="text-[8px] font-black uppercase tracking-widest leading-none mb-0.5">Architecture</span>
                    <span className="text-xs font-black uppercase italic tracking-tighter">{isOrgFlipped ? 'V2 - SPECIAL MODE' : 'V1 - STANDARD'}</span>
                 </div>
               </button>
            </div>
  
            <header className="mb-12 text-center sm:mb-16 md:mb-24">
              <DiamondLogo className="w-32 h-12 mx-auto mb-8" />
              <h2 className="text-4xl md:text-7xl font-black uppercase tracking-tighter italic mb-4 leading-none">바보이반</h2>
              <p className="text-[10px] md:text-[14px] font-mono tracking-[0.4em] text-brand uppercase font-black">Organization Chart</p>
            </header>
            
            <div className="w-full flex flex-col items-center max-w-[1400px] mx-auto">
              <div className="mb-16 md:mb-24 relative">
                 {/* Hokage OrgNode now explicitly set to size="sm", which will use the newly adjusted smaller sizeClasses */}
                 <OrgNode character={CHARACTERS.find(c => c.id === '13') || CHARACTERS[0]} label="중앙 관리 본부" delay={0.2} size="sm" badge="호카게" isFlipped={isOrgFlipped} avatarUrl={avatars[(CHARACTERS.find(c => c.id === '13') || CHARACTERS[0]).name]} />
              </div>
              {/* V2 (flipped) mode will now use the same multi-column grid as V1. */}
              <div className="grid w-full grid-cols-1 gap-x-3 gap-y-10 min-[480px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 sm:gap-y-8">
                <OrgSection title="경영지원" icon={Building2} members={CHARACTERS.filter(c => ['10', '7', '14', '12'].includes(c.id))} delayStart={0.6} isFlipped={isOrgFlipped} avatars={avatars} />
                <OrgSection title="재무관리" icon={PieChart} members={CHARACTERS.filter(c => ['5'].includes(c.id))} delayStart={0.8} isFlipped={isOrgFlipped} avatars={avatars} />
                <OrgSection title="법무준법" icon={ShieldCheck} members={CHARACTERS.filter(c => ['2', '6'].includes(c.id))} delayStart={1.0} isFlipped={isOrgFlipped} avatars={avatars} />
                <OrgSection title="글로벌마케팅" icon={Rocket} members={CHARACTERS.filter(c => ['3', '8'].includes(c.id))} delayStart={1.2} isFlipped={isOrgFlipped} avatars={avatars} />
                <OrgSection title="생활문화" icon={Heart} members={CHARACTERS.filter(c => ['4', '9'].includes(c.id))} delayStart={1.4} isFlipped={isOrgFlipped} avatars={avatars} />
                <OrgSection title="사업전략" icon={Briefcase} members={CHARACTERS.filter(c => ['1', '11'].includes(c.id))} delayStart={1.6} isFlipped={isOrgFlipped} avatars={avatars} />
              </div>
            </div>
            <button onClick={() => setView('portal')} className="mt-16 group flex items-center gap-4 px-6 py-3 bg-brand text-white font-black text-md rounded-xl hover:bg-white hover:text-brand transition-all shadow-xl"><RefreshCw size={20} />Return to Portal</button>
          </div>
        )}
  
      </>
    );
  }
