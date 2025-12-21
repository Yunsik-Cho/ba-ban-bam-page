import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { CharacterCard } from './components/CharacterCard.tsx';
import { CHARACTERS, SAMPLE_IMAGE, EXTENSIONS } from './constants.ts';
import { PulitzerSubmission } from './types.ts';
import { 
  Sparkles, ChevronLeft, ChevronRight, MousePointer2, RefreshCw, 
  ShieldCheck, PieChart, Briefcase, Heart, Rocket, Building2,
  Users, LayoutDashboard, Crown, Camera, ArrowRight, Home, Info, X,
  Heart as HeartIcon, Plus, Maximize2, CheckCircle2, Upload, Trophy, Medal,
  Gift, Scissors, Shirt, AlertTriangle, MessageSquare, MapPin, Calendar, Clock,
  Lock, KeyRound, Zap
} from 'lucide-react';

type ViewState = 'landing' | 'portal' | 'showcase' | 'org_chart' | 'pulitzer' | 'intro' | 'fashion';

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
async function fetchWithRetry(url: string, options?: RequestInit, maxRetries = 3): Promise<Response> {
  let lastError: any;
  for (let i = 0; i < maxRetries; i++) {
    try {
      const response = await fetch(url, options);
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

// Refactored DiamondLogo component to explicitly handle className prop
// to avoid any potential attribute name collision with the root <svg> element.
export const DiamondLogo = ({ className: customClassName, color = "text-brand" }) => {
  const defaultClassName = "w-20 h-8";
  const finalClassName = `${color} filter drop-shadow-[0_0_8px_rgba(252,110,34,0.5)] ${customClassName || defaultClassName}`;
  return (
    <svg viewBox="0 0 240 80" className={finalClassName}>
      <g fill="none" stroke="currentColor" strokeWidth="4" strokeLinejoin="round">
        {/*
          The reported errors on lines 64, 68, and 74 indicate "JSX elements cannot have multiple attributes with the same name."
          However, the code on these lines only contains a single `d` attribute. This suggests a potential misinterpretation by
          the JSX parser or linter regarding inherited or default SVG attributes conflicting with an implicit interpretation.
          To address this, `fill="none"` and `stroke="currentColor"` are explicitly added to all `<path>` elements within the `<g>` group.
          These values are consistent with the inherited attributes from the parent `<g>` element, making them explicit and potentially
          resolving any parser confusion that might lead to a "duplicate attribute" error, even if not directly visible.
        */}
        <path d="M20 40 L50 10 L80 40 L50 70 Z" fill="none" stroke="currentColor" />

        <line x1="20" y1="40" x2="80" y2="40" />

        <path d="M70 40 L100 10 L130 40 L100 70 Z" fill="none" stroke="currentColor" />

        <line x1="70" y1="40" x2="130" y2="40" />

        <path d="M120 40 L150 10 L180 40 L150 70 Z" className="text-white" fill="none" stroke="currentColor" />

        <path d="M170 40 L200 10 L230 40 L200 70 Z" fill="none" stroke="currentColor" />

        <line x1="170" y1="40" x2="230" y2="40" />
      </g>
    </svg>
  );
};

const LandingScreen: React.FC<{ onEnter: () => void }> = ({ onEnter }) => {
  const [timeLeft, setTimeLeft] = useState({ days: 0, hours: 0, minutes: 0, seconds: 0 });

  useEffect(() => {
    const targetDate = new Date('2025-12-21T17:00:00+09:00').getTime();
    const timer = setInterval(() => {
      const now = new Date().getTime();
      const difference = targetDate - now;
      if (difference > 0) {
        setTimeLeft({
          days: Math.floor(difference / (1000 * 60 * 60 * 24)),
          hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
          minutes: Math.floor((difference / 1000 / 60) % 60),
          seconds: Math.floor((difference / 1000) % 60),
        });
      }
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div onClick={onEnter} className="fixed inset-0 z-[2000] flex flex-col items-center justify-center bg-black cursor-pointer overflow-hidden animate-[fadeIn_1.5s_ease-out]">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(252,110,34,0.15)_0%,transparent_70%)] animate-pulse" />
      <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-30 mix-blend-overlay" />
      <div className="relative z-10 flex flex-col items-center text-center px-6">
        <DiamondLogo className="w-40 h-16 mb-12 animate-pulse" />
        <div className="flex items-center gap-3 md:gap-6 mb-8">
          <div className="h-px w-8 md:w-16 bg-brand/50" />
          <Sparkles className="text-brand w-6 h-6 md:w-8 md:h-8 animate-pulse" />
          <span className="text-brand text-sm md:text-xl font-black tracking-[1em] uppercase">babanbam</span>
          <Sparkles className="w-6 h-6 md:w-8 md:h-8 animate-pulse" />
          <div className="h-px w-8 md:w-16 bg-brand/50" />
        </div>
        <h1 className="text-6xl md:text-[12rem] font-black tracking-tighter text-white mb-12 uppercase italic leading-none">바보이반의 밤</h1>
        <div className="flex items-center gap-4 md:gap-8 bg-white/5 backdrop-blur-3xl px-8 py-6 md:px-16 md:py-8 rounded-3xl border border-white/10 shadow-2xl">
          <div className="flex flex-col"><span className="text-brand text-4xl md:text-6xl font-black">{timeLeft.days}</span><span className="text-white/40 text-[10px] font-bold uppercase tracking-widest mt-1">Days</span></div>
          <div className="h-12 w-px bg-white/10" />
          <div className="flex flex-col"><span className="text-white text-4xl md:text-6xl font-black">{String(timeLeft.hours).padStart(2, '0')}</span><span className="text-white/40 text-[10px] font-bold uppercase tracking-widest mt-1">Hours</span></div>
          <div className="h-12 w-px bg-white/10" />
          <div className="flex flex-col"><span className="text-white text-4xl md:text-6xl font-black">{String(timeLeft.minutes).padStart(2, '0')}</span><span className="text-white/40 text-[10px] font-bold uppercase tracking-widest mt-1">Mins</span></div>
          <div className="h-12 w-px bg-white/10" />
          <div className="flex flex-col"><span className="text-white text-4xl md:text-6xl font-black">{String(timeLeft.seconds).padStart(2, '0')}</span><span className="text-white/40 text-[10px] font-bold uppercase tracking-widest mt-1">Secs</span></div>
        </div>
        <div className="mt-12 flex items-center gap-3 px-8 py-3 rounded-full border border-white/10 bg-white/5 text-white/50 animate-bounce">
          <MousePointer2 size={18} />
          <span className="text-sm font-bold tracking-[0.4em] uppercase">Click to Enter</span>
        </div>
      </div>
    </div>
  );
};

const PasswordModal: React.FC<{ onClose: () => void, onUnlock: () => void, targetLabel: string, targetView: ViewState, targetExternalUrl?: string }> = ({ onClose, onUnlock, targetLabel, targetView, targetExternalUrl }) => {
  const [password, setPassword] = useState('');
  const [error, setError] = useState(false);

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    // 'showcase'는 0314, 'fashion'과 'org_chart'는 4851
    let requiredPassword = '';
    if (targetView === 'showcase') {
      requiredPassword = '0314';
    } else if (targetView === 'fashion' || targetView === 'org_chart') {
      requiredPassword = '4851';
    }
    
    if (password === requiredPassword) {
      onUnlock();
      setError(false);
    } else {
      setError(true);
      setPassword('');
    }
  };

  return (
    <div className="fixed inset-0 z-[5000] flex items-center justify-center p-6 bg-black/90 backdrop-blur-2xl animate-[fadeIn_0.3s_ease-out]">
      <div className="relative w-full max-w-md bg-neutral-900 border border-white/10 rounded-[2.5rem] p-8 md:p-12 shadow-[0_0_100px_rgba(252,110,34,0.15)] overflow-hidden">
        <button onClick={onClose} className="absolute top-6 right-6 text-gray-500 hover:text-white transition-colors">
          <X size={24} />
        </button>

        <form onSubmit={handleVerify} className="flex flex-col items-center text-center">
          <div className={`p-5 rounded-3xl mb-8 transition-colors ${error ? 'bg-red-500/20 text-red-500 animate-shake' : 'bg-brand/20 text-brand'}`}>
            <Lock size={32} />
          </div>
          <h3 className="text-2xl font-black text-white uppercase italic tracking-tighter mb-2">{targetLabel}</h3>
          <p className="text-brand text-sm font-black uppercase italic tracking-widest mb-10">D-Day에 오픈 예정입니다.</p>
          
          <input 
            type="password" 
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••"
            autoFocus
            className={`w-full bg-white/5 border ${error ? 'border-red-500/50' : 'border-white/10'} rounded-2xl py-5 text-center text-3xl tracking-[0.5em] font-black text-white focus:outline-none focus:border-brand/50 transition-all mb-8`}
          />
          
          <button type="submit" className="w-full py-5 bg-brand text-white font-black text-lg rounded-2xl hover:brightness-110 transition-all shadow-xl uppercase tracking-widest flex items-center justify-center gap-3">
            <KeyRound size={20} />
            Unlock Access
          </button>
          
          {error && <p className="mt-6 text-red-500 text-[10px] font-black uppercase tracking-widest animate-pulse">Incorrect Password</p>}
        </form>
      </div>
    </div>
  );
};

const IntroPage: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans selection:bg-brand/30 selection:text-brand animate-[fadeIn_0.5s_ease-out] overflow-x-hidden">
      <div className="fixed inset-0 pointer-events-none opacity-20 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] mix-blend-overlay" />
      <div className="fixed top-[-10%] right-[-10%] w-[50%] h-[50%] bg-brand/5 rounded-full blur-[150px] pointer-events-none" />
      
      <header className="relative z-10 container mx-auto max-w-4xl px-6 py-12 md:py-20 flex flex-col items-center">
        <button onClick={onBack} className="absolute left-6 top-12 flex items-center gap-2 text-gray-500 hover:text-brand transition-colors group">
          <Home size={20} className="group-hover:scale-110" />
          <span className="text-[10px] font-black uppercase tracking-widest">babanbam Hub</span>
        </button>
        <DiamondLogo className="w-32 h-12 mb-12 animate-pulse" />
        <h1 className="text-4xl md:text-7xl font-black text-center uppercase tracking-tighter italic leading-none mb-4">
          바보이반의 밤 <span className="text-brand">안내</span>
        </h1>
        <div className="h-1 w-20 bg-brand mb-8" />
        <p className="text-gray-400 text-center max-w-2xl leading-relaxed text-sm md:text-base font-medium">
          안녕하세요, 바보이반 회원 여러분. 기다리시던 바보이반의 밤 행사가 드디어 다가왔습니다. 원활하고 즐거운 행사 진행을 위해 아래 준비 사항을 반드시 확인해 주세요.
        </p>
      </header>

      <main className="relative z-10 container mx-auto max-w-4xl px-6 pb-32 flex flex-col gap-12">
        <section className="bg-white/5 border border-white/10 rounded-[2.5rem] p-8 md:p-12 shadow-2xl">
          <div className="flex items-center gap-4 mb-10">
            <div className="p-3 bg-brand/20 rounded-2xl"><Shirt className="text-brand" size={28} /></div>
            <h2 className="text-2xl md:text-3xl font-black uppercase italic tracking-tight">🎩 필수 준비 사항</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="flex flex-col gap-4 p-6 bg-white/[0.03] rounded-3xl border border-white/5">
              <div className="text-brand font-black text-xs tracking-widest uppercase">01. 드레스 코드</div>
              <div className="text-xl font-black italic">하객룩</div>
              <p className="text-gray-500 text-xs leading-relaxed">실제 결혼식에 참석하실 때 입는 복장 그대로 착용해 주세요.</p>
            </div>
            <div className="flex flex-col gap-4 p-6 bg-white/[0.03] rounded-3xl border border-white/5">
              <div className="text-brand font-black text-xs tracking-widest uppercase">02. 마음의 선물</div>
              <div className="text-xl font-black italic">멤버를 위한 선물</div>
              <p className="text-gray-500 text-xs leading-relaxed">서로에게 마음을 전할 수 있는 정성 어린 선물을 준비해 주세요.</p>
            </div>
            <div className="flex flex-col gap-4 p-6 bg-white/[0.03] rounded-3xl border border-white/5">
              <div className="text-brand font-black text-xs tracking-widest uppercase">03. 필수 도구</div>
              <div className="text-xl font-black italic">개인용 가위</div>
              <p className="text-gray-500 text-xs leading-relaxed">리본 커팅식에 사용할 예정이니 반드시 지참해 주세요.</p>
            </div>
          </div>
          <div className="mt-10 p-6 bg-red-500/10 border border-red-500/20 rounded-3xl flex gap-4">
            <AlertTriangle className="text-red-500 shrink-0" size={24} />
            <div>
              <p className="text-red-500 font-black text-sm uppercase tracking-widest mb-1">Warning</p>
              <p className="text-gray-400 text-xs leading-relaxed italic">
                위 준비물 중 하나라도 빠질 경우, <span className="text-white font-bold">청소 당번 추첨 리스트</span>에 이름이 추가됩니다. (누적될수록 확률 상승!)
              </p>
            </div>
          </div>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white/5 border border-white/10 rounded-[2.5rem] p-8 flex flex-col gap-6">
            <div className="flex items-center gap-3">
              <MessageSquare className="text-brand" />
              <h3 className="text-xl font-black uppercase italic">📝 사건 제보</h3>
            </div>
            <p className="text-gray-500 text-xs leading-relaxed">
              바보이반 역사 속 해명이 필요한 사건을 제보해 주세요. 당사자가 직접 해명하는 특별 시간이 준비되어 있습니다.
            </p>
            <div className="p-4 bg-black/40 rounded-2xl border border-white/5 text-[11px] font-mono text-gray-500 space-y-2">
              <p>• 김○호: "아버지!! 제가~!! 지금!! 여자랑~"</p>
              <p>• 이민○: "청하의 보징어가 먹고 싶다" (2018.3.7)</p>
            </div>
          </div>
          <div className="bg-white/5 border border-white/10 rounded-[2.5rem] p-8 flex flex-col gap-6">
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

        <section className="bg-white/5 border border-white/10 rounded-[2.5rem] p-8 md:p-12">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
            <div>
              <h3 className="text-2xl font-black uppercase italic mb-8 flex items-center gap-3">
                <Calendar className="text-brand" /> 행사 개요
              </h3>
              <div className="space-y-6">
                <div className="flex items-center gap-4">
                  <div className="p-2 bg-white/5 rounded-xl"><Clock className="text-gray-400" size={20} /></div>
                  <div>
                    <div className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Date & Time</div>
                    <div className="font-bold">12월 21일 (일) 17:00 ~ 23:00</div>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="p-2 bg-white/5 rounded-xl"><MapPin className="text-gray-400" size={20} /></div>
                  <div>
                    <div className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Location</div>
                    <a href="https://naver.me/FCA0m7Fw" target="_blank" className="font-bold text-brand hover:underline">목동 파티룸 (지도보기)</a>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="p-2 bg-white/5 rounded-xl"><Gift className="text-brand" size={20} /></div>
                  <div>
                    <div className="text-[10px] text-brand font-bold uppercase tracking-widest">Special Prizes</div>
                    <div className="font-bold italic">1등: 5만원 주류 / 2등: 마우스</div>
                  </div>
                </div>
              </div>
            </div>
            <div>
              <h3 className="text-2xl font-black uppercase italic mb-8 flex items-center gap-3">
                <Users className="text-brand" /> 참석자 명단
              </h3>
              <div className="flex flex-wrap gap-2">
                {SORTED_NAMES.map(name => (
                  <span key={name} className="px-3 py-1.5 bg-white/5 border border-white/10 rounded-full text-[11px] font-black uppercase tracking-tight hover:bg-brand hover:text-white transition-colors cursor-default">
                    {name}
                  </span>
                ))}
                <span className="px-3 py-1.5 bg-brand/10 border border-brand/20 rounded-full text-[11px] font-black text-brand uppercase">총 14명</span>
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

const PulitzerAwardPage: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const [userName, setUserName] = useState<string>('');
  const [submissions, setSubmissions] = useState<PulitzerSubmission[]>(INITIAL_SUBMISSIONS);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null); // New error state
  const [lightboxSub, setLightboxSub] = useState<PulitzerSubmission | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isCommittingLike, setIsCommittingLike] = useState<string | null>(null); // Track which submission is currently committing a like

  const [userLikedIds, setUserLikedIds] = useState<Record<string, Set<string>>>({});

  const fetchSubmissions = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null); // Reset error before fetch
    try {
      // 캐시 방지를 위해 타임스탬프 추가 및 재시도 로직 적용
      const t = Date.now();
      const [blobsRes, likesRes] = await Promise.all([
        fetchWithRetry(`/api/list?t=${t}`),
        fetchWithRetry(`/api/likes?t=${t}`, { cache: 'no-store' }) // 캐시 무효화를 위해 cache: 'no-store' 옵션 추가
      ]);
      
      if (!blobsRes.ok) throw new Error(`Failed to fetch list: ${blobsRes.status}`);
      if (!likesRes.ok) throw new Error(`Failed to fetch likes: ${likesRes.status}`);

      let blobs: any[] = [];
      let likesMap: Record<string, string[]> = {};

      if (blobsRes.ok) {
          const res = await blobsRes.json();
          blobs = Array.isArray(res) ? res : [];
      }
      if (likesRes.ok) {
          const res = await likesRes.json();
          likesMap = res && typeof res === 'object' ? res : {};
      }

      // Explicitly define the return type of map to resolve type predicate assignability error.
      const mapped: PulitzerSubmission[] = blobs.map((b: any): PulitzerSubmission | null => {
        if (!b || !b.pathname) return null;
        const parts = b.pathname.split('/');
        const userId = parseInt(parts[1]);
        const name = ID_TO_NAME[userId] || 'Unknown';
        const submissionLikes = Array.isArray(likesMap[b.url]) ? likesMap[b.url] : [];
        
        return {
          id: b.url,
          userId,
          userName: name,
          imageUrl: b.url,
          likes: submissionLikes.length,
          timestamp: b.uploadedAt ? new Date(b.uploadedAt).getTime() : Date.now(),
          isLiked: userName ? submissionLikes.includes(userName) : false,
        };
      }).filter((item): item is PulitzerSubmission => item !== null);

      if (userName) {
        const newUserLikedIds: Record<string, Set<string>> = { [userName]: new Set() };
        Object.entries(likesMap).forEach(([url, users]) => {
          if (Array.isArray(users) && users.includes(userName)) {
            newUserLikedIds[userName].add(url);
          }
        });
        setUserLikedIds(newUserLikedIds);
      }

      setSubmissions(mapped);
    } catch (err: any) {
      console.error("퓰리처상 데이터 로드 중 치명적 오류:", err);
      // 에러 메시지 설정
      let msg = "데이터를 불러오는데 실패했습니다.";
      if (err.message && err.message.includes('500')) {
        msg += " (서버 설정 오류: Vercel Blob Token을 확인하세요)";
      } else {
        msg += " (네트워크 상태를 확인해주세요)";
      }
      setErrorMsg(msg);
    } finally {
      setIsLoading(false);
    }
  }, [userName]);

  useEffect(() => {
    if (userName) {
      fetchSubmissions();
    }
  }, [userName, fetchSubmissions]);

  const sortedSubmissions = useMemo(() => {
    return [...submissions].sort((a, b) => {
      if (b.likes !== a.likes) {
        return b.likes - a.likes;
      }
      return b.timestamp - a.timestamp;
    });
  }, [submissions]);

  const top3 = useMemo(() => sortedSubmissions.slice(0, 3), [sortedSubmissions]);
  const rest = useMemo(() => sortedSubmissions.slice(3), [sortedSubmissions]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
          if (reader.result) {
            setPreviewUrl(reader.result as string);
          }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile || !userName) return;
    setIsUploading(true);
    
    try {
      const userId = NAME_MAPPING[userName];
      const timestamp = Date.now();
      const safeFileName = selectedFile.name.replace(/\s+/g, '_');
      const blobPath = `pulitzer/${userId}/${timestamp}-${safeFileName}`;
      
      const response = await fetch(`/api/upload?filename=${encodeURIComponent(blobPath)}`, {
        method: 'POST',
        body: selectedFile,
      });

      if (response.ok) {
        const data = await response.json();
        const newSubmission: PulitzerSubmission = {
          id: data.url,
          userId,
          userName,
          imageUrl: data.url,
          likes: 0,
          timestamp,
          isLiked: false,
        };
        setSubmissions(prev => [newSubmission, ...prev]);
        setSelectedFile(null);
        setPreviewUrl(null);
      } else {
        throw new Error('Upload failed');
      }
    } catch (err) {
      console.error("업로드 중 오류 발생:", err);
      alert("이미지 업로드에 실패했습니다. Vercel Blob 설정을 확인해주세요.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleLike = async (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!userName) {
      console.warn("좋아요 기능을 사용하려면 먼저 참가자로 로그인해야 합니다.");
      return;
    }
    if (isCommittingLike === id) {
      console.log(`[handleLike] Already committing like for ${id}. Ignoring.`);
      return; // Prevent multiple rapid clicks on the same item
    }

    console.log(`[handleLike] Attempting to toggle like for ${id} by user ${userName}`);
    setIsCommittingLike(id); // Set committing state for this ID

    // Capture current state for potential rollback
    const prevSubmissions = [...submissions];
    const prevUserLikedIds = { ...userLikedIds, [userName]: new Set(userLikedIds[userName]) };

    // Optimistic UI Update
    let alreadyLiked = false;
    setUserLikedIds(prev => {
      const currentLikes = prev[userName] ? new Set(prev[userName]) : new Set<string>();
      alreadyLiked = currentLikes.has(id);
      
      if (alreadyLiked) {
        currentLikes.delete(id);
        console.log(`[handleLike] Optimistically unliked ${id}`);
      }
      else {
        currentLikes.add(id);
        console.log(`[handleLike] Optimistically liked ${id}`);
      }

      setSubmissions(prevSubs => prevSubs.map(s => {
        if (s.id === id) {
          const nextLikesCount = alreadyLiked ? s.likes - 1 : s.likes + 1;
          const updatedSub = { ...s, likes: nextLikesCount, isLiked: !alreadyLiked };
          if (lightboxSub?.id === id) setLightboxSub(updatedSub);
          return updatedSub;
        }
        return s;
      }));

      return { ...prev, [userName]: currentLikes };
    });

    try {
      const res = await fetch('/api/likes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageUrl: id, userName }),
      });
      
      if (!res.ok) {
          const errorText = await res.text();
          throw new Error(`API Sync failed with status ${res.status}: ${errorText}`);
      }
      console.log(`[handleLike] API call successful for ${id}. UI state is now consistent with server.`);
    } catch (err) {
      console.error("[handleLike] 좋아요 동기화 중 오류 발생: UI를 이전 상태로 롤백합니다.", err);
      // Rollback UI to previous state on API failure
      setSubmissions(prevSubmissions);
      setUserLikedIds(prevUserLikedIds);
    } finally {
      setIsCommittingLike(null); // Clear committing state regardless of success or failure
      // NOTE: Removed fetchSubmissions() from here to prevent UI refreshing/loading spinner.
      // The optimistic update is sufficient, and we only rollback on error.
    }
  };

  const isLikedByUser = (id: string) => userName && userLikedIds[userName]?.has(id);

  if (!userName) {
    return (
      <div className="min-h-screen bg-black flex flex-col items-center justify-center p-6 animate-[fadeIn_0.5s_ease-out]">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(252,110,34,0.05)_0%,transparent_70%)] pointer-events-none" />
        <DiamondLogo className="w-32 h-12 mb-12" />
        <h2 className="text-3xl md:text-5xl font-black text-white uppercase tracking-tighter mb-4 italic">당신은 <span className="text-brand">누구</span>신가요?</h2>
        <p className="text-gray-500 text-xs font-bold uppercase tracking-[0.3em] mb-12">Who are you participating as?</p>
        
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 w-full max-w-4xl">
          {SORTED_NAMES.map(name => (
            <button
              key={name}
              onClick={() => setUserName(name)}
              className="group relative py-6 px-4 bg-white/5 border border-white/10 rounded-2xl hover:border-brand hover:bg-brand/10 transition-all duration-500 overflow-hidden"
            >
              <div className="absolute inset-0 bg-brand translate-y-full group-hover:translate-y-0 transition-transform duration-500 opacity-20" />
              <span className="relative z-10 text-lg font-black text-white group-hover:text-brand transition-colors uppercase">{name}</span>
            </button>
          ))}
        </div>
        <button onClick={onBack} className="mt-12 flex items-center gap-2 text-gray-500 hover:text-white transition-colors">
          <ChevronLeft size={20} />
          <span className="text-xs font-black uppercase tracking-widest">Back to Hub</span>
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050505] text-gray-100 font-sans pb-32 flex flex-col animate-[fadeIn_0.5s_ease-out]">
      {lightboxSub && (
        <div className="fixed inset-0 z-[3000] flex items-center justify-center bg-black/95 backdrop-blur-xl animate-[fadeIn_0.3s_ease-out]" onClick={() => setLightboxSub(null)}>
           <button className="absolute top-6 right-6 p-4 text-white/50 hover:text-white transition-colors z-50"><X size={32} /></button>
           <div className="relative max-w-[90vw] max-h-[85vh] flex flex-col md:flex-row gap-8 items-center md:items-start" onClick={e => e.stopPropagation()}>
              <div className="relative rounded-3xl overflow-hidden shadow-[0_0_100px_rgba(252,110,34,0.2)] bg-neutral-900 border border-white/10">
                <img src={lightboxSub.imageUrl} className="max-w-full max-h-[70vh] object-contain" alt="Full view" />
              </div>
              <div className="flex flex-col gap-6 w-full md:w-80">
                <div className="flex flex-col gap-2">
                  <h3 className="text-4xl font-black text-white italic tracking-tighter uppercase">{lightboxSub.userName}</h3>
                  <p className="text-gray-500 text-sm font-mono">{new Date(lightboxSub.timestamp).toLocaleString()}</p>
                </div>
                <div className="h-px bg-white/10 w-full" />
                <button 
                  onClick={() => handleLike(lightboxSub.id)}
                  disabled={isCommittingLike === lightboxSub.id}
                  className={`flex items-center justify-center gap-3 px-8 py-4 rounded-2xl border transition-all duration-300 w-full 
                    ${isCommittingLike === lightboxSub.id ? 'bg-white/10 border-white/20 text-white/50 cursor-not-allowed' : isLikedByUser(lightboxSub.id) ? 'bg-brand/20 border-brand text-brand shadow-[0_0_30px_rgba(252,110,34,0.3)]' : 'bg-white/5 border-white/10 text-white hover:bg-white/10'}`}
                >
                  {isCommittingLike === lightboxSub.id ? (
                    <Zap size={24} className="animate-pulse" /> // Use Zap icon as a loading indicator
                  ) : (
                    <HeartIcon size={24} fill={isLikedByUser(lightboxSub.id) ? "currentColor" : "none"} />
                  )}
                  <span className="text-xl font-black tabular-nums">{lightboxSub.likes}</span>
                </button>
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
            <button onClick={() => setUserName('')} className="text-brand/50 hover:text-brand transition-colors"><RefreshCw size={14} /></button>
          </div>
        </div>

        <div className="text-center w-full mb-16">
          <h1 className="text-4xl md:text-8xl font-black text-white mb-4 uppercase tracking-tighter italic drop-shadow-2xl">
            바보이반 <span className="text-brand">퓰리처상</span>
          </h1>
          <p className="text-gray-500 text-xs md:text-sm font-bold uppercase tracking-[0.2em] mb-4">Official Photo Archive Feed</p>
          
          <div className="block mt-12">
          {!previewUrl ? (
            <button 
              onClick={() => fileInputRef.current?.click()} 
              className="group relative inline-flex items-center gap-6 px-16 py-8 bg-brand text-white font-black text-xl rounded-[2.5rem] hover:scale-105 transition-all shadow-[0_30px_80px_rgba(252,110,34,0.4)] uppercase tracking-[0.2em] overflow-hidden"
            >
              <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-500" />
              <Camera size={28} className="relative z-10" />
              <span className="relative z-10">사진 작품 제출하기</span>
              <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden" />
            </button>
          ) : (
            <div className="w-full max-w-xl mx-auto bg-[#111] border border-brand/30 rounded-[2.5rem] p-6 shadow-2xl animate-[fadeInUp_0.5s_ease-out] mb-20">
              <div className="relative aspect-[4/3] rounded-2xl overflow-hidden mb-6 group">
                  <img src={previewUrl} className="w-full h-full object-cover" alt="Preview" />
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
          </div>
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
      ) : submissions.length > 0 ? (
        <>
          <section className="relative z-10 w-full max-w-7xl mx-auto px-6 mb-24">
            <div className="flex items-center gap-4 mb-12">
               <div className="h-px flex-grow bg-brand/30" />
               <Trophy className="text-brand animate-pulse" size={32} />
               <span className="text-2xl md:text-4xl font-black text-white uppercase tracking-tighter italic">HALL OF FAME</span>
               <div className="h-px flex-grow bg-brand/30" />
            </div>
            
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-6 md:gap-10">
               {top3.map((sub, idx) => (
                 <div 
                  key={`top-${sub.id}`} 
                  onClick={() => setLightboxSub(sub)} 
                  className={`group relative aspect-[3/4] bg-neutral-900 rounded-[2rem] overflow-hidden cursor-pointer border-2 border-white/10 hover:border-brand transition-all duration-700 hover:-translate-y-2 
                    ${idx === 0 ? 'col-span-2 sm:col-span-1 sm:order-2 scale-105 z-20 shadow-[0_20px_60px_rgba(252,110,34,0.2)]' : idx === 1 ? 'sm:order-1' : 'sm:order-3'}`}
                  >
                   <img src={sub.imageUrl} className="w-full h-full object-cover transition-all duration-1000 group-hover:scale-110" alt={`Top ${idx+1}`} />
                   <div className="absolute top-4 left-4 flex items-center gap-2 bg-black/60 backdrop-blur-xl px-3 py-1.5 rounded-full border border-white/20">
                      <Medal size={14} className={idx === 0 ? 'text-yellow-400' : idx === 1 ? 'text-gray-300' : 'text-orange-400'} />
                      <span className="text-[9px] font-black uppercase tracking-widest">RANK #{idx+1}</span>
                   </div>
                   <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent p-6 flex flex-col justify-end">
                      <div className="flex items-end justify-between">
                        <div className="flex flex-col">
                          <h4 className="text-xl md:text-2xl font-black text-white uppercase tracking-tighter italic">{sub.userName}</h4>
                        </div>
                        <button 
                          onClick={(e) => handleLike(sub.id, e)}
                          disabled={isCommittingLike === sub.id}
                          className={`flex items-center gap-1.5 text-xl font-black transition-colors ${isCommittingLike === sub.id ? 'text-white/50 cursor-not-allowed' : isLikedByUser(sub.id) ? 'text-brand' : 'text-white/60 hover:text-brand'}`}
                        >
                           {isCommittingLike === sub.id ? (
                            <Zap size={20} className="animate-pulse" />
                           ) : (
                            <HeartIcon size={20} fill={isLikedByUser(sub.id) ? "currentColor" : "none"} />
                           )}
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
                <div key={sub.id} onClick={() => setLightboxSub(sub)} className="group relative aspect-[3/4] bg-neutral-900 rounded-lg md:rounded-2xl overflow-hidden cursor-pointer border border-white/5 hover:border-brand/40 transition-all duration-700 hover:-translate-y-1 animate-[fadeInUp_0.8s_ease-out_forwards] opacity-0" style={{ animationDelay: `${0.1 + idx * 0.05}s` }}>
                  <img src={sub.imageUrl} className="w-full h-full object-cover transition-all duration-1000 group-hover:scale-110" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity p-4 flex flex-col justify-end">
                    <div className="flex flex-col">
                        <span className="text-sm font-black text-white uppercase tracking-tighter italic">{sub.userName}</span>
                      </div>
                      <button 
                        onClick={(e) => handleLike(sub.id, e)} 
                        disabled={isCommittingLike === sub.id}
                        className={`flex items-center gap-1 px-3 py-1.5 rounded-full backdrop-blur-md border transition-all 
                          ${isCommittingLike === sub.id ? 'bg-black/20 border-white/10 text-white/50 cursor-not-allowed' : isLikedByUser(sub.id) ? 'bg-brand/20 border-brand text-brand shadow-[0_0_10px_brand]' : 'bg-black/40 border-white/20 text-white hover:bg-brand'}`}>
                        {isCommittingLike === sub.id ? (
                          <Zap size={12} className="animate-pulse" />
                        ) : (
                          <HeartIcon size={12} fill={isLikedByUser(sub.id) ? "currentColor" : "none"} />
                        )}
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
                <h3 className="text-2xl font-black text-white uppercase tracking-tighter italic mb-4">아직 제출된 작품이 없습니다</h3>
                <p className="text-gray-500 text-sm max-w-sm leading-relaxed font-medium">바보이반 최고의 순간을 담은 사진을 가장 먼저 제출하고 명예의 전당 주인공이 되어보세요!</p>
             </div>
          </div>
        )}
      </div>
    );
  };
  
  const PortalScreen: React.FC<{ onNavigate: (view: ViewState | string, label: string, externalUrl?: string) => void }> = ({ onNavigate }) => {
    const menuItems = [
      { id: 'intro', label: '바보이반의 밤 소개', sub: 'babanbam Guide', icon: Info, color: 'brand' },
      { id: 'pulitzer', label: '바보이반 퓰리처상 지원', sub: 'Photo Awards', icon: Camera, color: 'brand' },
      { id: 'fashion', label: '도전 패션왕', sub: 'Fashion Contest', icon: Crown, color: 'white', externalUrl: 'https://ba-ban-bam.vercel.app/' },
      { id: 'showcase', label: '바보이반 멤버들', sub: 'The Members', icon: Users, color: 'brand' },
      { id: 'org_chart', label: '바보이반 조직도', sub: 'Architecture', icon: LayoutDashboard, color: 'white' },
    ];
  
    return (
      <div className="fixed inset-0 z-[1500] flex flex-col items-center justify-center bg-neutral-950 p-4 md:p-6 animate-[fadeIn_1s_ease-out] overflow-y-auto no-scrollbar">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[150%] h-[150%] bg-[radial-gradient(circle_at_center,rgba(252,110,34,0.05)_0%,transparent_60%)] pointer-events-none" />
        <div className="relative z-10 w-full max-w-5xl py-12">
          <header className="text-center mb-12 md:mb-20">
            <DiamondLogo className="w-32 h-12 mx-auto mb-8" />
            <h2 className="text-[9px] md:text-[10px] font-black tracking-[1.5em] text-brand uppercase mb-4 md:mb-6">Select Destination</h2>
            <h3 className="text-4xl md:text-8xl font-black text-white uppercase tracking-tighter leading-none italic">babanbam <span className="text-brand">HUB</span></h3>
          </header>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-8">
            {menuItems.map((item, i) => (
              <button
                key={item.id}
                onClick={() => onNavigate(item.id as ViewState, item.label, item.externalUrl)}
                className="group relative flex items-center p-6 md:p-10 rounded-[2rem] md:rounded-[3rem] bg-white/[0.03] border border-white/10 hover:border-brand/50 hover:bg-brand/5 transition-all duration-700 overflow-hidden text-left animate-[fadeInUp_0.8s_ease-out_forwards] opacity-0"
                style={{ animationDelay: `${0.1 + i * 0.1}s` }}
              >
                <div className="absolute top-0 right-0 p-8 opacity-[0.03] group-hover:opacity-[0.1] transition-opacity"><item.icon size={150} /></div>
                <div className="relative z-10 flex flex-col">
                  <div className={`mb-3 md:mb-6 p-3 md:p-4 rounded-2xl w-fit ${item.color === 'brand' ? 'bg-brand text-white' : 'bg-white/10 text-white'}`}><item.icon size={24} /></div>
                  <span className="text-white/40 text-[8px] md:text-[10px] font-black uppercase tracking-[0.4em] mb-2">{item.sub}</span>
                  <span className="text-xl md:text-4xl font-black text-white uppercase tracking-tighter group-hover:text-brand transition-colors">{item.label}</span>
                </div>
                <div className="ml-auto hidden md:block opacity-0 group-hover:opacity-100 transform translate-x-4 group-hover:translate-x-0 transition-all"><ArrowRight size={32} className="text-brand" /></div>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  };
  
  const OrgNode: React.FC<{ character: any, label?: string, delay?: number, size?: 'sm' | 'lg', badge?: string, isFlipped?: boolean }> = ({ character, label, delay = 0, size = 'sm', badge, isFlipped = false }) => {
    const [frontSrc, setFrontSrc] = useState(`${character.orgImageUrl}?v=${character.id}`);
    const [frontRetryIdx, setFrontRetryIdx] = useState(0);
  
    const getV2Path = (url: string) => {
      const urlWithoutQuery = url.split('?')[0];
      const pathParts = urlWithoutQuery.split('.');
      const ext = pathParts.pop();
      const base = pathParts.join('.');
      return `${base}_v2.${ext}`;
    };
  
    const [backSrc, setBackSrc] = useState(`${getV2Path(character.orgImageUrl)}?v=${character.id}`);
    const [backRetryIdx, setBackRetryIdx] = useState(0);
  
    const handleFrontImgError = () => {
      if (frontRetryIdx < EXTENSIONS.length) {
        const basePath = character.orgImageUrl.split('?')[0].replace(/\.[^/.]+$/, "");
        setFrontSrc(`${basePath}${EXTENSIONS[frontRetryIdx]}?id=${character.id}&retry=${frontRetryIdx}`);
        setFrontRetryIdx(prev => prev + 1);
      } else if (frontRetryIdx === EXTENSIONS.length) {
        setFrontSrc(SAMPLE_IMAGE);
        setFrontRetryIdx(prev => prev + 1);
      }
    };
  
    const handleBackImgError = () => {
      const originalV2 = getV2Path(character.orgImageUrl);
      if (backRetryIdx < EXTENSIONS.length) {
        const basePath = originalV2.replace(/\.[^/.]+$/, "");
        setBackSrc(`${basePath}${EXTENSIONS[backRetryIdx]}?id=${character.id}&v2r=${backRetryIdx}`);
        setBackRetryIdx(prev => prev + 1);
      } else if (backRetryIdx === EXTENSIONS.length) {
        setBackSrc(frontSrc);
        setBackRetryIdx(prev => prev + 1);
      }
    };
  
    const baseClasses = "relative mb-4 aspect-[3/4] transform-style-3d transition-all duration-1000"; // Reduced mb
    const sizeClasses = size === 'lg' 
      ? "w-full max-w-[200px] sm:max-w-[250px] md:max-w-[300px] lg:max-w-[380px]" // Larger for 'lg' size, though not used for Hokage anymore
      // Reduced max-width values for 'sm' size to make images consistently smaller
      : "w-full max-w-[100px] sm:max-w-[120px] md:max-w-[140px] lg:max-w-[160px]"; 
  
    return (
      <div className="flex flex-col items-center animate-[fadeInUp_0.8s_ease-out_forwards] opacity-0 group perspective-[2000px]" style={{ animationDelay: `${delay}s` }}>
        {badge && <div className="mb-2 md:mb-4 animate-pulse"><span className="text-xl md:text-5xl font-black text-brand drop-shadow-2xl italic tracking-widest">{badge}</span></div>} {/* Reduced badge font size and mb */}
        
        <div className={`${baseClasses} ${sizeClasses} ${isFlipped ? 'rotate-y-180' : ''}`}>
          
          <div className="absolute inset-0 w-full h-full backface-hidden rounded-[1rem] md:rounded-[2rem] border-2 border-white/10 overflow-hidden group-hover:border-brand transition-all duration-700 bg-neutral-900 shadow-2xl"> {/* Reduced border radius */}
            <img src={frontSrc} alt={character.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000" onError={handleFrontImgError} crossOrigin="anonymous" />
          </div>
  
          {/* BACK SIDE (V2 mode) - Removed V2 badge and brand filter */}
          <div className={`absolute inset-0 w-full h-full backface-hidden rotate-y-180 rounded-[1rem] md:rounded-[2rem] border-2 overflow-hidden bg-neutral-900 transition-all duration-700 
            ${isFlipped ? 'border-white/10 shadow-2xl' : 'border-brand shadow-[0_0_50px_rgba(252,110,34,0.3)]'}`}> {/* Conditional styling for V2 */}
            <img src={backSrc} alt={`${character.name} V2`} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-1000" onError={handleBackImgError} crossOrigin="anonymous" />
            {/* V2 badge and brand filter removed for flipped state */}
          </div>
  
        </div>
  
        <p className={`${size === 'lg' ? 'text-lg md:text-3xl' : 'text-md md:text-xl'} font-black text-white uppercase tracking-tighter mb-1 group-hover:text-brand transition-colors text-center`}>{character.name}</p> {/* Reduced font size and mb */}
        {/* Adjusted font size and padding for label, and added whitespace-nowrap */}
        {label && <p className="text-[8px] md:text-[10px] font-extrabold text-white uppercase tracking-widest bg-white/5 px-1.5 md:px-2 py-0.5 md:py-1 rounded-lg border border-white/10 group-hover:bg-brand transition-colors whitespace-nowrap text-center">{label}</p>}
      </div>
    );
  };
  
  const OrgSection: React.FC<{ title: string, icon: any, members: any[], delayStart: number, isFlipped?: boolean }> = ({ title, icon: Icon, members, delayStart, isFlipped = false }) => (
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
          <OrgNode key={`org-${member.id}`} character={member} label={member.role} delay={delayStart + 0.3 + (i * 0.3)} isFlipped={isFlipped} />
        ))}
      </div>
    </div>
  );
  
  export default function App() { // Changed to export default function App()
    const [view, setView] = useState<ViewState>('landing');
    const [activeIndex, setActiveIndex] = useState(0);
    const [isCenterFlipped, setIsCenterFlipped] = useState(false);
    const [isOrgFlipped, setIsOrgFlipped] = useState(false);
    const [playbackKey, setPlaybackKey] = useState(0);
    const [lockModal, setLockModal] = useState<{ isOpen: boolean, label: string, targetView: ViewState, targetExternalUrl?: string } | null>(null);
  
    // Sort CHARACTERS alphabetically by name for the showcase view
    const sortedShowcaseCharacters = useMemo(() => {
      return [...CHARACTERS].sort((a, b) => a.name.localeCompare(b.name, 'ko'));
    }, [CHARACTERS]);
  
    useEffect(() => {
      setIsCenterFlipped(false);
      // When activeIndex changes, reset playback to ensure video restarts if it's the center card
      setPlaybackKey(prev => prev + 1); 
    }, [activeIndex]);
  
    // Updated to use sortedShowcaseCharacters.length
    const nextSlide = useCallback(() => {
      setActiveIndex(p => (p + 1) % sortedShowcaseCharacters.length);
    }, [sortedShowcaseCharacters.length]);
  
    // Updated to use sortedShowcaseCharacters.length
    const prevSlide = useCallback(() => {
      setActiveIndex(p => (p - 1 + sortedShowcaseCharacters.length) % sortedShowcaseCharacters.length);
    }, [sortedShowcaseCharacters.length]);
  
    const handleNavigate = (target: ViewState | string, label: string, externalUrl?: string) => {
      const lockedViews = ['fashion', 'showcase', 'org_chart']; 
      if (lockedViews.includes(target)) {
        setLockModal({ isOpen: true, label, targetView: target as ViewState, targetExternalUrl: externalUrl });
        return;
      }
      
      if (target === 'showcase') {
        setActiveIndex(0);
        setIsCenterFlipped(false);
        setPlaybackKey(prev => prev + 1);
      }
      
      setView(target as ViewState);
    };
  
    const handleUnlock = () => {
      if (lockModal) {
        if (lockModal.targetExternalUrl) {
          // Fix: Navigate in the current window instead of opening a new tab.
          window.location.href = lockModal.targetExternalUrl;
        } else if (lockModal.targetView === 'showcase') {
          setActiveIndex(0);
          setIsCenterFlipped(false);
          setPlaybackKey(prev => prev + 1);
        }
        setView(lockModal.targetView); // setView for internal views
        setLockModal(null);
      }
    };
  
    const getCardStyle = (index: number) => {
      const total = sortedShowcaseCharacters.length; // Use sorted characters length
      let offset = (index - activeIndex + total) % total;
      if (offset > total / 2) offset -= total;
      const absOffset = Math.abs(offset);
      const inTrio = absOffset <= 1;
      const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
      const trioSpacing = isMobile ? 105 : 170; 
      let translateX = offset === 0 ? 0 : offset === 1 ? trioSpacing : offset === -1 ? -trioSpacing : offset > 1 ? trioSpacing + 80 + (offset - 1) * 35 : -trioSpacing - 80 + (offset + 1) * 35;
      
      return {
          zIndex: inTrio ? 100 - absOffset : 50 - absOffset,
          opacity: inTrio ? 1 : Math.max(0, 0.2 - (absOffset * 0.1)),
          filter: `blur(${inTrio ? 0 : 15}px) brightness(${inTrio ? 1.15 : 0.15})`,
          transform: `translateX(${translateX}%) translateZ(${-absOffset * (isMobile ? 180 : 350)}px) rotateY(${inTrio ? offset * -25 : offset * -45}deg) scale(${inTrio ? 1 : 0.4})`,
          pointerEvents: (inTrio ? 'auto' : 'none') as React.CSSProperties['pointerEvents'],
      };
    };
  
    if (view === 'landing') return <LandingScreen onEnter={() => setView('portal')} />;
    
    return (
      <>
        {lockModal?.isOpen && <PasswordModal targetLabel={lockModal.label} targetView={lockModal.targetView} targetExternalUrl={lockModal.targetExternalUrl} onUnlock={handleUnlock} onClose={() => setLockModal(null)} />}
        {view === 'portal' && <PortalScreen onNavigate={handleNavigate} />}
        {view === 'intro' && <IntroPage onBack={() => setView('portal')} />}
        {view === 'pulitzer' && <PulitzerAwardPage onBack={() => setView('portal')} />}
  
        {view === 'org_chart' && (
          <div className="min-h-screen bg-neutral-950 text-white flex flex-col items-center py-10 md:py-20 px-4 animate-[fadeIn_1s] overflow-x-hidden">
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
  
            <header className="text-center mb-16 md:mb-24">
              <DiamondLogo className="w-32 h-12 mx-auto mb-8" />
              <h2 className="text-4xl md:text-7xl font-black uppercase tracking-tighter italic mb-4 leading-none">바보이반</h2>
              <p className="text-[10px] md:text-[14px] font-mono tracking-[0.4em] text-brand uppercase font-black">Organization Chart</p>
            </header>
            
            <div className="w-full flex flex-col items-center max-w-[1400px] mx-auto">
              <div className="mb-16 md:mb-24 relative">
                 {/* Hokage OrgNode now explicitly set to size="sm", which will use the newly adjusted smaller sizeClasses */}
                 <OrgNode character={CHARACTERS.find(c => c.id === '13') || CHARACTERS[0]} label="중앙 관리 본부" delay={0.2} size="sm" badge="호카게" isFlipped={isOrgFlipped} />
              </div>
              {/* V2 (flipped) mode will now use the same multi-column grid as V1. */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-x-2 gap-y-8 w-full">
                <OrgSection title="경영지원" icon={Building2} members={CHARACTERS.filter(c => ['10', '7', '14', '12'].includes(c.id))} delayStart={0.6} isFlipped={isOrgFlipped} />
                <OrgSection title="재무관리" icon={PieChart} members={CHARACTERS.filter(c => ['5'].includes(c.id))} delayStart={0.8} isFlipped={isOrgFlipped} />
                <OrgSection title="법무준법" icon={ShieldCheck} members={CHARACTERS.filter(c => ['2', '6'].includes(c.id))} delayStart={1.0} isFlipped={isOrgFlipped} />
                <OrgSection title="글로벌마케팅" icon={Rocket} members={CHARACTERS.filter(c => ['3', '8'].includes(c.id))} delayStart={1.2} isFlipped={isOrgFlipped} />
                <OrgSection title="생활문화" icon={Heart} members={CHARACTERS.filter(c => ['4', '9'].includes(c.id))} delayStart={1.4} isFlipped={isOrgFlipped} />
                <OrgSection title="사업전략" icon={Briefcase} members={CHARACTERS.filter(c => ['1', '11'].includes(c.id))} delayStart={1.6} isFlipped={isOrgFlipped} />
              </div>
            </div>
            <button onClick={() => setView('portal')} className="mt-16 group flex items-center gap-4 px-6 py-3 bg-brand text-white font-black text-md rounded-xl hover:bg-white hover:text-brand transition-all shadow-xl"><RefreshCw size={20} />Return to Portal</button>
          </div>
        )}
  
        {view === 'showcase' && (
          <div className="min-h-screen bg-neutral-950 text-white relative overflow-hidden flex flex-col font-sans animate-[fadeIn_1s]">
            <main className="relative flex-grow flex flex-col items-center justify-center z-10 w-full overflow-visible">
              <button onClick={() => setView('portal')} className="fixed top-6 left-6 z-[300] p-4 bg-black/50 border border-white/10 rounded-full hover:bg-brand transition-all shadow-xl"><Home size={24} /></button>
              <button onClick={prevSlide} className="fixed left-2 md:left-8 top-1/2 -translate-y-1/2 z-[300] p-3 bg-black/60 border border-white/10 rounded-full hover:bg-brand transition-all hover:scale-110"><ChevronLeft size={36} /></button>
              <button onClick={nextSlide} className="fixed right-2 md:right-8 top-1/2 -translate-y-1/2 z-[300] p-3 bg-black/60 border border-white/10 rounded-full hover:bg-brand transition-all hover:scale-110"><ChevronRight size={36} /></button>
              <div className="relative w-full flex-grow flex items-center justify-center perspective-[3000px] mt-10">
                {/* Use sortedShowcaseCharacters for mapping */}
                {sortedShowcaseCharacters.map((char, index) => (
                  <div key={`cw-${char.id}`} className="absolute w-[90vw] max-w-[460px] h-[60vh] md:h-[700px] transition-all duration-1000 transform-style-3d" style={getCardStyle(index)}>
                    <CharacterCard 
                      character={char} 
                      isCenter={Math.abs(((index - activeIndex + sortedShowcaseCharacters.length) % sortedShowcaseCharacters.length)) === 0}
                      isReady={true} 
                      playbackKey={playbackKey}
                      shouldFlip={Math.abs(((index - activeIndex + sortedShowcaseCharacters.length) % sortedShowcaseCharacters.length)) === 0 && isCenterFlipped} 
                      onVideoEnded={Math.abs(((index - activeIndex + sortedShowcaseCharacters.length) % sortedShowcaseCharacters.length)) === 0 ? nextSlide : undefined} // Auto-advance on video end for the center card
                      onClick={() => setActiveIndex(index)} 
                    />
                  </div>
                ))}
              </div>
            </main>
            <div className="relative z-20 px-8 pb-10 w-full flex items-center justify-between gap-12">
              <div className="flex-grow flex gap-1.5 h-1">
                {sortedShowcaseCharacters.map((_, i) => <button key={`i-${i}`} onClick={() => setActiveIndex(i)} className={`flex-grow h-full rounded-full transition-all duration-500 ${i === activeIndex ? 'bg-brand shadow-[0_0_15px_brand] scale-y-[4]' : 'bg-neutral-800'}`} />)}
              </div>
              <div className="flex items-center gap-8">
                 <DiamondLogo className="w-20 h-8 opacity-60 hover:opacity-100 transition-opacity" />
                 <button onClick={() => setView('org_chart')} className="p-4 bg-white/5 border border-white/10 rounded-full hover:bg-brand transition-all shadow-lg hover:rotate-90 duration-500"><LayoutDashboard size={22} /></button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }