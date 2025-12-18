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
const EXTENSIONS = ['.jpg', '.png', '.jpeg', '.JPG', '.PNG', '.JPEG'];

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
  const [videoSrc, setVideoSrc] = useState(`${character.videoUrl}?id=${character.id}`);
  
  // Use character ID to bust cache and ensure correct person's image
  const initialPreviewUrl = `${character.orgImageUrl}${character.orgImageUrl.includes('?') ? '&' : '?'}v=${character.id}`;
  const initialBackUrl = `${character.backImageUrl}${character.backImageUrl.includes('?') ? '&' : '?'}v=${character.id}`;

  const [previewImg, setPreviewImg] = useState(initialPreviewUrl);
  const [previewRetryIdx, setPreviewRetryIdx] = useState(0);
  
  const [backImg, setBackImg] = useState(initialBackUrl);
  const [backRetryIdx, setBackRetryIdx] = useState(0);

  const [loadError, setLoadError] = useState<{type: string, url: string} | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const getBasePath = (url: string) => {
    const urlWithoutQuery = url.split('?')[0];
    return urlWithoutQuery.replace(/\.[^/.]+$/, "");
  };

  useEffect(() => {
    // Rigidly reset state based on character ID to prevent stale/bleeding images
    const freshPreview = `${character.orgImageUrl}${character.orgImageUrl.includes('?') ? '&' : '?'}id=${character.id}`;
    const freshBack = `${character.backImageUrl}${character.backImageUrl.includes('?') ? '&' : '?'}id=${character.id}`;
    const freshVideo = `${character.videoUrl}${character.videoUrl.includes('?') ? '&' : '?'}id=${character.id}`;

    setPreviewImg(freshPreview);
    setPreviewRetryIdx(0);
    setBackImg(freshBack);
    setBackRetryIdx(0);
    setVideoSrc(freshVideo);
    setLoadError(null);
    setIsFlipped(false);
    setIsVideoLoaded(false);
  }, [character.id]);

  useEffect(() => {
    if (isFocused && isReady) {
      setIsFlipped(false);
      if (videoRef.current) {
        videoRef.current.currentTime = 0;
        videoRef.current.play().catch((err) => {
          console.warn(`[Video] Autoplay blocked for ${character.name}:`, err.message);
        });
      }
    } else {
      setIsFlipped(false);
      if (videoRef.current) {
        videoRef.current.pause();
        videoRef.current.currentTime = 0;
      }
    }
  }, [isFocused, isReady, activeIndex]);

  useEffect(() => {
    if (shouldFlip) {
      setIsFlipped(true);
    }
  }, [shouldFlip]);

  const handleVideoError = () => {
    setLoadError({ type: 'Video', url: videoSrc });
    if (videoSrc !== SAMPLE_VIDEO) {
      setVideoSrc(SAMPLE_VIDEO);
    }
  };

  const handleImageError = (type: 'Preview' | 'Back') => {
    const originalUrl = type === 'Preview' ? character.orgImageUrl : character.backImageUrl;
    const urlParts = originalUrl.split('?')[0].split('.');
    const currentExt = '.' + urlParts.pop()?.toLowerCase();
    const availableExts = EXTENSIONS.filter(ext => ext.toLowerCase() !== currentExt);
    
    if (type === 'Preview') {
      if (previewRetryIdx < availableExts.length) {
        const nextPath = `${getBasePath(originalUrl)}${availableExts[previewRetryIdx]}?id=${character.id}&r=${previewRetryIdx}`;
        console.log(`[Card] Retrying ${character.name} preview: ${nextPath}`);
        setPreviewImg(nextPath);
        setPreviewRetryIdx(prev => prev + 1);
      } else if (previewRetryIdx === availableExts.length) {
        setPreviewImg(SAMPLE_IMAGE);
        setPreviewRetryIdx(prev => prev + 1);
      }
    } else {
      if (backRetryIdx < availableExts.length) {
        const nextPath = `${getBasePath(originalUrl)}${availableExts[backRetryIdx]}?id=${character.id}&r=${backRetryIdx}`;
        console.log(`[Card] Retrying ${character.name} back: ${nextPath}`);
        setBackImg(nextPath);
        setBackRetryIdx(prev => prev + 1);
      } else if (backRetryIdx === availableExts.length) {
        setBackImg(SAMPLE_IMAGE);
        setBackRetryIdx(prev => prev + 1);
      }
    }
  };

  const handleCardInteraction = (e: React.MouseEvent) => {
    if (!isFocused) {
      onClick(character);
    } else {
      if (isFlipped) {
        setIsFlipped(false);
        setTimeout(() => {
          if (videoRef.current) {
            videoRef.current.currentTime = 0;
            videoRef.current.play().catch(() => {});
          }
        }, 600);
      } else {
        setIsFlipped(true);
      }
    }
  };

  return (
    <div 
      className={`group relative w-full h-full cursor-pointer perspective-2000 transition-all duration-700 ${isFocused ? 'z-50' : 'z-10'}`}
      onClick={handleCardInteraction}
    >
      <div className={`relative w-full h-full transition-transform duration-1000 transform-style-3d ${isFlipped ? 'rotate-y-180' : ''}`}>
        
        {/* FRONT SIDE */}
        <div className="absolute inset-0 w-full h-full backface-hidden rounded-3xl overflow-hidden bg-neutral-900 border border-white/10 shadow-2xl">
          {isFocused ? (
            <div className="relative w-full h-full bg-black">
              {isReady && (
                <video
                  ref={videoRef}
                  src={videoSrc}
                  muted
                  playsInline
                  onCanPlay={() => setIsVideoLoaded(true)}
                  onEnded={onVideoEnded}
                  onError={handleVideoError}
                  className={`w-full h-full object-cover brightness-110 contrast-105 scale-105 transition-opacity duration-500 ${isVideoLoaded ? 'opacity-100' : 'opacity-0'}`}
                />
              )}
              {(!isVideoLoaded || !isReady) && !loadError && (
                <div className="absolute inset-0 flex items-center justify-center bg-black">
                   <div className="w-10 h-10 border-2 border-brand/20 border-t-brand rounded-full animate-spin-slow" />
                </div>
              )}
            </div>
          ) : (
            <img 
              src={previewImg} 
              alt={character.name}
              onError={() => handleImageError('Preview')}
              className="w-full h-full object-cover opacity-85 group-hover:opacity-100 transition-all duration-700 group-hover:scale-110"
              crossOrigin="anonymous"
            />
          )}

          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/90 pointer-events-none" />
          <div className="absolute bottom-0 left-0 right-0 p-10">
            <h3 className="text-3xl font-black text-white uppercase tracking-tighter leading-none mb-2 drop-shadow-2xl">{character.name}</h3>
          </div>
        </div>

        {/* BACK SIDE */}
        <div className="absolute inset-0 w-full h-full backface-hidden rotate-y-180 bg-neutral-950 rounded-3xl overflow-hidden border-2 border-brand shadow-[0_0_100px_rgba(252,110,34,0.4)]">
            <img 
              src={backImg} 
              alt={`${character.name} fashion`} 
              onError={() => handleImageError('Back')}
              className="w-full h-full object-cover" 
              crossOrigin="anonymous"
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