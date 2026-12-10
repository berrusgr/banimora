import React, { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  ArrowRight,
  Bone,
  Box,
  Camera,
  Clock,
  Film,
  Layers,
  Library,
  Lightbulb,
  Monitor,
  Palette,
  Save,
  Search,
  Sliders,
  Sparkles,
  Video,
  Volume2,
  Wand2,
  X,
} from 'lucide-react';
import type { TourPlacement, TourStepConfig } from './types';

interface SpotlightRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface SpotlightOverlayProps {
  isOpen: boolean;
  step: TourStepConfig | null;
  stepIndex: number;
  totalSteps: number;
  isDemoMode: boolean;
  isSingleGuide?: boolean;
  onNext: () => void;
  onPrev: () => void;
  onSkip: () => void;
  onClose: () => void;
}

const POPOVER_W = 344;
const POPOVER_EST_H = 240;
const GAP = 14;
const VIEWPORT_PAD = 14;
const SPOTLIGHT_PAD = 6;

function renderStepIcon(icon: TourStepConfig['icon']) {
  const cls = 'w-4 h-4';
  switch (icon) {
    case 'library':
      return <Library className={cls} />;
    case 'palette':
      return <Palette className={cls} />;
    case 'stage':
      return <Layers className={cls} />;
    case 'sliders':
      return <Sliders className={cls} />;
    case 'wand':
      return <Wand2 className={cls} />;
    case 'timeline':
      return <Clock className={cls} />;
    case 'save':
      return <Save className={cls} />;
    case 'video':
      return <Video className={cls} />;
    case 'box':
      return <Box className={cls} />;
    case 'search':
      return <Search className={cls} />;
    case 'monitor':
      return <Monitor className={cls} />;
    case 'bone':
      return <Bone className={cls} />;
    case 'camera':
      return <Camera className={cls} />;
    case 'volume':
      return <Volume2 className={cls} />;
    case 'layers':
      return <Layers className={cls} />;
    case 'film':
      return <Film className={cls} />;
    default:
      return <Sparkles className={cls} />;
  }
}

function measureTourId(tourId: string): SpotlightRect | null {
  const el = document.querySelector(`[data-tour-id="${tourId}"]`) as HTMLElement | null;
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width < 2 || r.height < 2) return null;
  return {
    left: Math.max(2, r.left - SPOTLIGHT_PAD),
    top: Math.max(2, r.top - SPOTLIGHT_PAD),
    width: Math.min(window.innerWidth - 4, r.width + SPOTLIGHT_PAD * 2),
    height: Math.min(window.innerHeight - 4, r.height + SPOTLIGHT_PAD * 2),
  };
}

function computePopoverPosition(
  anchor: SpotlightRect | null,
  preferred: TourPlacement = 'auto',
  popoverH: number
): { left: number; top: number; resolvedPlacement: 'top' | 'bottom' | 'left' | 'right' | 'center' } {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const pw = Math.min(POPOVER_W, vw - VIEWPORT_PAD * 2);
  const ph = Math.min(popoverH || POPOVER_EST_H, vh - VIEWPORT_PAD * 2);

  if (!anchor || preferred === 'center') {
    return {
      left: Math.round((vw - pw) / 2),
      top: Math.round((vh - ph) / 2),
      resolvedPlacement: 'center',
    };
  }

  const fits = {
    right: vw - (anchor.left + anchor.width) >= pw + GAP + VIEWPORT_PAD,
    left: anchor.left >= pw + GAP + VIEWPORT_PAD,
    bottom: vh - (anchor.top + anchor.height) >= ph + GAP + VIEWPORT_PAD,
    top: anchor.top >= ph + GAP + VIEWPORT_PAD,
  };

  const order: Array<'right' | 'left' | 'bottom' | 'top'> =
    preferred === 'right'
      ? ['right', 'left', 'bottom', 'top']
      : preferred === 'left'
        ? ['left', 'right', 'bottom', 'top']
        : preferred === 'top'
          ? ['top', 'bottom', 'right', 'left']
          : preferred === 'bottom'
            ? ['bottom', 'top', 'right', 'left']
            : ['right', 'left', 'bottom', 'top'];

  const chosen = order.find((p) => fits[p]) ?? 'center';
  if (chosen === 'center') {
    return {
      left: Math.round((vw - pw) / 2),
      top: Math.round((vh - ph) / 2),
      resolvedPlacement: 'center',
    };
  }

  const clampX = (x: number) => Math.max(VIEWPORT_PAD, Math.min(vw - pw - VIEWPORT_PAD, Math.round(x)));
  const clampY = (y: number) => Math.max(VIEWPORT_PAD, Math.min(vh - ph - VIEWPORT_PAD, Math.round(y)));

  if (chosen === 'right') {
    return {
      left: clampX(anchor.left + anchor.width + GAP),
      top: clampY(anchor.top + anchor.height / 2 - ph / 2),
      resolvedPlacement: 'right',
    };
  }
  if (chosen === 'left') {
    return {
      left: clampX(anchor.left - pw - GAP),
      top: clampY(anchor.top + anchor.height / 2 - ph / 2),
      resolvedPlacement: 'left',
    };
  }
  if (chosen === 'bottom') {
    return {
      left: clampX(anchor.left + anchor.width / 2 - pw / 2),
      top: clampY(anchor.top + anchor.height + GAP),
      resolvedPlacement: 'bottom',
    };
  }
  return {
    left: clampX(anchor.left + anchor.width / 2 - pw / 2),
    top: clampY(anchor.top - ph - GAP),
    resolvedPlacement: 'top',
  };
}

