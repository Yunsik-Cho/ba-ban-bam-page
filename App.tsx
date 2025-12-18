import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { CharacterCard } from './components/CharacterCard.tsx';
import { CHARACTERS } from './constants.ts';
import { Sparkles, ChevronLeft, ChevronRight, MousePointer2, RefreshCw, ShieldCheck, PieChart, Briefcase, Heart, Rocket, Building2 } from 'lucide-react';

const SAMPLE_IMAGE = 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?q=80&w=1000&auto=format&fit=crop';
const EXTENSIONS = ['.jpg', '.png', '.jpeg', '.JPG', '.PNG', '.JPEG'];

const DiamondArchiveButton: React.FC<{ onClick: () => void }> = ({ onClick }) => (
  <button 
    onClick={onClick}
    className="group relative flex items-center justify-center transition-all duration-500 hover:scale-110 active:scale-95"
  >
    <div className="absolute inset-0 bg-brand/20 blur-xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
    <svg width="120" height="40" viewBox="0 0 240 80" className="text-brand filter drop-shadow-[0_0_8px_rgba(252,110,34,0.5)]">
      <g fill="none" stroke="currentColor" strokeWidth="4" strokeLinejoin="round">
        <path d="M20 40 L50 10 L80 40 L50 70 Z" />
        <line x1="20" y1="40" x2="80" y2="40" />
        <path d="M70 40 L100 10 L130 40 L100 70 Z" />
        <line x1="70" y1="40" x2="130" y2="40" />
        <path d="M120 40 L150 10 L180 40 L150 70 Z" className="text-white" />
        <path d="M170 40 L200 10 L230 40 L200 70 Z" />
        <line x1="170" y1="40" x2="230" y2="40" />
      </g>
    </svg>
    <div className="absolute -top-8 right-0 text-[9px] font-black tracking-[0.4em] text-brand uppercase opacity-0 group-hover:opacity-100 transition-all transform translate-y-2 group-hover:translate-y-0 whitespace-nowrap">
      Archive Access
    </div>
  </button>
);

