import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, Clock, Sparkles, X } from 'lucide-react';
import { BanimoraLogo } from '../components/BanimoraLogo';

interface WelcomeModalProps {
  isOpen: boolean;
  isDemoMode: boolean;
  totalSteps: number;
  onStartTour: () => void;
  onDismiss: () => void;
}

export const WelcomeModal: React.FC<WelcomeModalProps> = ({
  isOpen,
  isDemoMode,
  totalSteps,
  onStartTour,
  onDismiss,
}) => {
  const startBtnRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const raf = requestAnimationFrame(() => startBtnRef.current?.focus());

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onDismiss();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', handleKeyDown, true);
      previousFocusRef.current?.focus?.();
    };
  }, [isOpen, onDismiss]);

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="banimora-welcome-title"
      aria-describedby="banimora-welcome-desc"
      data-testid="onboarding-welcome-modal"
      className="fixed inset-0 z-[10050] flex items-center justify-center p-4 bg-slate-950/55 backdrop-blur-xs"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onDismiss();
        }
      }}
    >
      <div
        onMouseDown={(e) => e.stopPropagation()}
        className="relative w-full max-w-md rounded-2xl bg-white border border-slate-200/90 shadow-2xl overflow-hidden"
      >
        {/* Subtle Brand Top Accent Band */}
        <div className="relative h-28 bg-gradient-to-br from-indigo-600 via-violet-600 to-[#e06d53] flex items-center justify-center overflow-hidden">
          <div className="absolute -top-8 -left-8 w-32 h-32 rounded-full bg-white/10 blur-xl" />
          <div className="absolute -bottom-10 -right-8 w-36 h-36 rounded-full bg-amber-300/20 blur-xl" />

          <button
            type="button"
            onClick={onDismiss}
            aria-label="Karşılama penceresini kapat"
            className="absolute top-3 right-3 p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
          >
            <X size={16} />
          </button>

          <div className="relative flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 shadow-lg">
            <BanimoraLogo size={42} className="rounded-xl shadow-md" />
            <div className="text-left text-white">
              <div className="flex items-center gap-1.5">
                <span className="text-base font-extrabold tracking-tight">Banimora</span>
                {isDemoMode && (
                  <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-white/20 text-white">
                    Demo
                  </span>
                )}
              </div>
              <span className="text-[11px] text-white/85 flex items-center gap-1">
                <Sparkles size={11} />
                Eğitsel Animasyon Stüdyosu
              </span>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 text-center space-y-3">
          <h2
            id="banimora-welcome-title"
            className="text-xl font-extrabold text-slate-900 tracking-tight"
          >
            Banimora Stüdyo'ya Hoş Geldin!
          </h2>
          <p className="text-xs font-semibold text-indigo-600">
            Hayalindeki eğitsel içerikleri tasarla, canlandır ve paylaş.
          </p>
          <p
            id="banimora-welcome-desc"
            className="text-xs text-slate-600 leading-relaxed"
          >
            Hazır karakterler, eğitsel nesneler, 3D modeller, seslendirmeler ve güçlü animasyon
            araçlarıyla kendi ders videolarını oluştur. Banimora'nın sunduğu olanakları birlikte
            keşfedelim.
          </p>

          <div className="pt-3 flex flex-col sm:flex-row items-center justify-center gap-2.5">
            <button
              ref={startBtnRef}
              type="button"
              onClick={onStartTour}
              data-testid="onboarding-start-tour-btn"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-500/25 transition-all cursor-pointer"
            >
              <span>Stüdyoyu Keşfet</span>
              <ArrowRight size={14} />
            </button>
            <button
              type="button"
              onClick={onDismiss}
              data-testid="onboarding-dismiss-welcome-btn"
              className="w-full sm:w-auto inline-flex items-center justify-center px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
            >
              Şimdi Değil
            </button>
          </div>

          <div className="pt-2 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
            <Clock size={12} />
            <span>{totalSteps} adım · Yaklaşık 1 dakika</span>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