export const SpotlightOverlay: React.FC<SpotlightOverlayProps> = ({
  isOpen,
  step,
  stepIndex,
  totalSteps,
  isDemoMode,
  isSingleGuide = false,
  onNext,
  onPrev,
  onSkip,
  onClose,
}) => {
  const maskId = useId();
  const popoverRef = useRef<HTMLDivElement>(null);
  const nextBtnRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const [rects, setRects] = useState<SpotlightRect[]>([]);
  const [popoverHeight, setPopoverHeight] = useState<number>(POPOVER_EST_H);
  const [viewport, setViewport] = useState<{ w: number; h: number }>({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 720,
  });

  const recomputeRects = useCallback(() => {
    if (!step) {
      setRects([]);
      return;
    }
    setViewport({ w: window.innerWidth, h: window.innerHeight });
    const ids: string[] = [];
    if (step.target) ids.push(step.target);
    if (step.additionalTargets) ids.push(...step.additionalTargets);

    const measured: SpotlightRect[] = [];
    for (const id of ids) {
      const r = measureTourId(id);
      if (r) measured.push(r);
    }
    setRects(measured);
  }, [step]);

  useLayoutEffect(() => {
    if (!isOpen || !step) return;
    recomputeRects();
    // Re-measure after panel/tab layout transitions settle
    const t1 = window.setTimeout(recomputeRects, 80);
    const t2 = window.setTimeout(recomputeRects, 240);

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(recomputeRects) : null;
    if (ro && step.target) {
      const el = document.querySelector(`[data-tour-id="${step.target}"]`);
      if (el) ro.observe(el);
    }

    window.addEventListener('resize', recomputeRects);
    window.addEventListener('scroll', recomputeRects, true);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      ro?.disconnect();
      window.removeEventListener('resize', recomputeRects);
      window.removeEventListener('scroll', recomputeRects, true);
    };
  }, [isOpen, step, recomputeRects]);

  useLayoutEffect(() => {
    if (!isOpen || !popoverRef.current) return;
    const h = popoverRef.current.getBoundingClientRect().height;
    if (h > 40) setPopoverHeight(h);
  }, [isOpen, step?.id, rects.length]);

  useEffect(() => {
    if (!isOpen) return;
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const raf = requestAnimationFrame(() => nextBtnRef.current?.focus());

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        e.stopPropagation();
        onNext();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        e.stopPropagation();
        if (stepIndex > 0) onPrev();
      } else if (
        e.key === ' ' &&
        (document.activeElement?.tagName !== 'BUTTON' &&
          document.activeElement?.tagName !== 'INPUT')
      ) {
        // Prevent Studio playback Spacebar from firing underneath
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
  }, [isOpen, stepIndex, onNext, onPrev, onClose]);

  if (!isOpen || !step || typeof document === 'undefined') return null;

  const primaryRect = rects[0] ?? null;
  const pos = computePopoverPosition(primaryRect, step.placement ?? 'auto', popoverHeight);
  const progressPct = totalSteps > 0 ? Math.round(((stepIndex + 1) / totalSteps) * 100) : 100;
  const isLast = stepIndex >= totalSteps - 1;
  const bodyText = isDemoMode && step.demoDescription ? step.demoDescription : step.description;

  return createPortal(
    <div
      className="fixed inset-0 z-[10040]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="banimora-tour-step-title"
      aria-describedby="banimora-tour-step-desc"
      data-testid={`onboarding-step-${step.id}`}
    >
      {/* Dimmed Backdrop with SVG Cutout(s) */}
      <svg
        width={viewport.w}
        height={viewport.h}
        className="fixed inset-0 w-full h-full pointer-events-auto"
        onMouseDown={(e) => {
          e.stopPropagation();
        }}
      >
        <defs>
          <mask id={maskId}>
            <rect x="0" y="0" width={viewport.w} height={viewport.h} fill="white" />
            {rects.map((r, i) => (
              <rect
                key={`cut-${i}`}
                x={r.left}
                y={r.top}
                width={r.width}
                height={r.height}
                rx={12}
                ry={12}
                fill="black"
                style={{ transition: 'all 220ms cubic-bezier(0.22, 1, 0.36, 1)' }}
              />
            ))}
          </mask>
        </defs>
        <rect
          x="0"
          y="0"
          width={viewport.w}
          height={viewport.h}
          fill="rgba(15, 23, 42, 0.58)"
          mask={`url(#${maskId})`}
        />
      </svg>

      {/* Subtle Brand Highlight Ring(s) around Spotlight Targets */}
      {rects.map((r, i) => (
        <div
          key={`ring-${i}`}
          className="pointer-events-none fixed rounded-xl border-2 border-indigo-400/95 shadow-[0_0_0_4px_rgba(99,102,241,0.22)] motion-safe:animate-pulse"
          style={{
            left: `${r.left}px`,
            top: `${r.top}px`,
            width: `${r.width}px`,
            height: `${r.height}px`,
            transition: 'all 220ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        />
      ))}

      {/* Smart Popover Card */}
      <div
        ref={popoverRef}
        onMouseDown={(e) => e.stopPropagation()}
        style={{
          left: `${pos.left}px`,
          top: `${pos.top}px`,
          width: `${Math.min(POPOVER_W, viewport.w - VIEWPORT_PAD * 2)}px`,
          transition: 'left 220ms cubic-bezier(0.22, 1, 0.36, 1), top 220ms cubic-bezier(0.22, 1, 0.36, 1)',
        }}
        className="fixed z-[10050] rounded-2xl bg-white border border-slate-200/95 shadow-2xl p-4 text-slate-800"
      >
        {/* Directional Arrow */}
        {pos.resolvedPlacement === 'right' && (
          <div className="hidden sm:block absolute -left-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 rotate-45 bg-white border-l border-b border-slate-200/95" />
        )}
        {pos.resolvedPlacement === 'left' && (
          <div className="hidden sm:block absolute -right-2 top-1/2 -translate-y-1/2 w-3.5 h-3.5 rotate-45 bg-white border-r border-t border-slate-200/95" />
        )}
        {pos.resolvedPlacement === 'bottom' && (
          <div className="hidden sm:block absolute -top-2 left-1/2 -translate-x-1/2 w-3.5 h-3.5 rotate-45 bg-white border-l border-t border-slate-200/95" />
        )}
        {pos.resolvedPlacement === 'top' && (
          <div className="hidden sm:block absolute -bottom-2 left-1/2 -translate-x-1/2 w-3.5 h-3.5 rotate-45 bg-white border-r border-b border-slate-200/95" />
        )}

        {/* Header Row: Icon + Step Badge + Close */}
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-indigo-50 border border-indigo-200/80 text-indigo-600 flex items-center justify-center shrink-0">
              {renderStepIcon(step.icon)}
            </div>
            {!isSingleGuide ? (
              <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-full">
                {stepIndex + 1} / {totalSteps}
              </span>
            ) : (
              <span className="text-[11px] font-bold text-violet-700 bg-violet-50 px-2 py-0.5 rounded-full">
                Özellik Rehberi
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Rehberi kapat"
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>

        {/* Thin Progress Bar */}
        {!isSingleGuide && (
          <div className="w-full h-1 rounded-full bg-slate-100 overflow-hidden mb-3">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-[#e06d53] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        )}

        {/* Title & Description */}
        <h3
          id="banimora-tour-step-title"
          className="text-sm font-extrabold text-slate-900 leading-snug"
        >
          {step.title}
        </h3>
        <p
          id="banimora-tour-step-desc"
          className="mt-1.5 text-xs text-slate-600 leading-relaxed"
        >
          {bodyText}
        </p>

        {/* Optional Tip */}
        {step.tip && (
          <div className="mt-2.5 flex items-start gap-1.5 rounded-xl bg-amber-50/90 border border-amber-200/80 px-2.5 py-2 text-[11px] text-amber-900 leading-snug">
            <Lightbulb size={13} className="text-amber-600 shrink-0 mt-0.5" />
            <span>{step.tip}</span>
          </div>
        )}

        {/* Footer Actions */}
        <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
          {!isSingleGuide ? (
            <button
              type="button"
              onClick={onSkip}
              className="text-[11px] font-semibold text-slate-400 hover:text-slate-700 transition-colors cursor-pointer"
            >
              Turu Atla
            </button>
          ) : (
            <span className="text-[10.5px] text-slate-400">Esc ile kapat</span>
          )}

          <div className="flex items-center gap-1.5">
            {!isSingleGuide && stepIndex > 0 && (
              <button
                type="button"
                onClick={onPrev}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
              >
                <ArrowLeft size={13} />
                <span>Geri</span>
              </button>
            )}
            <button
              ref={nextBtnRef}
              type="button"
              onClick={onNext}
              data-testid="onboarding-next-btn"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-xs transition-colors cursor-pointer"
            >
              <span>{step.ctaLabel || (isLast ? 'Hadi Başlayalım!' : 'Devam Et')}</span>
              {!isLast && !isSingleGuide && <ArrowRight size={13} />}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
