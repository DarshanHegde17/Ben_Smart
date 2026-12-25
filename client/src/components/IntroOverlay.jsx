import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, SkipForward, Play, Sparkles } from 'lucide-react';

export const INTRO_SESSION_KEY = 'bengaluru_smart_intro_seen';

export default function IntroOverlay({ isVisible, onComplete }) {
  const videoRef = useRef(null);
  const completedRef = useRef(false);

  const [isMuted, setIsMuted] = useState(true);
  const [isExiting, setIsExiting] = useState(false);
  const [needsManualPlay, setNeedsManualPlay] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(15);

  const finishIntro = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    setIsExiting(true);

    try {
      sessionStorage.setItem(INTRO_SESSION_KEY, 'true');
    } catch {
      // Ignore storage errors in restricted contexts
    }

    setTimeout(() => {
      onComplete?.();
    }, 550);
  }, [onComplete]);

  useEffect(() => {
    if (!isVisible) {
      completedRef.current = false;
      setIsExiting(false);
      setProgress(0);
      setNeedsManualPlay(false);
      return;
    }

    completedRef.current = false;
    setIsExiting(false);
    setProgress(0);

    const videoEl = videoRef.current;
    if (videoEl) {
      videoEl.currentTime = 0;
      videoEl.muted = true;
      setIsMuted(true);

      const playPromise = videoEl.play();
      if (playPromise !== undefined) {
        playPromise.catch(() => {
          setNeedsManualPlay(true);
        });
      }
    }
  }, [isVisible]);

  useEffect(() => {
    if (!isVisible) return;

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        finishIntro();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isVisible, finishIntro]);

  const handleManualPlay = () => {
    const videoEl = videoRef.current;
    if (!videoEl) return;
    videoEl.muted = false;
    setIsMuted(false);
    videoEl
      .play()
      .then(() => setNeedsManualPlay(false))
      .catch(() => {
        videoEl.muted = true;
        setIsMuted(true);
        videoEl.play().then(() => setNeedsManualPlay(false)).catch(finishIntro);
      });
  };

  const toggleMute = () => {
    const videoEl = videoRef.current;
    if (!videoEl) return;
    const nextMuted = !isMuted;
    videoEl.muted = nextMuted;
    setIsMuted(nextMuted);
  };

  const handleTimeUpdate = () => {
    const videoEl = videoRef.current;
    if (!videoEl || !videoEl.duration) return;
    setDuration(videoEl.duration);
    setProgress((videoEl.currentTime / videoEl.duration) * 100);
  };

  if (!isVisible) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Bengaluru Smart Intro Video"
      className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-[#06080e] transition-opacity duration-500 ${
        isExiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Subtle Karnataka Gold & Crimson Ambient Glow */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(245,158,11,0.12)_0%,rgba(220,38,38,0.06)_40%,rgba(6,8,14,0.98)_80%)]" />

      {/* Top HUD Bar */}
      <div className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between px-4 sm:px-8 py-4 bg-gradient-to-b from-black/80 via-black/40 to-transparent">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-500/15 text-amber-300 border border-amber-500/35 backdrop-blur-md shadow-lg">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span className="font-['Noto_Sans_Kannada']">ನಮ್ಮ ಬೆಂಗಳೂರು</span>
            <span className="text-white/40">•</span>
            <span>Bengaluru Smart</span>
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={toggleMute}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/60 hover:bg-black/85 border border-white/15 text-xs font-semibold text-gray-200 hover:text-amber-300 backdrop-blur-md transition cursor-pointer"
            title={isMuted ? 'Unmute audio' : 'Mute audio'}
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-amber-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
            <span className="hidden sm:inline">{isMuted ? 'Unmute' : 'Sound On'}</span>
          </button>

          <button
            type="button"
            onClick={finishIntro}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-gradient-to-r from-red-600/90 via-amber-600/90 to-amber-500/90 hover:from-red-500 hover:to-amber-400 text-white text-xs font-extrabold border border-amber-400/50 shadow-[0_0_20px_rgba(245,158,11,0.35)] transition cursor-pointer"
          >
            <span>Skip Intro</span>
            <SkipForward className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Centered Cinematic Video Container */}
      <div className="relative z-10 w-full h-full flex items-center justify-center p-2 sm:p-6">
        <video
          ref={videoRef}
          src="/intro.mp4"
          autoPlay
          muted={isMuted}
          playsInline
          preload="auto"
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={(e) => {
            if (e.currentTarget.duration) {
              setDuration(e.currentTarget.duration);
            }
          }}
          onEnded={finishIntro}
          onError={finishIntro}
          className="w-full h-full max-w-[1440px] max-h-[86vh] object-contain rounded-2xl shadow-[0_0_60px_rgba(0,0,0,0.9)] border border-amber-500/20 bg-black"
        />

        {/* Fallback Play Overlay if Autoplay Blocked */}
        {needsManualPlay && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-black/70 backdrop-blur-sm rounded-2xl">
            <button
              type="button"
              onClick={handleManualPlay}
              className="flex items-center gap-2.5 px-6 py-3 rounded-2xl bg-gradient-to-r from-red-600 to-amber-500 hover:from-red-500 hover:to-amber-400 text-white font-extrabold text-sm shadow-[0_0_30px_rgba(245,158,11,0.45)] transition transform hover:scale-105 cursor-pointer"
            >
              <Play className="w-5 h-5 fill-current" />
              <span>Play Bengaluru Smart Intro</span>
            </button>
            <button
              type="button"
              onClick={finishIntro}
              className="text-xs text-gray-300 hover:text-white underline cursor-pointer"
            >
              Enter Dashboard Directly →
            </button>
          </div>
        )}
      </div>

      {/* Bottom Progress Bar & Branding */}
      <div className="absolute bottom-0 left-0 right-0 z-20 px-4 sm:px-8 pb-4 pt-6 bg-gradient-to-t from-black/85 via-black/40 to-transparent">
        <div className="max-w-[1440px] mx-auto space-y-2">
          <div className="flex items-center justify-between text-[11px] text-gray-400">
            <span className="font-medium text-amber-300/90">
              Smart Today. Better Tomorrow.
            </span>
            <span className="font-mono">
              {Math.min(Math.round((progress / 100) * duration), Math.round(duration))}s / {Math.round(duration)}s
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-red-500 via-amber-400 to-yellow-300 transition-[width] duration-150"
              style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
