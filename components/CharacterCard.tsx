import React, { useState, useEffect, useRef } from 'react';
import { Character } from '../types';
import { RefreshCcw } from 'lucide-react';

interface EnhancedCharacterCardProps {
  character: Character;
  isFocused: boolean;
  isReady: boolean;
  activeIndex: number;
  shouldFlip: boolean;
  onVideoEnded?: () => void;
  onClick: (character: Character) => void;
}

const SAMPLE_IMAGE = 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?q=80&w=1000&auto=format&fit=crop';
const SAMPLE_VIDEO = 'https://assets.mixkit.co/videos/preview/mixkit-fashion-model-on-a-yellow-background-34446-large.mp4';

export const CharacterCard: React.FC<EnhancedCharacterCardProps> = ({ 
  character, 
  isFocused, 
  isReady,
  activeIndex, 
  shouldFlip, 
  onVideoEnded, 
  onClick 
}) => {
  const [isFlipped, setIsFlipped] = useState(false);
  const [isVideoLoaded, setIsVideoLoaded] = useState(false);
  const [videoSrc, setVideoSrc] = useState(character.videoUrl);
  const [previewImg, setPreviewImg] = useState(character.orgImageUrl);
  const [backImg, setBackImg] = useState(character.backImageUrl);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Restart video and reset flip state whenever navigation occurs while focused
  useEffect(() => {
    if (isFocused && isReady) {
      setIsFlipped(false);
      setIsVideoLoaded(false); 
      if (videoRef.current) {
        videoRef.current.currentTime = 0;
        videoRef.current.play().catch((err) => {
          console.log("Autoplay prevented or video error:", err);
        });
      }
    } else {
      setIsFlipped(false);
      setIsVideoLoaded(false);
      if (videoRef.current) {
        videoRef.current.pause();
        videoRef.current.currentTime = 0;
      }
    }
  }, [isFocused, isReady, activeIndex]);

  // Synchronized flip effect from parent
  useEffect(() => {
    if (shouldFlip) {
      setIsFlipped(true);
    }
  }, [shouldFlip]);

  const handleVideoEnd = () => {
    if (onVideoEnded) {
      onVideoEnded();
    }
  };

  const handleVideoError = () => {
    if (videoSrc !== SAMPLE_VIDEO) {
      setVideoSrc(SAMPLE_VIDEO);
    }
  };

  const handleCardInteraction = (e: React.MouseEvent) => {
    if (!isFocused) {
      onClick(character);
    } else {
      setIsFlipped(!isFlipped);
    }
  };

  const handleReplay = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsFlipped(false);
    setTimeout(() => {
      if (videoRef.current) {
        videoRef.current.currentTime = 0;
        videoRef.current.play().catch(() => {});
      }
    }, 600);
  };

  const isVideoActive = isFocused && isReady;

  return (
    <div 
      className={`group relative w-full h-full cursor-pointer perspective-2000 transition-all duration-700 ${isFocused ? 'z-50' : 'z-10'}`}
      onClick={handleCardInteraction}
    >
      <div className={`relative w-full h-full transition-transform duration-1000 transform-style-3d ${isFlipped ? 'rotate-y-180' : ''}`}>
        
        {/* FRONT SIDE */}
        <div className="absolute inset-0 w-full h-full backface-hidden rounded-3xl overflow-hidden bg-neutral-900 border border-white/10 shadow-2xl">
          {isVideoActive ? (
            <div className="relative w-full h-full bg-black">
              <video
                ref={videoRef}
                src={videoSrc}
                muted
                playsInline
                onCanPlay={() => setIsVideoLoaded(true)}
                onEnded={handleVideoEnd}
                onError={handleVideoError}
                className={`w-full h-full object-cover brightness-110 contrast-105 scale-105 transition-opacity duration-500 ${isVideoLoaded ? 'opacity-100' : 'opacity-0'}`}
              />
              {!isVideoLoaded && (
                <div className="absolute inset-0 flex items-center justify-center">
                   <div className="w-10 h-10 border-2 border-brand/20 border-t-brand rounded-full animate-spin-slow" />
                </div>
              )}
            </div>
          ) : (
            !isFocused ? (
              <img 
                src={previewImg} 
                alt={character.name}
                onError={() => setPreviewImg(SAMPLE_IMAGE)}
                className="w-full h-full object-cover opacity-85 group-hover:opacity-100 transition-all duration-700 group-hover:scale-110"
              />
            ) : (
              <div className="w-full h-full bg-black flex items-center justify-center">
                <div className="w-10 h-10 border-2 border-brand/20 border-t-brand rounded-full animate-spin-slow opacity-20" />
              </div>
            )
          )}

          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/90 pointer-events-none" />

          <div className="absolute bottom-0 left-0 right-0 p-10">
            <h3 className="text-3xl font-black text-white uppercase tracking-tighter leading-none mb-2 drop-shadow-2xl">{character.name}</h3>
            {!isVideoActive && (
              <p className="text-xs text-brand font-bold tracking-[0.3em] uppercase opacity-90 drop-shadow-lg">{character.role}</p>
            )}
          </div>
        </div>

        {/* BACK SIDE (Information) */}
        <div className="absolute inset-0 w-full h-full backface-hidden rotate-y-180 bg-neutral-950 rounded-3xl overflow-hidden border border-brand/30 flex flex-col p-10 md:p-12 shadow-[0_0_80px_rgba(0,0,0,0.9)]">
            <div className="absolute inset-0 opacity-[0.03] pointer-events-none bg-[radial-gradient(#FC6E22_1px,transparent_1px)] [background-size:24px_24px]" />
            
            <div className="absolute inset-0 opacity-15 grayscale filter blur-3xl">
                <img 
                  src={backImg} 
                  alt="" 
                  onError={() => setBackImg(SAMPLE_IMAGE)}
                  className="w-full h-full object-cover scale-150" 
                />
            </div>
            
            <div className="relative z-10 flex flex-col h-full">
                <div className="mb-8">
                    <div className="flex justify-between items-start mb-3">
                      <h2 className="text-5xl font-black text-white uppercase tracking-tighter leading-tight">{character.name}</h2>
                      <span className="text-[10px] font-mono text-brand/40">INTERNAL DATA</span>
                    </div>
                    <p className="text-lg text-brand font-mono tracking-widest uppercase mb-6 flex items-center gap-4">
                      <span className="w-4 h-px bg-brand" />
                      {character.role}
                    </p>
                    <div className="h-0.5 w-full bg-gradient-to-r from-brand via-brand/10 to-transparent" />
                </div>
                
                <div className="flex-grow overflow-y-auto no-scrollbar pr-2">
                    <p className="text-lg text-neutral-300 font-light leading-relaxed mb-10 tracking-wide">
                        {character.description}
                    </p>
                    
                    <div className="grid grid-cols-2 gap-6 border-t border-white/5 pt-8 mt-4">
                        <div className="space-y-2">
                            <p className="text-[10px] text-neutral-500 uppercase tracking-widest font-bold">Registry Status</p>
                            <p className="text-sm font-mono text-green-500">OPERATIONAL</p>
                        </div>
                        <div className="space-y-2 text-right">
                            <p className="text-[10px] text-neutral-500 uppercase tracking-widest font-bold">Access Node</p>
                            <p className="text-sm font-mono text-brand">SECURE_LEVEL_7</p>
                        </div>
                    </div>
                </div>

                <div className="mt-8 pt-8 border-t border-white/5">
                    <button 
                        onClick={handleReplay}
                        className="w-full flex items-center justify-center gap-4 px-8 py-5 bg-brand text-white font-black text-base rounded-2xl hover:bg-white hover:text-brand transition-all duration-300 uppercase tracking-[0.2em] active:scale-95 shadow-2xl shadow-brand/30"
                    >
                        <RefreshCcw size={22} strokeWidth={3} />
                        Sync & Replay
                    </button>
                </div>
            </div>
            
            <div className="absolute top-10 right-12 text-right opacity-30 font-mono text-[10px] uppercase tracking-tighter">
                <p className="mb-0.5 text-brand/80">UID: {character.id.padStart(6, '0')}</p>
                <p>STATUS: VERIFIED</p>
            </div>
        </div>
      </div>
    </div>
  );
};