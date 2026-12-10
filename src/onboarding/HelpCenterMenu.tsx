import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronRight,
  Compass,
  HelpCircle,
  Keyboard,
  PlayCircle,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  FEATURE_GUIDES,
  STUDIO_KEYBOARD_SHORTCUTS,
  WHATS_NEW_ITEMS,
} from './tourConfig';
import type { FeatureGuideConfig, TourPersistedState } from './types';

interface HelpCenterMenuProps {
  tourState: TourPersistedState;
  onStartMainTour: (startIndex?: number) => void;
  onStartFeatureGuide: (guide: FeatureGuideConfig) => void;
}

export const HelpCenterMenu: React.FC<HelpCenterMenuProps> = ({
  tourState,
  onStartMainTour,
  onStartFeatureGuide,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [showShortcutsModal, setShowShortcutsModal] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const raf = requestAnimationFrame(() => searchInputRef.current?.focus());
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!showShortcutsModal) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setShowShortcutsModal(false);
      }
    };
    window.addEventListener('keydown', handleKey, true);
    return () => window.removeEventListener('keydown', handleKey, true);
  }, [showShortcutsModal]);

  const canResume =
    (tourState.status === 'in_progress' || tourState.status === 'dismissed') &&
    tourState.currentStep > 0;

  const filteredGuides = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('tr-TR');
    if (!q) return FEATURE_GUIDES;
    return FEATURE_GUIDES.filter(
      (g) =>
        g.title.toLocaleLowerCase('tr-TR').includes(q) ||
        g.category.toLocaleLowerCase('tr-TR').includes(q) ||
        g.keywords.some((k) => k.toLocaleLowerCase('tr-TR').includes(q))
    );
  }, [query]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        data-testid="header-help-center-btn"
        aria-expanded={isOpen}
        aria-haspopup="menu"
        title="Banimora Rehber Merkezi"
        className={`flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
          isOpen
            ? 'bg-indigo-50 text-indigo-700 border-indigo-300'
            : 'bg-white hover:bg-slate-50 text-slate-600 border-slate-200'
        }`}
      >
        <HelpCircle size={14} className="text-indigo-600" />
        <span className="hidden xl:inline">Rehber</span>
      </button>

      {isOpen && (
        <div
          role="menu"
          data-testid="help-center-dropdown"
          className="absolute right-0 top-full mt-2 w-80 max-h-[78vh] flex flex-col rounded-2xl bg-white border border-slate-200/95 shadow-2xl z-[9000] overflow-hidden"
        >
          {/* Header & Search */}
          <div className="p-3 border-b border-slate-100 bg-slate-50/70 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                <Compass size={14} className="text-indigo-600" />
                Banimora Rehber Merkezi
              </span>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Rehber menüsünü kapat"
                className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 cursor-pointer"
              >
                <X size={13} />
              </button>
            </div>
            <div className="relative">
              <Search
                size={13}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Özellik ara (3D, büyüteç, kamera, MP4...)"
                className="w-full pl-8 pr-7 py-1.5 text-[11.5px] bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X size={12} />
                </button>
              )}
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto p-2 space-y-3">
            {/* Section 1: Başlangıç */}
            {!query.trim() && (
              <div className="space-y-1">
                <div className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Başlangıç
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    onStartMainTour(0);
                  }}
                  data-testid="help-start-tour-btn"
                  className="w-full px-2.5 py-2 rounded-xl flex items-center justify-between gap-2 bg-indigo-50/70 hover:bg-indigo-100/80 text-indigo-800 text-xs font-bold transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Sparkles size={14} className="text-indigo-600" />
                    <span>Stüdyoyu Keşfet (9 Adım)</span>
                  </span>
                  <ChevronRight size={14} className="text-indigo-400" />
                </button>

                {canResume && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsOpen(false);
                      onStartMainTour(tourState.currentStep);
                    }}
                    data-testid="help-resume-tour-btn"
                    className="w-full px-2.5 py-1.5 rounded-xl flex items-center justify-between gap-2 hover:bg-amber-50 text-amber-800 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <span className="flex items-center gap-2">
                      <PlayCircle size={14} className="text-amber-600" />
                      <span>Kaldığın Yerden Devam Et (Adım {tourState.currentStep + 1})</span>
                    </span>
                    <ChevronRight size={13} className="text-amber-400" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setIsOpen(false);
                    setShowShortcutsModal(true);
                  }}
                  className="w-full px-2.5 py-1.5 rounded-xl flex items-center justify-between gap-2 hover:bg-slate-100 text-slate-700 text-xs font-medium transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Keyboard size={14} className="text-slate-500" />
                    <span>Klavye Kısayolları</span>
                  </span>
                  <ChevronRight size={13} className="text-slate-400" />
                </button>
              </div>
            )}

            {/* Section 2: Özellik Rehberleri */}
            <div className="space-y-0.5">
              <div className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center justify-between">
                <span>Özellik Rehberleri</span>
                <span className="font-mono text-slate-400">{filteredGuides.length}</span>
              </div>
              {filteredGuides.length === 0 ? (
                <p className="px-2.5 py-3 text-[11px] text-slate-400 text-center">
                  Aramanızla eşleşen özellik bulunamadı.
                </p>
              ) : (
                filteredGuides.map((guide) => (
                  <button
                    key={guide.id}
                    type="button"
                    onClick={() => {
                      setIsOpen(false);
                      onStartFeatureGuide(guide);
                    }}
                    className="w-full px-2.5 py-1.5 rounded-lg flex items-center justify-between gap-2 hover:bg-slate-100 text-left text-[11.5px] text-slate-700 hover:text-indigo-700 transition-colors cursor-pointer"
                  >
                    <span className="truncate font-medium">{guide.title}</span>
                    <span className="text-[9.5px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 font-semibold shrink-0">
                      {guide.category}
                    </span>
                  </button>
                ))
              )}
            </div>

            {/* Section 3: Banimora'da Neler Yeni? */}
            {!query.trim() && WHATS_NEW_ITEMS.length > 0 && (
              <div className="pt-2 border-t border-slate-100 space-y-1.5">
                <div className="px-2 text-[10px] font-bold uppercase tracking-wider text-[#e06d53] flex items-center gap-1">
                  <Sparkles size={11} />
                  <span>Banimora'da Neler Yeni?</span>
                </div>
                {WHATS_NEW_ITEMS.map((item) => {
                  const targetGuide = FEATURE_GUIDES.find((g) => g.id === item.featureGuideId);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        if (!targetGuide) return;
                        setIsOpen(false);
                        onStartFeatureGuide(targetGuide);
                      }}
                      className="w-full p-2 rounded-xl bg-orange-50/50 hover:bg-orange-50 border border-orange-200/60 text-left transition-colors cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-[11.5px] font-bold text-slate-800">
                          {item.title}
                        </span>
                        <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-full bg-[#e06d53] text-white shrink-0">
                          {item.version}
                        </span>
                      </div>
                      <p className="text-[10.5px] text-slate-600 mt-0.5 leading-snug">
                        {item.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Keyboard Shortcuts Reference Modal */}
      {showShortcutsModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Klavye Kısayolları"
            className="fixed inset-0 z-[10060] flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) setShowShortcutsModal(false);
            }}
          >
            <div
              onMouseDown={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl bg-white border border-slate-200 shadow-2xl p-5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                  <Keyboard size={16} className="text-indigo-600" />
                  Klavye Kısayolları
                </h3>
                <button
                  type="button"
                  onClick={() => setShowShortcutsModal(false)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <X size={15} />
                </button>
              </div>
              <div className="divide-y divide-slate-100">
                {STUDIO_KEYBOARD_SHORTCUTS.map((sc) => (
                  <div
                    key={sc.keys}
                    className="py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="text-slate-600">{sc.label}</span>
                    <kbd className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 font-mono text-[10.5px] font-bold text-slate-800 shrink-0">
                      {sc.keys}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
