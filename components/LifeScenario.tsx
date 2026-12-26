import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, GraduationCap, Heart, RotateCcw, Shield, Sparkles, Wallet } from 'lucide-react';
import DiamondLogo from './DiamondLogo';

type Area = '양천구' | '구로구' | '강서구';
type Stats = { cash: number; health: number; friends: number; nerve: number };
type Choice = { title: string; line: string; delta: Partial<Stats> };
type Chapter = { age: number; title: string; tag: string; story: string; choices: Choice[] };
type SavedRun = { id: string; player_name: string; birth_year: number; area: Area; ending: string; stats: Stats; choices: string[]; created_at: string };

const schools = {
  양천구: { elementary: ['목동초등학교', '신목초등학교', '양화초등학교'], middle: ['목운중학교', '신목중학교', '목일중학교'], high: ['양정고등학교', '목동고등학교', '강서고등학교'] },
  구로구: { elementary: ['구로초등학교', '고척초등학교', '신도림초등학교'], middle: ['구로중학교', '고척중학교', '신도림중학교'], high: ['구로고등학교', '신도림고등학교', '오류고등학교'] },
  강서구: { elementary: ['등촌초등학교', '가양초등학교', '우장초등학교'], middle: ['등명중학교', '등촌중학교', '화곡중학교'], high: ['등촌고등학교', '화곡고등학교', '명덕고등학교'] },
};

