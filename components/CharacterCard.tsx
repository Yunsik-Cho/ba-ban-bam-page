import React, { useState, useEffect, useRef } from 'react';
import { Character } from '../types.ts';
import { AlertCircle } from 'lucide-react';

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
const EXTENSIONS = ['.jpg', '.png', '.jpeg'];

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
  const [previewRetryIdx, setPreviewRetryIdx] = useState(0);
  
  const [backImg, setBackImg] = useState(character.backImageUrl);
  const [backRetryIdx, setBackRetryIdx] = useState(0);

  const [loadError, setLoadError] = useState<{type: string, url: string} | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Helper to get base path without extension
  const getBasePath = (url: string) => url.replace(/\.(jpg|jpeg|png)$/i, '');

  useEffect(() => {
    // Reset state when character changes
    setPreviewImg(character.orgImageUrl);
    setPreviewRetryIdx(0);
    setBackImg(character.backImageUrl);
    setBackRetryIdx(0);
    setVideoSrc(character.videoUrl);
    setLoadError(null);
  }, [character.id]);

  useEffect(() => {
    if (isFocused && isReady) {
      setIsFlipped(false);
      setIsVideoLoaded(false); 
      setLoadError(null);
      if (videoRef.current) {
        videoRef.current.currentTime = 0;
        videoRef.current.play().catch((err) => {
          console.warn(`[Video] Autoplay blocked for ${character.name}:`, err.message);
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
  }, [isFocused, isReady, activeIndex, character.name]);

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
    setLoadError({ type: 'Video', url: videoSrc });
    if (videoSrc !== SAMPLE_VIDEO) {
      setVideoSrc(SAMPLE_VIDEO);
    }
  };

  const handleImageError = (type: 'Preview' | 'Back') => {
    const currentUrl = type === 'Preview' ? character.orgImageUrl : character.backImageUrl;
    const currentExt = currentUrl.split('.').pop()?.toLowerCase();
    const availableExts = EXTENSIONS.filter(ext => ext !== `.${currentExt}`);
    
    if (type === 'Preview') {
      if (previewRetryIdx < availableExts.length) {
        setPreviewImg(`${getBasePath(character.orgImageUrl)}${availableExts[previewRetryIdx]}`);
        setPreviewRetryIdx(prev => prev + 1);
      } else {
        setPreviewImg(SAMPLE_IMAGE);
      }
    } else {
      if (backRetryIdx < availableExts.length) {
        setBackImg(`${getBasePath(character.backImageUrl)}${availableExts[backRetryIdx]}`);
        setBackRetryIdx(prev => prev + 1);
      } else {
        setBackImg(SAMPLE_IMAGE);
      }
    }
  };

  const handleReplay = () => {
    setIsFlipped(false);
    setTimeout(() => {
      if (videoRef.current) {
        videoRef.current.currentTime = 0;
        videoRef.current.play().catch(() => {});
      }
    }, 600);
  };

  const handleCardInteraction = (e: React.MouseEvent) => {
    if (!isFocused) {
      onClick(character);
    } else {
      if (isFlipped) {
        handleReplay();
      } else {
        setIsFlipped(true);
      }
    }
  };

  const isVideoStage = isFocused;

  return (
    <div 
      className={`group relative w-full h-full cursor-pointer perspective-2000 transition-all duration-700 ${isFocused ? 'z-50' : 'z-10'}`}
      onClick={handleCardInteraction}
    >
      <div className={`relative w-full h-full transition-transform duration-1000 transform-style-3d ${isFlipped ? 'rotate-y-180' : ''}`}>
        
        {/* FRONT SIDE (Video Stage) */}
        <div className="absolute inset-0 w-full h-full backface-hidden rounded-3xl overflow-hidden bg-neutral-900 border border-white/10 shadow-2xl">
          {isVideoStage ? (
            <div className="relative w-full h-full bg-black">
              {isReady && (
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
              )}
              {(!isVideoLoaded || !isReady) && !loadError && (
                <div className="absolute inset-0 flex items-center justify-center bg-black">
                   <div className="w-10 h-10 border-2 border-brand/20 border-t-brand rounded-full animate-spin-slow" />
                </div>
              )}
              {loadError?.type === 'Video' && (
                <div className="absolute top-4 left-4 z-20 flex items-center gap-2 bg-black/60 backdrop-blur-md px-3 py-1.5 rounded-full border border-red-500/50">
                  <AlertCircle size={14} className="text-red-500" />
                  <span className="text-[10px] font-mono text-red-200 uppercase tracking-wider">Video Missing</span>
                </div>
              )}
            </div>
          ) : (
            <img 
              src={previewImg} 
              alt={character.name}
              onError={() => handleImageError('Preview')}
              className="w-full h-full object-cover opacity-85 group-hover:opacity-100 transition-all duration-700 group-hover:scale-110"
            />
          )}

          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/90 pointer-events-none" />

          <div className="absolute bottom-0 left-0 right-0 p-10">
            <h3 className="text-3xl font-black text-white uppercase tracking-tighter leading-none mb-2 drop-shadow-2xl">{character.name}</h3>
          </div>
        </div>

        {/* BACK SIDE (Fashion Image Only) */}
        <div className="absolute inset-0 w-full h-full backface-hidden rotate-y-180 bg-neutral-950 rounded-3xl overflow-hidden border-2 border-brand shadow-[0_0_100px_rgba(252,110,34,0.4)]">
            <img 
              src={backImg} 
              alt={`${character.name} fashion`} 
              onError={() => handleImageError('Back')}
              className="w-full h-full object-cover" 
            />
            <div className="absolute inset-0 bg-brand/5 opacity-0 hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
               <div className="w-16 h-16 rounded-full bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
                  <div className="w-8 h-8 border-t-2 border-r-2 border-white rotate-[-135deg] translate-x-1" />
               </div>
            </div>
        </div>
      </div>
    </div>
  );
};