const OrgNode: React.FC<{ character: any, label?: string, delay?: number, size?: 'sm' | 'lg', badge?: string }> = ({ character, label, delay = 0, size = 'sm', badge }) => {
  // Add a unique timestamp or ID to the initial URL to bust cache
  const initialUrl = `${character.orgImageUrl}${character.orgImageUrl.includes('?') ? '&' : '?'}v=${character.id}`;
  const [imgSrc, setImgSrc] = useState(initialUrl);
  const [retryIdx, setRetryIdx] = useState(0);

  const getBasePath = (url: string) => {
    const urlWithoutQuery = url.split('?')[0];
    return urlWithoutQuery.replace(/\.[^/.]+$/, "");
  };

  useEffect(() => {
    // Completely reset state when character changes
    const newUrl = `${character.orgImageUrl}${character.orgImageUrl.includes('?') ? '&' : '?'}id=${character.id}`;
    setImgSrc(newUrl);
    setRetryIdx(0);
  }, [character.id, character.orgImageUrl]);

  const handleImgError = () => {
    const currentUrlWithoutQuery = character.orgImageUrl.split('?')[0];
    const currentExt = '.' + currentUrlWithoutQuery.split('.').pop()?.toLowerCase();
    const availableExts = EXTENSIONS.filter(ext => ext.toLowerCase() !== currentExt);
    
    if (retryIdx < availableExts.length) {
      // Build next URL with the current ID to maintain context
      const nextSrc = `${getBasePath(character.orgImageUrl)}${availableExts[retryIdx]}?id=${character.id}&retry=${retryIdx}`;
      console.log(`[OrgNode] Error loading ${character.id}. Retrying with: ${nextSrc}`);
      setImgSrc(nextSrc);
      setRetryIdx(prev => prev + 1);
    } else if (retryIdx === availableExts.length) {
      setImgSrc(SAMPLE_IMAGE);
      setRetryIdx(prev => prev + 1);
    }
  };

  return (
    <div 
      className="flex flex-col items-center animate-[fadeInUp_0.8s_ease-out_forwards] opacity-0 group"
      style={{ animationDelay: `${delay}s` }}
    >
      {badge && (
        <div className="mb-6 animate-pulse">
          <span className="text-5xl md:text-7xl font-black text-brand drop-shadow-[0_0_25px_rgba(252,110,34,0.8)] uppercase tracking-[0.3em] italic">
            {badge}
          </span>
        </div>
      )}
      <div className="relative mb-10">
        <div className="absolute top-[-40px] left-1/2 -translate-x-1/2 w-1 h-10 bg-gradient-to-b from-brand/40 to-transparent" />
        <div className={`absolute inset-0 bg-brand/20 rounded-[2.5rem] md:rounded-[4rem] blur-[60px] scale-0 group-hover:scale-150 transition-transform duration-1000 opacity-0 group-hover:opacity-60`} />
        <div className={`${
          size === 'lg' 
            ? 'w-72 h-[26rem] md:w-96 md:h-[35rem]' 
            : 'w-60 h-80 md:w-72 md:h-[26rem]'
          } relative rounded-[2.5rem] md:rounded-[4rem] border-2 border-white/10 overflow-hidden shadow-[0_35px_80px_rgba(0,0,0,0.8)] group-hover:border-brand transition-all duration-700 group-hover:scale-[1.08] bg-neutral-900 group-hover:shadow-[0_0_100px_rgba(252,110,34,0.3)]`}
        >
          <img 
            src={imgSrc} 
            alt={character.name} 
            className="w-full h-full object-cover transition-all duration-1000 scale-105 group-hover:scale-115" 
            onError={handleImgError}
            crossOrigin="anonymous"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
        </div>
      </div>
      
      <p className={`${size === 'lg' ? 'text-4xl md:text-6xl' : 'text-3xl md:text-5xl'} font-black text-white uppercase tracking-tighter whitespace-nowrap mb-4 drop-shadow-[0_10px_10px_rgba(0,0,0,0.8)] group-hover:text-brand transition-colors`}>
        {character.name}
      </p>
      
      {label && (
        <div className="relative">
          <div className="absolute inset-0 bg-brand/10 blur-xl rounded-full scale-150 opacity-0 group-hover:opacity-100 transition-opacity" />
          <p className={`${size === 'lg' ? 'text-[18px] md:text-[22px]' : 'text-[15px] md:text-[18px]'} font-extrabold text-white uppercase tracking-[0.2em] whitespace-nowrap drop-shadow-xl bg-white/10 px-10 py-4 rounded-2xl border-2 border-white/20 backdrop-blur-2xl shadow-2xl group-hover:bg-brand group-hover:border-brand transition-all duration-500`}>
            {label}
          </p>
        </div>
      )}
    </div>
  );
};

const OrgSection: React.FC<{ title: string, icon: any, members: any[], delayStart: number }> = ({ title, icon: Icon, members, delayStart }) => (
  <div className="relative flex flex-col items-center p-14 md:p-20 rounded-[5rem] bg-white/[0.03] border-2 border-white/5 backdrop-blur-3xl shadow-[0_60px_150px_rgba(0,0,0,0.6)] group/section hover:bg-white/[0.06] transition-all duration-700 hover:border-brand/40">
    <div 
      className="absolute -top-12 left-1/2 -translate-x-1/2 p-8 px-16 border-2 border-brand/50 rounded-[3rem] bg-neutral-900 flex items-center gap-8 animate-[fadeIn_0.5s_ease-out_forwards] opacity-0 shadow-[0_0_70px_rgba(252,110,34,0.3)] z-20 group-hover/section:scale-110 transition-transform"
      style={{ animationDelay: `${delayStart}s` }}
    >
      <Icon size={32} className="text-brand animate-pulse" />
      <span className="text-[20px] md:text-[24px] font-black text-white uppercase tracking-[0.5em] whitespace-nowrap">{title}</span>
    </div>
    <div className="flex flex-col gap-32 w-full">
      {members.map((member, i) => (
        <OrgNode 
          key={`org-node-section-${member.id}`} 
          character={member} 
          label={member.role} 
          delay={delayStart + 0.3 + (i * 0.3)} 
        />
      ))}
    </div>
  </div>
);