const chapters: Chapter[] = [
  { age: 8, title: '첫 등교, 첫 눈치', tag: '초등학교 입학', story: '새 책가방은 빳빳하고, 급식 줄은 생각보다 길다. 쉬는 시간 10분 안에 친구도 사귀고 운동장도 한 바퀴 돌 수 있을까?', choices: [
    { title: '먼저 인사하고 공 차기', line: '“너 축구 잘해?” 그 말 한마디로 반 친구 셋이 생겼다.', delta: { friends: 2, health: 1 } },
    { title: '준비물을 빌려주고 친해지기', line: '풀을 빌려줬더니 다음 날 색종이 한 뭉치가 돌아왔다.', delta: { friends: 1, nerve: 1 } },
    { title: '급식 메뉴를 외워 인기 얻기', line: '오늘의 돈가스 정보를 가장 먼저 전하는 급식 레이더가 됐다.', delta: { nerve: 2, friends: 1 } },
  ] },
  { age: 14, title: '중학생의 자존심', tag: '중학교 졸업', story: '키는 크는 것 같은데 교복 바지는 그대로다. 시험 기간에 친구가 PC방 단체전을 제안했다. 우정과 내일의 나, 둘 다 챙길 방법은?', choices: [
    { title: '한 판만 하고 같이 귀가', line: '한 판이 세 판이 됐지만, 집에 가는 길에 수학 공식을 서로 물었다.', delta: { friends: 2, health: -1 } },
    { title: '도서관에서 공부하고 간식 쏘기', line: '성적표는 무난했고, 친구들은 네 간식 취향을 완벽히 알게 됐다.', delta: { cash: -1, nerve: 2, friends: 1 } },
    { title: '동아리 공연에 올인', line: '실수로 박자를 놓쳤지만 박수는 제일 크게 받았다.', delta: { health: 1, nerve: 2, friends: 1 } },
  ] },
  { age: 17, title: '고3, 시간은 상대평가', tag: '고등학교 졸업', story: '모의고사 성적표가 나왔다. 담임은 현실적인 선택을 권하고, 친구는 “일단 원서는 질러보자”고 한다.', choices: [
    { title: '정시까지 정공법으로 간다', line: '계획표를 세웠다. 첫날부터 색깔 펜을 고르는 데 한 시간이 들었다.', delta: { nerve: 2, health: -1 } },
    { title: '내가 좋아하는 분야를 찾아본다', line: '관심 학과를 찾았고, 진로 설명회에서 질문을 세 개나 했다.', delta: { nerve: 2, friends: 1 } },
    { title: '친구들과 서로 면접 연습', line: '“자기소개 해보세요”를 백 번 들은 뒤, 친구 이름을 자기소개에 넣을 뻔했다.', delta: { friends: 2, nerve: 1 } },
  ] },
  { age: 20, title: '대학 새내기, 자유의 무게', tag: '국내 대학 입학', story: '합격 알림이 도착했다. 통학 시간, 전공, 동아리와 축제까지 전부 처음이다. 첫 학기 계획을 골라보자.', choices: [
    { title: '중앙대에서 전공과 동아리 둘 다', line: '수업 끝나면 동아리방. 집에 가는 막차 시간도 외웠다.', delta: { friends: 2, health: -1, nerve: 1 } },
    { title: '숭실대에서 실속 있게 학점 관리', line: '공강을 잘 쓰는 법을 익혔다. 카페 사장님도 이제 너를 안다.', delta: { cash: 1, nerve: 2 } },
    { title: '홍익대에서 하고 싶은 것에 몰입', line: '과제와 전시, 공연을 오가다 보니 새벽이 낮처럼 익숙해졌다.', delta: { friends: 1, health: -1, nerve: 2 } },
  ] },
  { age: 22, title: '입영 통지서가 도착했다', tag: '군 복무', story: '친구 단체방이 갑자기 진지해졌다. “다녀오면 같이 여행 가자.” 국방의 의무를 마치고 복학하는 미래의 나에게 한마디를 남긴다면?', choices: [
    { title: '규칙적으로 운동하며 버티기', line: '체력은 붙고, 군대리아 먹는 속도도 기록을 세웠다.', delta: { health: 3, nerve: 1 } },
    { title: '책과 자격증으로 시간을 채우기', line: '휴가 때마다 책을 들고 나왔고, 친구들은 네 가방이 더 무겁다고 했다.', delta: { nerve: 3, health: -1 } },
    { title: '동기들과 끈끈한 팀워크 만들기', line: '전역 후에도 연락하는 동기들이 생겼다. 단체사진 포즈는 아직 어색하다.', delta: { friends: 3, nerve: 1 } },
  ] },
  { age: 25, title: '첫 월급, 첫 회식', tag: '첫 직장', story: '통장에 첫 월급이 찍혔다. 기쁨도 잠시, 월세와 교통비가 빠져나가며 숫자가 빠르게 작아진다.', choices: [
    { title: '월급날 자동 저축부터', line: '저축은 성공. 월말엔 냉장고 속 소스 조합의 달인이 됐다.', delta: { cash: 3, health: -1, nerve: 1 } },
    { title: '동료들 밥 한 번 크게 사기', line: '“다음엔 우리가 살게.” 그 말이 예상보다 오래 기억에 남았다.', delta: { cash: -2, friends: 3 } },
    { title: '퇴근 후 내 기술에 투자하기', line: '강의는 결제했고, 첫 주말은 로그인 비밀번호 찾다가 끝났다.', delta: { cash: -1, nerve: 3 } },
  ] },
  { age: 30, title: '서른의 갈림길', tag: '인생 리셋 버튼?', story: '일과 생활이 익숙해진 어느 날, 예전에 하고 싶었던 일을 다시 보게 됐다. 안정과 설렘 사이에서 골라야 한다.', choices: [
    { title: '작게 시작해서 꾸준히 해보기', line: '퇴근 후 한 시간. 생각보다 오래 가는 습관이 됐다.', delta: { health: 1, nerve: 3, cash: -1 } },
    { title: '가까운 사람과 먼저 상의하기', line: '혼자 끙끙대던 고민이 대화 한 번으로 계획이 됐다.', delta: { friends: 3, nerve: 1 } },
    { title: '일단 여행부터 예약하기', line: '돌아오면 생각하자고 했다. 돌아온 뒤에도 기분은 조금 가벼웠다.', delta: { cash: -2, health: 2, friends: 1 } },
  ] },
  { age: 36, title: '2026년, 바보이반 합류', tag: '바보이반', story: '어릴 적부터 이어진 이야기가 여기까지 왔다. 단체방은 시끌시끌하고, 모임 날짜는 늘 투표로 정한다. 올해 어떤 멤버로 기억될까?', choices: [
    { title: '모임을 먼저 제안하는 추진위원', line: '장소 예약부터 사진 공유까지 착착. 단체방 공지 담당이 되었다.', delta: { friends: 3, nerve: 2, cash: -1 } },
    { title: '조용히 챙기는 의리 담당', line: '늦게 온 친구 자리도 챙겼다. 아무도 말 안 했지만 다들 알았다.', delta: { friends: 3, health: 1 } },
    { title: '게임과 투표에 진심인 전략가', line: '모든 게임 순위표에 이름을 올렸다. 회의 안건에도 점수판을 만들 뻔했다.', delta: { nerve: 3, friends: 1 } },
  ] },
];

const clampStat = (value: number) => Math.max(0, Math.min(10, value));
const initialStats: Stats = { cash: 4, health: 6, friends: 3, nerve: 3 };

export default function LifeScenario({ onBack, memberName, avatarUrl, token, onLogin }: { onBack: () => void; memberName: string | null; avatarUrl: string | null; token: string | null; onLogin: () => void }) {
  const [started, setStarted] = useState(false);
  const [area, setArea] = useState<Area>('양천구');
  const [birthYear, setBirthYear] = useState<1996 | 1997>(1996);
  const [step, setStep] = useState(0);
  const [stats, setStats] = useState<Stats>(initialStats);
  const [history, setHistory] = useState<string[]>([]);
  const [lastLine, setLastLine] = useState('');
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [runs, setRuns] = useState<SavedRun[]>([]);
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const runId = useRef('');
  const savedRunId = useRef('');
  const schoolSet = schools[area];
  const schoolIndex = ((birthYear - 1988) % 3 + 3) % 3;
  const currentAge = 2026 - birthYear;
  const schoolForStep = step === 0 ? schoolSet.elementary[schoolIndex] : step === 1 ? schoolSet.middle[schoolIndex] : step === 2 ? schoolSet.high[schoolIndex] : '';
  const chapter = chapters[step];
  const displayAge = step === chapters.length - 1 ? currentAge : chapter?.age;
  const ending = useMemo(() => {
    const entries = Object.entries(stats) as [keyof Stats, number][];
    const highest = entries.sort((a, b) => b[1] - a[1])[0][0];
    const titles: Record<keyof Stats, [string, string]> = {
      friends: ['바보이반 인간 비타민', '통장 잔고보다 모임 단톡방이 든든한 인생. 네가 오면 다들 한 명씩 더 웃는다.'],
      cash: ['야무진 인생 설계자', '큰 한 방보다 작은 선택을 쌓았다. 모임 장소 예약 때도 예산부터 보는 타입.'],
      health: ['꾸준함의 살아있는 증거', '힘든 날에도 다시 일어나는 사람. 친구들이 네 체력 비결을 물어보지만 사실은 낮잠이다.'],
      nerve: ['인생 주인공 모드', '기회가 보이면 일단 해보는 사람. 성공담보다 웃긴 비하인드가 더 많다.'],
    };
    return titles[highest];
  }, [stats]);

  useEffect(() => {
    if (!token) return;
    let active = true;
    void fetch('/api/life', { headers: { Authorization: `Bearer ${token}` }, cache: 'no-store' })
      .then(async response => {
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || '결과 기록을 불러오지 못했습니다.');
        if (active) setRuns(result.runs || []);
      })
      .catch(error => { if (active) { setSaveError(error instanceof Error ? error.message : '기록을 불러오지 못했습니다.'); setSaveStatus('error'); } });
    return () => { active = false; };
  }, [token]);

  useEffect(() => {
    if (!token || !memberName || !started || step !== chapters.length || !runId.current || savedRunId.current === runId.current) return;
    const id = runId.current;
    savedRunId.current = id;
    setSaveStatus('saving');
    void fetch('/api/life', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ birthYear, area, ending: ending[0], stats, choices: history }),
    }).then(async response => {
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || '결과를 저장하지 못했습니다.');
      setRuns(previous => [result.run, ...previous.filter(run => run.id !== result.run.id)]);
      setSaveStatus('saved');
    }).catch(error => {
      setSaveError(error instanceof Error ? error.message : '결과를 저장하지 못했습니다.');
      setSaveStatus('error');
    });
  }, [token, memberName, started, step, birthYear, area, ending, stats, history]);

  const choose = (choice: Choice) => {
    setStats(previous => ({
      cash: clampStat(previous.cash + (choice.delta.cash || 0)),
      health: clampStat(previous.health + (choice.delta.health || 0)),
      friends: clampStat(previous.friends + (choice.delta.friends || 0)),
      nerve: clampStat(previous.nerve + (choice.delta.nerve || 0)),
    }));
    setHistory(previous => [...previous, choice.title]);
    setLastLine(choice.line);
    setStep(previous => previous + 1);
  };
  const begin = () => {
    setBirthYear(Math.random() < 0.5 ? 1996 : 1997);
    setArea((['양천구', '구로구', '강서구'] as const)[Math.floor(Math.random() * 3)]);
    setStarted(true); setStep(0); setStats(initialStats); setHistory([]); setLastLine(''); setSaveStatus('idle'); setSaveError('');
    runId.current = crypto.randomUUID();
  };
  const restart = () => { setStarted(false); setStep(0); setStats(initialStats); setHistory([]); setLastLine(''); setSaveStatus('idle'); };

  return <main className="min-h-screen bg-[#080808] px-4 py-6 text-white sm:px-8 sm:py-10">
    <div className="mx-auto max-w-5xl">
      <button onClick={onBack} className="text-sm font-bold text-gray-400 hover:text-white">← 허브로 돌아가기</button>
      <header className="mb-8 mt-8 flex flex-col items-center text-center">
        <DiamondLogo className="mb-6 h-12 w-32" />
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/10 px-4 py-2 text-xs font-bold text-brand"><Sparkles size={15} /> BABANBAM LIFE SIMULATOR</div>
        <h1 className="text-4xl font-black italic tracking-tight sm:text-6xl">인생 <span className="text-brand">시나리오</span></h1>
      </header>

      {!memberName || !token ? <section className="mx-auto max-w-md rounded-[2rem] border border-white/10 bg-white/[0.035] p-8 text-center"><p className="text-lg font-black">회원 로그인 후 시작할 수 있습니다.</p><button onClick={onLogin} className="mt-5 rounded-xl bg-brand px-6 py-3 font-black">로그인 / 가입</button></section> : !started ? <section className="mx-auto max-w-md text-center">
        <div className="relative mx-auto grid aspect-[4/4.5] max-h-[420px] place-items-center overflow-hidden rounded-[2.5rem] border border-brand/25 bg-[radial-gradient(ellipse_at_50%_35%,rgba(252,110,34,0.25),transparent_55%),linear-gradient(150deg,#25211f,#0c0c0c_70%)] shadow-[0_20px_80px_rgba(252,110,34,0.09)]">
          {avatarUrl && !avatarFailed ? <img src={avatarUrl} alt="" onError={() => setAvatarFailed(true)} className="absolute inset-0 h-full w-full object-cover" /> : <><div className="absolute bottom-[-18%] h-[62%] w-[72%] rounded-t-[48%] bg-gradient-to-b from-neutral-600 to-neutral-950" /><div className="absolute top-[20%] h-[35%] w-[35%] rounded-full border border-white/10 bg-gradient-to-br from-neutral-300 via-neutral-500 to-neutral-800 shadow-xl" /></>}
          <div className="absolute inset-x-0 bottom-7 z-10"><div className="text-2xl font-black drop-shadow sm:text-3xl">{memberName}</div></div>
        </div>
        <button onClick={begin} className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-5 py-4 font-black">새 인생 시작 <ArrowRight size={18} /></button>
      </section> : step < chapters.length ? <section className="mx-auto max-w-4xl">
        <div className="mb-4 flex items-center justify-between text-xs font-bold text-gray-500"><span>{String(step + 1).padStart(2, '0')} / {chapters.length} 챕터</span><span>{birthYear + displayAge!}년 · {displayAge}세</span></div>
        <div className="mb-5 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-brand transition-all duration-500" style={{ width: `${(step / chapters.length) * 100}%` }} /></div>
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_260px]">
          <article className="rounded-[2rem] border border-white/10 bg-gradient-to-br from-neutral-900 to-neutral-950 p-5 sm:p-8">
            <div className="mb-5 flex items-center gap-3"><div className="relative h-12 w-12 overflow-hidden rounded-2xl border border-brand/20 bg-gradient-to-br from-neutral-700 to-neutral-950">{avatarUrl && !avatarFailed ? <img src={avatarUrl} alt="" onError={() => setAvatarFailed(true)} className="h-full w-full object-cover" /> : <><span className="absolute left-1/2 top-2 h-4 w-4 -translate-x-1/2 rounded-full bg-neutral-300" /><span className="absolute -bottom-3 left-1/2 h-8 w-8 -translate-x-1/2 rounded-t-full bg-neutral-500" /></>}</div><span className="text-sm font-black">{memberName}</span></div>
            <span className="rounded-full bg-brand/15 px-3 py-1.5 text-xs font-black text-brand">{chapter.tag}</span>
            <h2 className="mt-5 text-3xl font-black leading-tight sm:text-4xl">{chapter.title}</h2>
            {schoolForStep && <p className="mt-3 flex items-center gap-2 text-sm font-bold text-orange-200"><GraduationCap size={17} />{schoolForStep} 입학</p>}
            {step === 3 && <p className="mt-3 flex items-center gap-2 text-sm font-bold text-orange-200"><GraduationCap size={17} />국내 대학 진학 · 전공은 네 선택으로 결정</p>}
            {step === 4 && <p className="mt-3 flex items-center gap-2 text-sm font-bold text-orange-200"><Shield size={17} />입대부터 전역까지 약 18개월의 시간 점프</p>}
            <p className="mt-6 max-w-2xl text-base leading-8 text-gray-300">{chapter.story}</p>
            <div className="mt-8 grid gap-3">
              {chapter.choices.map((choice, index) => <button key={choice.title} onClick={() => choose(choice)} className="group rounded-2xl border border-white/10 bg-white/[0.035] p-4 text-left transition hover:border-brand/50 hover:bg-brand/[0.06] sm:p-5">
                <span className="flex items-center gap-3"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/10 font-mono text-xs font-black text-brand">0{index + 1}</span><strong className="text-base sm:text-lg">{choice.title}</strong><ArrowRight className="ml-auto shrink-0 text-gray-600 transition group-hover:translate-x-1 group-hover:text-brand" size={18} /></span>
                <span className="mt-2 block pl-11 text-xs leading-5 text-gray-500">선택하면 인생 스탯이 달라집니다.</span>
              </button>)}
            </div>
          </article>
          <aside className="h-fit rounded-[1.5rem] border border-white/10 bg-neutral-900/80 p-5">
            <div className="flex items-center justify-between"><h3 className="font-black">인생 현황</h3><span className="text-xs text-gray-500">{currentAge}세 예정</span></div>
            <div className="mt-5 space-y-4">{[[Wallet, '통장', 'cash', 'text-amber-300'], [Heart, '체력', 'health', 'text-rose-300'], [Sparkles, '인연', 'friends', 'text-sky-300'], [Shield, '배짱', 'nerve', 'text-emerald-300']].map(([Icon, label, key, color]) => <div key={String(key)}><div className="mb-1.5 flex items-center justify-between text-xs"><span className={`flex items-center gap-2 font-bold ${String(color)}`}><Icon size={15} />{String(label)}</span><span className="font-mono text-gray-400">{stats[key as keyof Stats]}/10</span></div><div className="h-1.5 overflow-hidden rounded-full bg-white/10"><div className={`h-full rounded-full bg-current ${String(color)} transition-all`} style={{ width: `${stats[key as keyof Stats] * 10}%` }} /></div></div>)}</div>
            {lastLine && <p className="mt-5 rounded-xl border border-brand/15 bg-brand/5 p-3 text-xs leading-5 text-gray-300">{lastLine}</p>}
            <div className="mt-5 border-t border-white/10 pt-4"><p className="mb-2 text-[10px] font-black uppercase tracking-widest text-gray-600">최근 선택</p><p className="line-clamp-3 text-xs leading-5 text-gray-400">{history.slice(-3).join(' → ') || '아직 첫 선택 전'}</p></div>
          </aside>
        </div>
      </section> : <section className="mx-auto max-w-3xl rounded-[2rem] border border-brand/20 bg-gradient-to-br from-brand/10 via-neutral-900 to-neutral-950 p-6 text-center sm:p-10">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-brand/15 text-brand"><Sparkles size={30} /></div>
        <p className="mt-5 text-xs font-black uppercase tracking-[0.3em] text-brand">YOUR 2026 ENDING · {currentAge} YEARS OLD</p>
        <h2 className="mt-3 text-3xl font-black sm:text-5xl">{ending[0]}</h2>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-gray-300">{ending[1]}</p>
        <div className="mx-auto mt-7 grid max-w-lg grid-cols-2 gap-3">{[[Wallet, '통장', stats.cash], [Heart, '체력', stats.health], [Sparkles, '인연', stats.friends], [Shield, '배짱', stats.nerve]].map(([Icon, label, value]) => <div key={String(label)} className="rounded-xl border border-white/10 bg-black/20 p-4"><Icon className="mx-auto mb-2 text-brand" size={18} /><strong className="block text-xl">{String(value)}<small className="ml-1 text-xs text-gray-500">/10</small></strong><span className="text-xs text-gray-500">{String(label)}</span></div>)}</div>
        <div className="mt-7 rounded-xl border border-white/10 bg-black/20 p-4 text-left"><p className="mb-3 text-xs font-black text-gray-400">인생 하이라이트</p><ol className="space-y-2">{history.map((item, index) => <li key={`${index}-${item}`} className="flex gap-3 text-xs text-gray-300"><span className="font-mono text-brand">{String(index + 1).padStart(2, '0')}</span>{item}</li>)}</ol></div>
        <p role="status" className={`mt-4 text-sm ${saveStatus === 'error' ? 'text-rose-300' : 'text-emerald-300'}`}>{saveStatus === 'saving' ? '결과를 기록하고 있습니다…' : saveStatus === 'saved' ? '결과를 기록했습니다.' : saveStatus === 'error' ? saveError || '결과를 저장하지 못했습니다.' : ''}</p>
        <button onClick={restart} className="mt-7 inline-flex items-center gap-2 rounded-xl bg-brand px-6 py-3 font-black"><RotateCcw size={17} /> 다시 살아보기</button>
        <section className="mt-10 text-left">
          <div className="mb-3 flex items-end justify-between"><div><p className="text-[10px] font-black uppercase tracking-[0.25em] text-brand">Babanbam Records</p><h3 className="mt-1 text-xl font-black">회원별 인생 결과</h3></div><span className="text-xs text-gray-500">전체 {runs.length}회</span></div>
          <div className="space-y-2">{runs.map(run => <details key={run.id} className="group rounded-xl border border-white/10 bg-black/20">
            <summary className="flex cursor-pointer list-none flex-wrap items-center gap-2 px-4 py-3 sm:gap-4"><strong className="min-w-20">{run.player_name}</strong><span className="text-xs text-gray-400">{run.birth_year}년생 · {2026 - run.birth_year}세 · {run.area}</span><span className="ml-auto text-sm font-bold text-brand">{run.ending}</span><time className="w-full text-right text-[10px] text-gray-600 sm:w-auto">{new Date(run.created_at).toLocaleDateString('ko-KR')}</time></summary>
            <div className="border-t border-white/10 px-4 py-3"><div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-300"><span>통장 {run.stats.cash}/10</span><span>체력 {run.stats.health}/10</span><span>인연 {run.stats.friends}/10</span><span>배짱 {run.stats.nerve}/10</span></div><ol className="mt-3 grid gap-1 sm:grid-cols-2">{run.choices.map((choice, index) => <li key={`${run.id}-${index}`} className="text-xs text-gray-500"><span className="mr-2 font-mono text-brand">{String(index + 1).padStart(2, '0')}</span>{choice}</li>)}</ol></div>
          </details>)}{!runs.length && saveStatus !== 'error' && <p className="rounded-xl border border-dashed border-white/10 p-4 text-sm text-gray-500">아직 기록이 없습니다. 첫 플레이를 완료하면 여기에 결과가 쌓입니다.</p>}</div>
        </section>
      </section>}
    </div>
  </main>;
}
