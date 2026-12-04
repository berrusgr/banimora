import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronRight, Play, Search, Sparkles, Star, AlertTriangle, X } from 'lucide-react';
import type { CanvasObject, CharacterConfig } from '../types/studio';
import {
  ALL_SMART_ACTION_PACKAGES,
  getSmartActionCountsByCategory,
  searchSmartActionPackages,
  SMART_ACTION_CATEGORIES,
  type SmartActionCategoryId,
  type SmartActionPackage,
} from '../data/smartActionPackages';
import {
  loadFavoritePresetIds,
  loadRecentPresetIds,
  recordRecentPresetId,
  toggleFavoritePresetId,
} from '../utils/motionPackageStorage';
import type { SmartActionApplyMode } from '../utils/smartActionApplier';
import { buildCharacterRigProfile } from '../rig/rigProfiles';
import { ArticulatedCharacterRig } from './ArticulatedCharacterRig';

export interface SmartActionLibrarySectionProps {
  selectedObject: CanvasObject;
  charConfig: CharacterConfig;
  onApplySmartAction: (
    characterId: string,
    pkg: SmartActionPackage,
    mode: SmartActionApplyMode
  ) => void;
  pendingSmartActionTrial?: { characterId: string; pkgId: string } | null;
  onConfirmSmartAction?: () => void;
  onCancelSmartAction?: () => void;
}

type FilterMode = SmartActionCategoryId | 'all' | 'favorites' | 'recent';

