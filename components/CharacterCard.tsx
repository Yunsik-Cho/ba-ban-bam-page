

import React, { useState, useEffect, useRef } from 'react';
import { Character } from '../types.ts';
import { AlertCircle } from 'lucide-react';
import { SAMPLE_IMAGE, EXTENSIONS, VIDEO_EXTENSIONS } from '../constants.ts';

interface EnhancedCharacterCardProps {
  character: Character;
  isCenter: boolean;
  isReady: boolean;
  playbackKey: number;
  shouldFlip: boolean;
  onVideoEnded?: () => void;
  onClick: () => void; // Changed from (index: number) to ()
}

export const CharacterCard: React.FC<EnhancedCharacterCardProps> = ({ 
  character, 
  isCenter, 
  isReady,
  playbackKey,
  shouldFlip, 
  onVideoEnded, 
  onClick 
}) => {
  const [isVideoLoaded, setIsVideoLoaded] = useState(false);
  const [videoSrc, setVideoSrc] = useState(`${character.videoUrl}?id=${character.id}`);
  const [videoRetryIdx, setVideoRetryIdx] = useState(0);
  
  const initialBackUrl = `${character.backImageUrl}${character.backImageUrl.includes('?') ? '&' : '?'}v=${character.id}`;

  const [backImg, setBackImg] = useState(initialBackUrl);
  const [backRetryIdx, setBackRetryIdx] = useState(0);

  const [loadError, setLoadError] = useState<{type: string, url: string} | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  const getBasePath = (url: string) => {
    const urlWithoutQuery = url.split('?')[0];
    return urlWithoutQuery.replace(/\.[^/.]+$/, "");
  };

  useEffect(() => {
    const freshBack = `${character.backImageUrl}${character.backImageUrl.includes('?') ? '&' : '?'}id=${character.id}`;
    const freshVideo = `${character.videoUrl}${character.videoUrl.includes('?') ? '&' : '?'}id=${character.id}`;

    setBackImg(freshBack);
    setBackRetryIdx(0);
    setVideoSrc(freshVideo);
    setVideoRetryIdx(0);
    setLoadError(null);
    setIsVideoLoaded(false);
  }, [character.id]);

  useEffect(() => {
    // Only the center card plays the video
    if (isCenter && isReady) {
      if (videoRef.current) {
        videoRef.current.currentTime = 0;
        videoRef.current.play().catch(() => {});
      }
    } else {
      if (videoRef.current) {
        videoRef.current.pause();
        videoRef.current.currentTime = 0;
      }
    }
  }, [isCenter, isReady, playbackKey]);

  const handleVideoError = () => {
    const originalUrl = character.videoUrl;
    const urlParts = originalUrl.split('?')[0].split('.');
    const currentExt = '.' + urlParts.pop();
    const availableExts = VIDEO_EXTENSIONS.filter(ext => ext !== currentExt);

    if (videoRetryIdx < availableExts.length) {
      const nextPath = `${getBasePath(originalUrl)}${availableExts[videoRetryIdx]}?id=${character.id}&vr=${videoRetryIdx}`;
      setVideoSrc(nextPath);
      setVideoRetryIdx(prev => prev + 1);
    } else {
      setLoadError({ type: 'Video', url: videoSrc });
    }
  };

  const handleImageError = () => {
    const originalUrl = character.backImageUrl;
    const urlParts = originalUrl.split('?')[0].split('.');
    const currentExt = '.' + urlParts.pop()?.toLowerCase();
    const availableExts = EXTENSIONS.filter(ext => ext.toLowerCase() !== currentExt);
    
    if (backRetryIdx < availableExts.length) {
      const nextPath = `${getBasePath(originalUrl)}${availableExts[backRetryIdx]}?id=${character.id}&r=${backRetryIdx}`;
      setBackImg(nextPath);
      setBackRetryIdx(prev => prev + 1);
    } else if (backRetryIdx === availableExts.length) {
      setBackImg(SAMPLE_IMAGE);
      setBackRetryIdx(prev => prev + 1);
    }
  };

  return (
    <div 
      className={`group relative w-full h-full cursor-pointer perspective-2000 transition-all duration-700 ${isCenter ? 'z-50' : 'z-10'}`}
      onClick={onClick} // Changed to directly use onClick prop
    >
      <div className={`relative w-full h-full transition-transform duration-1000 transform-style-3d ${shouldFlip ? 'rotate-y-180' : ''}`}>
        
        {/* FRONT SIDE */}
        <div className="absolute inset-0 w-full h-full backface-hidden rounded-3xl overflow-hidden bg-neutral-900 border border-white/10 shadow-2xl">
          <div className="relative w-full h-full bg-black overflow-hidden">
            {(!isCenter || !isReady || loadError) && (
              <img src={character.orgImageUrl} alt={character.name} className="absolute inset-0 h-full w-full object-contain" />
            )}
            {isReady && isCenter && !loadError && (
              <video
                ref={videoRef}
                src={videoSrc}
                poster={character.orgImageUrl}
                preload="metadata"
                muted
                playsInline
                onCanPlay={() => setIsVideoLoaded(true)}
                onEnded={onVideoEnded}
                onError={handleVideoError}
                className={`w-full h-full object-contain transition-all duration-1000 ${
                  isVideoLoaded ? 'opacity-100' : 'opacity-0'
                }`}
              />
            )}
            
            {/* Loading Spinner for video */}
            {isCenter && isReady && !isVideoLoaded && !loadError && (
              <div className="absolute inset-0 flex items-center justify-center bg-black">
                 <div className="w-12 h-12 border-2 border-brand/20 border-t-brand rounded-full animate-spin-slow" />
              </div>
            )}

            {/* Gradient Overlay */}
            <div className={`absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/80 transition-opacity duration-700 ${isCenter ? 'opacity-100' : 'opacity-40'}`} />
            
            {/* Name label - always visible on front */}
            <div className={`absolute bottom-0 left-0 right-0 p-8 transition-all duration-700 ${isCenter ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-60'}`}>
              <h3 className="text-3xl md:text-4xl font-black text-white uppercase tracking-tighter leading-none drop-shadow-[0_4px_12px_rgba(0,0,0,0.8)]">
                {character.name}
              </h3>
            </div>
          </div>
        </div>

        {/* BACK SIDE */}
        <div className="absolute inset-0 w-full h-full backface-hidden rotate-y-180 bg-neutral-950 rounded-3xl overflow-hidden border border-brand shadow-[0_0_100px_rgba(252,110,34,0.3)]">
            {isCenter && <img 
              src={backImg} 
              alt={`${character.name} back`} 
              onError={handleImageError}
              className="w-full h-full object-contain" 
              crossOrigin="anonymous"
            />}
            {/* No text or overlays as per request */}
        </div>
      </div>
    </div>
  );
};