const App: React.FC = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [finishedCount, setFinishedCount] = useState(0);
  const [shouldTrioFlip, setShouldTrioFlip] = useState(false);
  const [showIntro, setShowIntro] = useState(true);
  const [introVisible, setIntroVisible] = useState(true);
  const [isReady, setIsReady] = useState(false);
  const [showEndScreen, setShowEndScreen] = useState(false);

  useEffect(() => {
    setFinishedCount(0);
    setShouldTrioFlip(false);
  }, [activeIndex]);

  const nextSlide = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % CHARACTERS.length);
  }, []);

  const prevSlide = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + CHARACTERS.length) % CHARACTERS.length);
  }, []);

  const handleVideoEnded = useCallback(() => {
    setFinishedCount((prev) => {
      const next = prev + 1;
      if (next >= 3) {
        setShouldTrioFlip(true);
      }
      return next;
    });
  }, []);

  const startShowcase = () => {
    setIntroVisible(false);
    setTimeout(() => {
      setShowIntro(false);
      setIsReady(true);
    }, 1200);
  };

  const isIndicatorActive = (i: number) => {
    const total = CHARACTERS.length;
    const relativePos = (i - activeIndex + total) % total;
    return relativePos >= 0 && relativePos < 3;
  };

  const getCardStyle = (index: number) => {
    const total = CHARACTERS.length;
    let offset = (index - activeIndex + total) % total;
    if (offset > total / 2) offset -= total;

    const absOffset = Math.abs(offset);
    const isFocusTrio = absOffset <= 1;
    
    let translateX = 0;
    const trioSpacing = 125; 
    const marginStep = 25; 

    if (offset === 0) translateX = 0;
    else if (offset === 1) translateX = trioSpacing;
    else if (offset === -1) translateX = -trioSpacing;
    else if (offset > 1) {
      translateX = trioSpacing + 85 + (offset - 1) * marginStep;
    } else {
      translateX = -trioSpacing - 85 + (offset + 1) * marginStep;
    }

    const zIndex = isFocusTrio ? 100 - absOffset : 50 - absOffset;
    const rotateY = isFocusTrio ? (offset * -10) : (offset * -45);
    const scale = isFocusTrio ? 1.0 : Math.max(0.3, 0.7 - (absOffset * 0.06));
    const opacity = isFocusTrio ? 1 : Math.max(0.1, 0.5 - (absOffset * 0.05));
    const blur = isFocusTrio ? 0 : Math.min(8, absOffset * 1.2);
    const brightness = isFocusTrio ? 1.15 : 0.25;

    return {
        zIndex,
        opacity,
        filter: `blur(${blur}px) brightness(${brightness})`,
        transform: `translateX(${translateX}%) translateZ(${-absOffset * 220}px) rotateY(${rotateY}deg) scale(${scale})`,
        pointerEvents: 'auto' as const,
    };
  };

  if (showEndScreen) {
    // Explicitly find Jo Yunsik by ID '13' and fallback to the specific character if not found
    const CEO = CHARACTERS.find(c => c.id === '13') || CHARACTERS.find(c => c.name === '조윤식') || CHARACTERS[0];
    
    const managementIds = ['10', '7', '14', '12'];
    const financeIds = ['5'];
    const legalIds = ['2', '6'];
    const marketingIds = ['3', '8'];
    const lifestyleIds = ['4', '9'];
    const strategyIds = ['1', '11'];

    const getMembers = (ids: string[]) => CHARACTERS.filter(c => ids.includes(c.id));

    return (
      <div className="min-h-screen bg-neutral-950 text-white relative overflow-x-hidden flex flex-col items-center justify-start py-48 px-16 animate-[fadeIn_1s_ease-out]">
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-25 mix-blend-overlay pointer-events-none" />
        <div className="fixed top-[-20%] right-[-20%] w-[70%] h-[70%] bg-brand/10 rounded-full blur-[400px] pointer-events-none animate-pulse" />
        <div className="fixed bottom-[-20%] left-[-20%] w-[70%] h-[70%] bg-blue-900/10 rounded-full blur-[400px] pointer-events-none animate-pulse" style={{ animationDelay: '2s' }} />

        <header className="relative z-30 text-center mb-64">
            <h2 className="text-9xl md:text-[14rem] font-black uppercase tracking-tighter text-white mb-12 drop-shadow-[0_0_120px_rgba(252,110,34,0.4)] leading-none italic">바보이반</h2>
            <div className="flex items-center justify-center gap-14">
              <div className="w-80 h-1 bg-gradient-to-r from-transparent via-brand to-transparent opacity-40" />
              <p className="text-[20px] md:text-[24px] font-mono tracking-[2em] text-brand uppercase font-black drop-shadow-lg">Global Organization Chart</p>
              <div className="w-80 h-1 bg-gradient-to-l from-transparent via-brand to-transparent opacity-40" />
            </div>
        </header>

        <div className="relative z-20 w-full max-w-[3200px] flex flex-col items-center">
          <div className="mb-80 relative">
             <div className="absolute top-full left-1/2 -translate-x-1/2 w-1 h-32 bg-gradient-to-b from-brand to-transparent" />
             {/* Use character ID in the key to force re-render if data changes */}
             <OrgNode key={`hokage-node-${CEO.id}`} character={CEO} label="중앙 관리 본부" delay={0.2} size="lg" badge="호카게" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 2xl:grid-cols-6 gap-x-16 gap-y-72 w-full items-start">
            <OrgSection title="경영지원" icon={Building2} members={getMembers(managementIds)} delayStart={0.6} />
            <OrgSection title="재무관리" icon={PieChart} members={getMembers(financeIds)} delayStart={0.8} />
            <OrgSection title="법무준법" icon={ShieldCheck} members={getMembers(legalIds)} delayStart={1.0} />
            <OrgSection title="글로벌마케팅" icon={Rocket} members={getMembers(marketingIds)} delayStart={1.2} />
            <OrgSection title="생활문화" icon={Heart} members={getMembers(lifestyleIds)} delayStart={1.4} />
            <OrgSection title="사업전략" icon={Briefcase} members={getMembers(strategyIds)} delayStart={1.6} />
          </div>
        </div>

        <div className="mt-96 pt-32 border-t border-white/10 w-full flex justify-center pb-64 relative z-30">
          <button 
            onClick={() => { setShowEndScreen(false); setIsReady(true); }}
            className="group flex items-center gap-10 px-24 py-10 bg-brand text-white font-black text-2xl rounded-3xl hover:bg-white hover:text-brand transition-all duration-700 uppercase tracking-[0.3em] active:scale-95 shadow-[0_0_120px_rgba(252,110,34,0.6)]"
          >
            <RefreshCw size={36} className="group-hover:rotate-180 transition-transform duration-1000" />
            Return to Stage
          </button>
        </div>

        <div className="fixed inset-0 pointer-events-none bg-gradient-to-b from-neutral-950/20 via-transparent to-neutral-950/95" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-950 text-white relative overflow-hidden flex flex-col font-sans">
      {showIntro && (
        <div 
          onClick={startShowcase}
          className={`fixed inset-0 z-[1000] flex flex-col items-center justify-center bg-black cursor-pointer transition-all duration-[1200ms] ease-in-out ${introVisible ? 'opacity-100 scale-100' : 'opacity-0 scale-105 pointer-events-none'}`}
        >
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(252,110,34,0.1)_0%,transparent_70%)]" />
          <div className="relative flex flex-col items-center gap-6 text-center px-6">
            <div className="flex items-center gap-4 animate-[fadeIn_0.8s_ease-out_forwards]">
               <div className="w-12 h-px bg-brand/50" />
               <Sparkles className="text-brand w-6 h-6 animate-pulse" />
               <span className="text-brand uppercase tracking-[0.8em] text-xs font-black">FASHION KING</span>
               <Sparkles className="text-brand w-6 h-6 animate-pulse" />
               <div className="w-12 h-px bg-brand/50" />
            </div>
            <h1 className="text-5xl md:text-8xl font-black tracking-tight text-white uppercase leading-tight animate-[fadeInUp_1s_ease-out_0.3s_forwards] opacity-0">
              바보이반 <br/>
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand via-white to-brand/80">우수회원들</span>을 <br/>
              소개합니다
            </h1>
            <div className="mt-12 flex flex-col items-center gap-4 animate-[fadeIn_1s_ease-out_1.5s_forwards] opacity-0">
              <div className="flex items-center gap-3 px-6 py-3 border border-white/20 rounded-full bg-white/5 backdrop-blur-md group hover:bg-brand hover:text-white transition-all">
                <MousePointer2 size={18} className="animate-bounce" />
                <span className="text-sm font-bold tracking-[0.3em] uppercase">Click to Enter</span>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="fixed inset-0 pointer-events-none">
        <div className="absolute top-[-25%] left-[-15%] w-[90%] h-[90%] bg-brand/5 rounded-full blur-[200px] animate-pulse" />
        <div className="absolute bottom-[-25%] right-[-15%] w-[90%] h-[90%] bg-blue-900/10 rounded-full blur-[200px] animate-pulse" style={{ animationDelay: '2s' }} />
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-25 mix-blend-overlay" />
      </div>

      <main className="relative flex-grow flex flex-col items-center justify-center z-10 w-full overflow-visible">
        <button 
            onClick={prevSlide}
            className="fixed left-2 md:left-6 top-1/2 -translate-y-1/2 z-[300] p-4 rounded-full bg-black/50 hover:bg-brand hover:text-white transition-all hover:scale-110 active:scale-90 border border-white/10 group backdrop-blur-3xl shadow-2xl"
        >
            <ChevronLeft size={44} strokeWidth={3} />
        </button>
        <button 
            onClick={nextSlide}
            className="fixed right-2 md:right-6 top-1/2 -translate-y-1/2 z-[300] p-4 rounded-full bg-black/50 hover:bg-brand hover:text-white transition-all hover:scale-110 active:scale-90 border border-white/10 group backdrop-blur-3xl shadow-2xl"
        >
            <ChevronRight size={44} strokeWidth={3} />
        </button>

        <div className="relative w-full flex-grow flex items-center justify-center perspective-[5000px] mt-10">
            {CHARACTERS.map((char, index) => {
                const style = getCardStyle(index);
                let offset = (index - activeIndex + CHARACTERS.length) % CHARACTERS.length;
                if (offset > CHARACTERS.length / 2) offset -= CHARACTERS.length;
                const isFocused = Math.abs(offset) <= 1;

                return (
                    <div 
                        key={`card-wrapper-${char.id}`}
                        className="absolute w-[480px] h-[720px] transition-all duration-1000 cubic-bezier(0.16, 1, 0.3, 1) transform-style-3d"
                        style={style}
                    >
                        <CharacterCard 
                            character={char} 
                            isFocused={isFocused}
                            isReady={isReady}
                            activeIndex={activeIndex}
                            shouldFlip={isFocused && shouldTrioFlip}
                            onVideoEnded={isFocused ? handleVideoEnded : undefined}
                            onClick={() => setActiveIndex(index)} 
                        />
                        {!isFocused && (
                            <div 
                                className="absolute inset-0 z-50 rounded-3xl transition-all duration-1000 pointer-events-none" 
                                style={{ 
                                    backgroundColor: `rgba(0,0,0,${Math.abs(offset) * 0.18})`,
                                    boxShadow: 'inset 0 0 100px rgba(0,0,0,0.95)'
                                }}
                            />
                        )}
                    </div>
                );
            })}
        </div>
      </main>

      <div className="relative z-20 px-8 pb-10 w-full max-w-screen-2xl mx-auto flex items-end">
        <div className="flex-grow flex justify-between items-center gap-1.5 h-1.5 pr-48">
            {CHARACTERS.map((_, i) => (
            <button
                key={`indicator-bar-${i}`}
                onClick={() => setActiveIndex(i)}
                className={`flex-grow h-full transition-all duration-700 rounded-full ${
                    isIndicatorActive(i)
                        ? (i === activeIndex 
                            ? 'bg-brand shadow-[0_0_25px_rgba(252,110,34,1)] scale-y-[4]' 
                            : 'bg-brand/60 shadow-[0_0_15px_rgba(252,110,34,0.4)] scale-y-[2.5]')
                        : 'bg-neutral-800 hover:bg-neutral-600'
                }`}
            />
            ))}
        </div>
        <div className="fixed bottom-10 right-10 z-50">
           <DiamondArchiveButton onClick={() => setShowEndScreen(true)} />
        </div>
      </div>

      <div className="fixed top-6 left-6 z-20 opacity-20 pointer-events-none hidden md:block">
        <div className="flex gap-4 items-center">
            <div className="w-16 h-px bg-brand" />
            <span className="font-mono text-[9px] tracking-[0.5em] uppercase text-brand/80">System Online</span>
        </div>
      </div>
      <div className="fixed inset-0 pointer-events-none border-[15px] border-white/[0.02] z-10" />
    </div>
  );
};

export default App;