export const SmartActionLibrarySection: React.FC<SmartActionLibrarySectionProps> = ({
  selectedObject,
  charConfig,
  onApplySmartAction,
  pendingSmartActionTrial,
  onConfirmSmartAction,
  onCancelSmartAction,
}) => {
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterMode>('all');
  const [selectedPkgId, setSelectedPkgId] = useState<string | null>(null);
  const [previewPlaying, setPreviewPlaying] = useState(true);
  const [previewTime, setPreviewTime] = useState(0);
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => loadFavoritePresetIds());
  const [recentIds, setRecentIds] = useState<string[]>(() => loadRecentPresetIds());
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const categoryCounts = useMemo(() => getSmartActionCountsByCategory(), []);
  const rigProfile = useMemo(
    () => buildCharacterRigProfile(charConfig, selectedObject.assetId),
    [charConfig, selectedObject.assetId]
  );

  // Sync selected package if an external pending trial exists for this character
  const activeTrialPkgId =
    pendingSmartActionTrial?.characterId === selectedObject.id
      ? pendingSmartActionTrial.pkgId
      : null;

  const effectiveSelectedId = selectedPkgId ?? activeTrialPkgId;

  // Close picker with Escape key
  useEffect(() => {
    if (!isPickerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsPickerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isPickerOpen]);

  // Run lightweight preview animation ONLY while picker modal is open AND an action is selected
  useEffect(() => {
    if (!isPickerOpen || !previewPlaying || !effectiveSelectedId) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      setPreviewTime(((now - start) / 1000) % 4);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isPickerOpen, previewPlaying, effectiveSelectedId]);

  const filteredActions = useMemo(() => {
    if (filter === 'favorites') {
      const favSet = new Set(favoriteIds);
      return searchSmartActionPackages(query, 'all').filter(
        (p) => favSet.has(p.id) || (p.sourcePresetId && favSet.has(p.sourcePresetId))
      );
    }
    if (filter === 'recent') {
      const recOrder = new Map(recentIds.map((id, idx) => [id, idx]));
      return searchSmartActionPackages(query, 'all')
        .filter((p) => recOrder.has(p.id) || (p.sourcePresetId && recOrder.has(p.sourcePresetId)))
        .sort((a, b) => {
          const ia = recOrder.get(a.id) ?? recOrder.get(a.sourcePresetId ?? '') ?? 999;
          const ib = recOrder.get(b.id) ?? recOrder.get(b.sourcePresetId ?? '') ?? 999;
          return ia - ib;
        });
    }
    return searchSmartActionPackages(query, filter);
  }, [filter, query, favoriteIds, recentIds]);

  const selectedPkg = useMemo(
    () =>
      effectiveSelectedId
        ? ALL_SMART_ACTION_PACKAGES.find((p) => p.id === effectiveSelectedId) ?? null
        : null,
    [effectiveSelectedId]
  );

  const previewConfig = useMemo<CharacterConfig>(() => {
    if (!selectedPkg) return charConfig;
    return {
      ...charConfig,
      pose: selectedPkg.pose,
      headDirection: selectedPkg.headDirection ?? charConfig.headDirection ?? 'center',
      expression: charConfig.expression,
    };
  }, [charConfig, selectedPkg]);

  const handleToggleFavorite = (e: React.MouseEvent, pkg: SmartActionPackage) => {
    e.stopPropagation();
    const key = pkg.sourcePresetId ?? pkg.id;
    const next = toggleFavoritePresetId(key);
    setFavoriteIds(next);
  };

  const hasPendingTrial = pendingSmartActionTrial?.characterId === selectedObject.id;

  const handleSelectPackage = (pkg: SmartActionPackage) => {
    setSelectedPkgId(pkg.id);
    if (hasPendingTrial && pendingSmartActionTrial?.pkgId !== pkg.id) {
      onApplySmartAction(selectedObject.id, pkg, 'prepare-scene');
      setFeedbackMsg(`“${pkg.title}” sahnede önizleniyor — onaylamak için Uygula'ya basın.`);
      window.setTimeout(() => setFeedbackMsg(null), 2600);
    }
  };

  const handleApply = (mode: SmartActionApplyMode, pkgOverride?: SmartActionPackage) => {
    const targetPkg = pkgOverride ?? selectedPkg;
    if (!targetPkg) return;
    const key = targetPkg.sourcePresetId ?? targetPkg.id;
    const nextRecent = recordRecentPresetId(key);
    setRecentIds(nextRecent);
    onApplySmartAction(selectedObject.id, targetPkg, mode);
    setIsPickerOpen(false);
    setFeedbackMsg(
      mode === 'prepare-scene'
        ? `“${targetPkg.title}” sahnede önizleniyor — onaylamak için Uygula'ya basın.`
        : `“${targetPkg.title}” hareketi karaktere eklendi.`
    );
    window.setTimeout(() => setFeedbackMsg(null), 2600);
  };

  const visibleList = filteredActions.slice(0, 60);

  return (
    <div className="space-y-2">
      {/* Compact Trigger Button in Right Inspector */}
      <button
        type="button"
        onClick={() => setIsPickerOpen(true)}
        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/80 hover:bg-indigo-50/60 hover:border-indigo-300 transition-all flex items-center justify-between gap-2 text-left cursor-pointer group"
      >
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
            {selectedPkg ? (
              <span className="text-sm leading-none">{selectedPkg.iconEmoji}</span>
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
          </div>
          <div className="min-w-0">
            <div className="text-[11.5px] font-bold text-slate-800 truncate">
              {selectedPkg ? selectedPkg.title : 'Akıllı Eylem Seç'}
            </div>
            <div className="text-[10px] text-slate-500 truncate">
              {selectedPkg
                ? 'Değiştirmek için tıklayın'
                : `${ALL_SMART_ACTION_PACKAGES.length} hazır sahne ve hareket`}
            </div>
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-600 shrink-0 transition-colors" />
      </button>

      {/* Rig Compatibility Banner if Unsupported */}
      {!rigProfile.isSupported && (
        <div className="flex items-start gap-1.5 p-2 rounded-lg bg-amber-50 border border-amber-200 text-[10px] text-amber-900">
          <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
          <span>
            Bu karakter gelişmiş iskelet ve soket bağlantılarını tam desteklemiyor; yalnızca uyumlu temel pozlar uygulanır.
          </span>
        </div>
      )}

      {/* Active Selection / Pending Trial Compact Bar */}
      {selectedPkg && (
        <div className="p-2 rounded-xl bg-white border border-slate-200 space-y-2">
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-[10.5px] text-slate-600 line-clamp-1 flex-1">
              {selectedPkg.description}
            </span>
            {!hasPendingTrial && (
              <button
                type="button"
                onClick={() => setSelectedPkgId(null)}
                title="Seçimi temizle"
                className="p-0.5 rounded text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer shrink-0"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {hasPendingTrial ? (
            <div className="p-2 rounded-lg bg-amber-50 border border-amber-300 space-y-1.5">
              <div className="text-[10px] font-semibold text-amber-900 flex items-center justify-between gap-1">
                <span>Onay bekleyen deneme sahnede</span>
                <span className="px-1.5 py-0.5 rounded bg-amber-200/70 text-[9px] font-bold">
                  Önizleme
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onConfirmSmartAction?.();
                    setFeedbackMsg(`“${selectedPkg.title}” sahneye kalıcı olarak uygulandı.`);
                    window.setTimeout(() => setFeedbackMsg(null), 2600);
                  }}
                  className="py-1.5 px-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center justify-center gap-1 shadow-xs transition-all cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Uygula</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onCancelSmartAction?.();
                    setSelectedPkgId(null);
                    setFeedbackMsg('Onaylanmamış deneme sahneden kaldırıldı.');
                    window.setTimeout(() => setFeedbackMsg(null), 2200);
                  }}
                  className="py-1.5 px-2 rounded-lg bg-white hover:bg-rose-50 border border-rose-300 text-rose-700 text-[11px] font-semibold flex items-center justify-center gap-1 transition-all cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>Vazgeç</span>
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => handleApply('prepare-scene')}
              className="w-full py-1.5 px-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold flex items-center justify-center gap-1.5 shadow-xs transition-all cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Sahnede Dene</span>
            </button>
          )}
        </div>
      )}

      {feedbackMsg && (
        <div className="flex items-center gap-1 text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-md px-2 py-1">
          <Check className="w-3 h-3 shrink-0" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      {/* Floating Compact Picker Popover beside Right Inspector */}
      {isPickerOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <>
            <div
              className="fixed inset-0 z-[119] bg-transparent"
              onClick={() => setIsPickerOpen(false)}
            />
            <div
              className="fixed top-16 right-4 sm:right-[308px] z-[120] w-[calc(100vw-2rem)] max-w-[440px] max-h-[76vh] bg-white/98 rounded-2xl shadow-2xl border border-slate-200/90 overflow-hidden flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between gap-2 bg-slate-50/70">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-[13px] font-bold text-slate-900 leading-tight">
                      Akıllı Eylemler
                    </h3>
                    <p className="text-[10.5px] text-slate-500">
                      Bir eylem seçip önizleyin veya doğrudan sahnede deneyin
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsPickerOpen(false)}
                  aria-label="Kapat"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Search & Category Filter */}
              <div className="px-4 pt-3 pb-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 border-b border-slate-100">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    autoFocus
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Eylem ara (ör. bilgisayar, kitap, tahta)..."
                    className="w-full pl-8 pr-7 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-[11.5px] text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-indigo-400 focus:bg-white"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
                <select
                  value={filter}
                  onChange={(e) => setFilter(e.target.value as FilterMode)}
                  aria-label="Eylem Kategorisi"
                  className="sm:w-48 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-[11.5px] font-semibold text-slate-700 focus:outline-none focus:border-indigo-400 cursor-pointer"
                >
                  <option value="all">Tüm Eylemler ({ALL_SMART_ACTION_PACKAGES.length})</option>
                  <option value="favorites">⭐ Favoriler ({favoriteIds.length})</option>
                  <option value="recent">🕒 Son Kullanılanlar ({recentIds.length})</option>
                  {SMART_ACTION_CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.emoji} {cat.label} ({categoryCounts[cat.id] ?? 0})
                    </option>
                  ))}
                </select>
              </div>

              {/* Scrollable Grid inside Modal */}
              <div className="p-3 overflow-y-auto flex-1 min-h-[220px] max-h-[340px]">
                {visibleList.length === 0 ? (
                  <div className="text-[11.5px] text-slate-400 text-center py-10">
                    Aramanızla eşleşen eylem bulunamadı.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {visibleList.map((pkg) => {
                      const isSelected = selectedPkg?.id === pkg.id;
                      const favKey = pkg.sourcePresetId ?? pkg.id;
                      const isFav = favoriteIds.includes(favKey) || favoriteIds.includes(pkg.id);
                      return (
                        <div
                          key={pkg.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => handleSelectPackage(pkg)}
                          onDoubleClick={() => handleApply('prepare-scene', pkg)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              handleSelectPackage(pkg);
                            }
                          }}
                          className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                            isSelected
                              ? 'border-indigo-500 bg-indigo-50/80 ring-1 ring-indigo-500/30 shadow-xs'
                              : 'bg-white hover:border-indigo-300 hover:bg-slate-50/70 border-slate-200'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-1.5">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-base leading-none shrink-0">{pkg.iconEmoji}</span>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1">
                                  <span className="text-[11.5px] font-bold text-slate-800 truncate">
                                    {pkg.title}
                                  </span>
                                  {pkg.isFeatured && (
                                    <span className="px-1.5 py-0.2 rounded text-[8.5px] font-bold shrink-0 bg-indigo-100 text-indigo-700">
                                      Sahne
                                    </span>
                                  )}
                                </div>
                                <p className="text-[10px] text-slate-500 line-clamp-1">
                                  {pkg.description}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={(e) => handleToggleFavorite(e, pkg)}
                              title={isFav ? 'Favorilerden çıkar' : 'Favorilere ekle'}
                              className="p-1 rounded hover:bg-slate-200/70 cursor-pointer shrink-0"
                            >
                              <Star
                                className={`w-3.5 h-3.5 ${
                                  isFav ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                                }`}
                              />
                            </button>
                          </div>

                          {pkg.sceneRequirements.length > 0 && (
                            <div className="mt-1.5 flex flex-wrap gap-1">
                              {pkg.sceneRequirements.slice(0, 3).map((req) => (
                                <span
                                  key={req.assetId}
                                  className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-50 border border-slate-200 text-[9px] text-slate-600"
                                >
                                  <span>{req.iconEmoji}</span>
                                  <span>{req.label}</span>
                                </span>
                              ))}
                              {pkg.sceneRequirements.length > 3 && (
                                <span className="px-1.5 py-0.5 rounded bg-slate-100 text-[9px] font-semibold text-slate-500">
                                  +{pkg.sceneRequirements.length - 3}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Modal Footer: Preview & Apply (only when an action is selected) */}
              <div className="px-4 py-3 border-t border-slate-100 bg-slate-50/80">
                {selectedPkg ? (
                  <div className="flex items-center gap-3">
                    <div className="w-14 h-14 rounded-xl bg-white border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                      <ArticulatedCharacterRig
                        assetId={selectedObject.assetId}
                        config={previewConfig}
                        animTime={previewTime}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[12px] font-bold text-slate-800 truncate">
                          {selectedPkg.iconEmoji} {selectedPkg.title}
                        </span>
                        <button
                          type="button"
                          onClick={() => setPreviewPlaying((p) => !p)}
                          className="text-[10px] font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-0.5 cursor-pointer shrink-0"
                        >
                          <Play className="w-2.5 h-2.5" />
                          {previewPlaying ? 'Durdur' : 'Oynat'}
                        </button>
                      </div>
                      <p className="text-[10px] text-slate-500 line-clamp-2 mt-0.5">
                        {selectedPkg.description}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleApply('prepare-scene')}
                      className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-[11.5px] font-bold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer shrink-0"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Sahnede Dene</span>
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>Önizlemek için yukarıdan bir akıllı eylem seçin.</span>
                    <button
                      type="button"
                      onClick={() => setIsPickerOpen(false)}
                      className="px-3 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-semibold cursor-pointer"
                    >
                      Kapat
                    </button>
                  </div>
                )}
              </div>
            </div>
          </>,
          document.body
        )}
    </div>
  );
};
