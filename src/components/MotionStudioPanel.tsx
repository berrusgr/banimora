import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Eye,
  FlipHorizontal2,
  Heart,
  Layers,
  Play,
  Plus,
  Save,
  Search,
  Sliders,
  Sparkles,
  Square,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import type {
  RigBodyMaskId,
  RigLayerStage,
} from '../types/rigStandard';
import type {
  CanvasObject,
  ChannelKeyframe,
  CharacterChannelId,
  CharacterConfig,
  CharacterExpressionType,
  CharacterMotionClip,
  CharacterTimelineData,
  HeadDirectionType,
  KeyframeInterpolation,
  MotionCategoryId,
  MotionRepeatMode,
  PoseCategoryId,
  SavedCharacterPose,
  SavedMotionPackage,
  StageMotionPreviewRequest,
} from '../types/studio';
import {
  buildPoseMotionClip,
  BUILT_IN_POSES,
  captureCurrentCharacterPose,
  checkPoseCompatibility,
  POSE_CATEGORY_LABELS,
} from '../data/posePresets';
import {
  duplicateSavedPose,
  loadSavedPoses,
  saveUserPoses,
} from '../utils/poseStorage';
import {
  getMotionPresetById,
  getMotionPresetCountsByCategory,
  MOTION_PRESETS,
  searchMotionPresets,
  type MotionPresetDefinition,
} from '../data/motionPresets';
import {
  checkMotionMaskCompatibility,
  MOTION_CATEGORY_LABELS,
} from '../rig/motionRetarget';
import { buildCharacterRigProfile } from '../rig/rigProfiles';
import {
  detectObjectMotionConflicts,
  evaluateMotionClipsToRigLayers,
} from '../utils/timelineRigBridge';
import {
  alignMotionClipToPreviousEnd,
  cycleMotionClipRepeatMode,
  moveMotionClip,
  updateMotionClipTiming,
} from '../utils/motionClipSequencing';
import {
  buildSavedMotionPackageFromCharacter,
  instantiateMotionPackageClips,
  loadFavoritePresetIds,
  loadRecentPresetIds,
  loadSavedMotionPackages,
  recordRecentPresetId,
  saveMotionPackages,
  toggleFavoritePresetId,
} from '../utils/motionPackageStorage';
import {
  ArticulatedCharacterRig,
  DEFAULT_CHARACTER_CONFIGS,
} from './ArticulatedCharacterRig';

export interface MotionStudioPanelProps {
  selectedObject: CanvasObject;
  sceneDuration: number;
  currentTime: number;
  selectedMotionClipId?: string | null;
  onSelectMotionClip?: (clipId: string | null) => void;
  onUpdateObject: (id: string, patch: Partial<CanvasObject>) => void;
  onEnsureMotionProp?: (characterId: string, presetId: string) => string | null;
  onOpenAdvancedTimeline?: () => void;
  stageMotionPreview?: StageMotionPreviewRequest | null;
  onStageMotionPreviewChange?: (preview: StageMotionPreviewRequest | null) => void;
  rightOffsetPx?: number;
  smartActionsContent?: React.ReactNode;
}

type StudioTab = 'library' | 'poses' | 'actions' | 'combos';

const CHANNEL_LABELS: Record<CharacterChannelId, string> = {
  root: 'Root / Sahne',
  torso: 'Gövde',
  headNeck: 'Baş ve Boyun',
  leftArm: 'Sol Kol',
  rightArm: 'Sağ Kol',
  leftLeg: 'Sol Bacak',
  rightLeg: 'Sağ Bacak',
  expression: 'Yüz İfadesi',
  lipSync: 'Lip-Sync',
  ikTargets: 'IK Hedefleri',
  socketAttachments: 'Nesne Bağlantıları',
};

const RIG_MASK_LABELS: Record<RigBodyMaskId, string> = {
  full: 'Tüm Vücut',
  'lower-body': 'Alt Gövde (Bacaklar)',
  'upper-body': 'Üst Gövde',
  'torso-only': 'Yalnızca Gövde',
  'both-arms': 'Her İki Kol',
  'left-arm': 'Sol Kol',
  'right-arm': 'Sağ Kol',
  'head-only': 'Yalnızca Baş',
};

const RIG_STAGE_LABELS: Record<RigLayerStage, string> = {
  L1_LOCOMOTION: 'L1: Temel / Yürüme',
  L2_GESTURE_AND_IK: 'L2: Jest / El & Kol',
  L3_PROCEDURAL: 'L3: İnce / Bakış',
};

interface MotionClipCardProps {
  clip: CharacterMotionClip;
  index: number;
  totalCount: number;
  sceneDuration: number;
  motionPath?: CanvasObject['motionPath'];
  isSelected?: boolean;
  onSelect?: (clipId: string) => void;
  onUpdate: (clipId: string, patch: Partial<CharacterMotionClip>) => void;
  onUpdateTiming: (clipId: string, patch: { startTime?: number; duration?: number }) => void;
  onMove: (clipId: string, direction: 'up' | 'down') => void;
  onAlignToPrevious: (clipId: string) => void;
  onRemove: (clipId: string) => void;
}

const MotionClipCard: React.FC<MotionClipCardProps> = ({
  clip,
  index,
  totalCount,
  sceneDuration,
  motionPath,
  isSelected = false,
  onSelect,
  onUpdate,
  onUpdateTiming,
  onMove,
  onAlignToPrevious,
  onRemove,
}) => {
  const [showDetails, setShowDetails] = useState(false);

  return (
    <div
      data-motion-clip-card-id={clip.id}
      data-selected={isSelected ? 'true' : 'false'}
      onClick={() => onSelect?.(clip.id)}
      className={`rounded-lg border p-2 space-y-1.5 transition-colors ${clip.enabled === false
          ? 'bg-slate-50 border-slate-200 opacity-65'
          : isSelected
            ? 'bg-indigo-50/40 border-indigo-400 ring-2 ring-indigo-500/25'
            : 'bg-white border-slate-200'
        }`}
    >
      <div className="flex items-center justify-between gap-1">
        <label className="flex items-center gap-1.5 min-w-0 cursor-pointer">
          <input
            type="checkbox"
            checked={clip.enabled !== false}
            onChange={(e) => onUpdate(clip.id, { enabled: e.target.checked })}
            className="accent-indigo-600 shrink-0"
            title="Klibi aktif/pasif yap"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <div className="text-[11px] font-semibold text-slate-800 truncate">
                {clip.name ?? clip.presetId}
              </div>
              {(clip.clipKind === 'pose' || clip.poseBones !== undefined) && (
                <span className="px-1.5 py-0.2 rounded bg-teal-100 text-teal-800 text-[8.5px] font-bold shrink-0">
                  Poz
                </span>
              )}
            </div>
            <div className="text-[9.5px] text-slate-500 truncate">
              {CHANNEL_LABELS[clip.channelId]} • {clip.startTime.toFixed(1)}s –{' '}
              {(clip.startTime + clip.duration).toFixed(1)}s
            </div>
          </div>
        </label>
        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            disabled={index === 0}
            onClick={() => onMove(clip.id, 'up')}
            className="p-0.5 rounded text-slate-500 hover:bg-slate-200/70 disabled:opacity-30 cursor-pointer disabled:cursor-default"
            title="Yukarı taşı"
          >
            <ChevronUp className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={index === totalCount - 1}
            onClick={() => onMove(clip.id, 'down')}
            className="p-0.5 rounded text-slate-500 hover:bg-slate-200/70 disabled:opacity-30 cursor-pointer disabled:cursor-default"
            title="Aşağı taşı"
          >
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onRemove(clip.id)}
            className="p-1 rounded text-rose-500 hover:bg-rose-50 cursor-pointer"
            title="Hareketi kaldır"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="flex items-center gap-1 pt-0.5">
        <span className="text-[9.5px] font-medium text-slate-500 shrink-0">Kafa:</span>
        {(
          [
            { id: undefined, label: 'Normal', title: 'Karakterin normal kafa yönünü kullan' },
            { id: 'left' as const, label: '← Sol', title: 'Bu klipte sola baksın' },
            { id: 'center' as const, label: '● Orta', title: 'Bu klipte karşıya baksın' },
            { id: 'right' as const, label: 'Sağ →', title: 'Bu klipte sağa baksın' },
          ] as const
        ).map((opt) => {
          const isCur = (clip.poseLookDirection ?? undefined) === opt.id;
          return (
            <button
              key={opt.label}
              type="button"
              onClick={() => onUpdate(clip.id, { poseLookDirection: opt.id })}
              title={opt.title}
              className={`px-1.5 py-0.5 rounded border text-[9px] font-semibold transition-colors cursor-pointer ${isCur
                  ? 'bg-amber-500 text-white border-amber-500'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-amber-50 hover:border-amber-200'
                }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-1.5 flex-wrap">
        <button
          type="button"
          onClick={() => onUpdate(clip.id, { mirrored: !clip.mirrored })}
          className={`px-1.5 py-0.5 rounded border text-[9.5px] font-medium flex items-center gap-1 cursor-pointer ${clip.mirrored
              ? 'bg-indigo-600 text-white border-indigo-600'
              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
        >
          <FlipHorizontal2 className="w-2.5 h-2.5" />
          <span>Aynala</span>
        </button>
        <button
          type="button"
          onClick={() => {
            const nextMode = cycleMotionClipRepeatMode(clip.repeatMode);
            onUpdate(clip.id, {
              repeatMode: nextMode,
              repeatCount: nextMode === 'count' ? (clip.repeatCount ?? 2) : clip.repeatCount,
            });
          }}
          className={`px-1.5 py-0.5 rounded border text-[9.5px] font-medium cursor-pointer ${clip.repeatMode === 'loop'
              ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
              : clip.repeatMode === 'count'
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-white text-slate-600 border-slate-200'
            }`}
        >
          {clip.repeatMode === 'loop'
            ? 'Döngü Açık'
            : clip.repeatMode === 'count'
              ? `${clip.repeatCount ?? 2}x Tekrar`
              : 'Tek Sefer'}
        </button>
        {clip.repeatMode === 'count' && (
          <input
            type="number"
            min={1}
            max={20}
            step={1}
            value={clip.repeatCount ?? 2}
            onChange={(e) => {
              const val = parseInt(e.target.value, 10);
              if (!Number.isFinite(val)) return;
              onUpdate(clip.id, { repeatCount: Math.max(1, Math.min(20, val)) });
            }}
            className="w-10 rounded border border-emerald-200 bg-white px-1 py-0.5 text-[9.5px] font-mono text-emerald-800 text-center"
            title="Tekrar sayısı"
          />
        )}
        {index > 0 && (
          <button
            type="button"
            onClick={() => onAlignToPrevious(clip.id)}
            className="px-1.5 py-0.5 rounded border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[9.5px] font-semibold cursor-pointer"
            title="Başlangıcı önceki animasyonun bitişine hizala"
          >
            Öncekine Hizala
          </button>
        )}
      </div>

      <div className="flex items-center gap-2 pt-0.5 border-t border-slate-200/70 flex-wrap">
        <label className="text-[9.5px] text-slate-500 flex items-center gap-1">
          <span>Başl. (sn):</span>
          <input
            type="number"
            min={0}
            max={Math.max(0, sceneDuration - 0.4)}
            step={0.5}
            value={Number(clip.startTime.toFixed(1))}
            onChange={(e) => {
              const val = parseFloat(e.target.value);
              if (!Number.isFinite(val)) return;
              onUpdateTiming(clip.id, { startTime: val });
            }}
            className="w-12 rounded border border-slate-200 bg-white px-1 py-0.5 text-[10px] font-mono text-slate-800 text-center"
          />
        </label>
        <label className="text-[9.5px] text-slate-500 flex items-center gap-1">
          <span>Süre (sn):</span>
          <input
            type="number"
            min={0.4}
            max={Math.max(0.5, sceneDuration - clip.startTime)}
            step={0.5}
            value={Number(clip.duration.toFixed(1))}
            onChange={(e) => {
              const val = parseFloat(e.target.value);
              if (!Number.isFinite(val)) return;
              onUpdateTiming(clip.id, { duration: val });
            }}
            className="w-12 rounded border border-slate-200 bg-white px-1 py-0.5 text-[10px] font-mono text-slate-800 text-center"
          />
        </label>
        {motionPath?.enabled && (
          <button
            type="button"
            onClick={() => {
              const nextStart = Math.max(0, Math.min(sceneDuration - 0.4, motionPath.startTime));
              const nextDur = Math.max(0.4, Math.min(sceneDuration - nextStart, motionPath.duration));
              onUpdate(clip.id, {
                startTime: nextStart,
                duration: nextDur,
                repeatMode: 'loop',
              });
            }}
            className="px-1.5 py-0.5 rounded border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 text-[9.5px] font-semibold cursor-pointer"
            title="Hareketin başlangıç ve süresini Hareket Yolu ile eşitle"
          >
            Yola Eşitle
          </button>
        )}
        <button
          type="button"
          onClick={() =>
            onUpdate(clip.id, {
              startTime: 0,
              duration: sceneDuration,
              repeatMode: 'loop',
            })
          }
          className="ml-auto px-1.5 py-0.5 rounded border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100 text-indigo-700 text-[9.5px] font-semibold cursor-pointer"
          title="Hareketi tüm sahne süresine yay"
        >
          Sahneye Yay
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2 text-[9px] pt-0.5">
        <label className="space-y-0.5">
          <span className="text-slate-500">Hız: {(clip.speed ?? 1).toFixed(1)}x</span>
          <input
            type="range"
            min={0.4}
            max={2.2}
            step={0.1}
            value={clip.speed ?? 1}
            onChange={(e) => onUpdate(clip.id, { speed: Number(e.target.value) })}
            className="w-full accent-indigo-600 cursor-pointer"
          />
        </label>
        <label className="space-y-0.5">
          <span className="text-slate-500">
            Ağırlık: {Math.round((clip.weight ?? 1) * 100)}%
          </span>
          <input
            type="range"
            min={0.1}
            max={1}
            step={0.05}
            value={clip.weight ?? 1}
            onChange={(e) => onUpdate(clip.id, { weight: Number(e.target.value) })}
            className="w-full accent-indigo-600 cursor-pointer"
          />
        </label>
      </div>

      <div className="pt-0.5 border-t border-slate-100">
        <button
          type="button"
          onClick={() => setShowDetails((v) => !v)}
          className="text-[9.5px] font-semibold text-slate-500 hover:text-indigo-700 flex items-center gap-1 cursor-pointer"
        >
          {showDetails ? (
            <ChevronUp className="w-3 h-3" />
          ) : (
            <ChevronDown className="w-3 h-3" />
          )}
          <span>Ayrıntılar</span>
        </button>

        {showDetails && (
          <div className="mt-1.5 space-y-1.5 rounded bg-slate-50 border border-slate-200/80 p-1.5 text-[9.5px]">
            <div className="grid grid-cols-3 gap-1.5">
              <label className="space-y-0.5">
                <span className="text-slate-500 block">Giriş (sn)</span>
                <input
                  type="number"
                  min={0}
                  max={1}
                  step={0.05}
                  value={Number((clip.blendInSec ?? 0.1).toFixed(2))}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    if (!Number.isFinite(val)) return;
                    onUpdate(clip.id, { blendInSec: Math.max(0, Math.min(1, val)) });
                  }}
                  className="w-full rounded border border-slate-200 bg-white px-1 py-0.5 text-[9.5px] font-mono text-slate-800 text-center"
                />
              </label>
              <label className="space-y-0.5">
                <span className="text-slate-500 block">Çıkış (sn)</span>
                <input
                  type="number"
                  min={0}
                  max={1}
                  step={0.05}
                  value={Number((clip.blendOutSec ?? 0.1).toFixed(2))}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    if (!Number.isFinite(val)) return;
                    onUpdate(clip.id, { blendOutSec: Math.max(0, Math.min(1, val)) });
                  }}
                  className="w-full rounded border border-slate-200 bg-white px-1 py-0.5 text-[9.5px] font-mono text-slate-800 text-center"
                />
              </label>
              <label className="space-y-0.5">
                <span className="text-slate-500 block">Öncelik</span>
                <input
                  type="number"
                  min={-50}
                  max={100}
                  step={1}
                  value={clip.priority ?? 10}
                  onChange={(e) => {
                    const val = parseInt(e.target.value, 10);
                    if (!Number.isFinite(val)) return;
                    onUpdate(clip.id, { priority: Math.max(-50, Math.min(100, val)) });
                  }}
                  className="w-full rounded border border-slate-200 bg-white px-1 py-0.5 text-[9.5px] font-mono text-slate-800 text-center"
                />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              <label className="space-y-0.5">
                <span className="text-slate-500 block">Vücut Bölgesi</span>
                <select
                  value={clip.mask}
                  onChange={(e) =>
                    onUpdate(clip.id, { mask: e.target.value as RigBodyMaskId })
                  }
                  className="w-full rounded border border-slate-200 bg-white px-1 py-0.5 text-[9.5px] text-slate-800"
                >
                  {(Object.keys(RIG_MASK_LABELS) as RigBodyMaskId[]).map((m) => (
                    <option key={m} value={m}>
                      {RIG_MASK_LABELS[m]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-0.5">
                <span className="text-slate-500 block">Katman</span>
                <select
                  value={clip.stage}
                  onChange={(e) =>
                    onUpdate(clip.id, { stage: e.target.value as RigLayerStage })
                  }
                  className="w-full rounded border border-slate-200 bg-white px-1 py-0.5 text-[9.5px] text-slate-800"
                >
                  {(Object.keys(RIG_STAGE_LABELS) as RigLayerStage[]).map((st) => (
                    <option key={st} value={st}>
                      {RIG_STAGE_LABELS[st]}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const MotionStudioPanel: React.FC<MotionStudioPanelProps> = ({
  selectedObject,
  sceneDuration,
  currentTime,
  selectedMotionClipId,
  onSelectMotionClip,
  onUpdateObject,
  onEnsureMotionProp,
  onOpenAdvancedTimeline,
  stageMotionPreview,
  onStageMotionPreviewChange,
  rightOffsetPx = 288,
  smartActionsContent,
}) => {
  const [studioTab, setStudioTab] = useState<StudioTab>('library');
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);
  const [isPoseLibraryOpen, setIsPoseLibraryOpen] = useState(false);
  const [previewPoseId, setPreviewPoseId] = useState<string | null>(null);
  const [showAdvancedParams, setShowAdvancedParams] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<
    MotionCategoryId | 'all' | 'favorites' | 'recent'
  >('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [previewPresetId, setPreviewPresetId] = useState<string>('walk');
  const [pinnedStagePreviewId, setPinnedStagePreviewId] = useState<string | null>(null);
  const [isPreviewPlaying, setIsPreviewPlaying] = useState(true);
  const [previewTime, setPreviewTime] = useState(0);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const libraryDrawerRef = useRef<HTMLDivElement>(null);

  // Varyasyon parametreleri (eklemeden önce özelleştirilebilir)
  const [speedPreset, setSpeedPreset] = useState<number>(1);
  const [intensityPreset, setIntensityPreset] = useState<number>(1);
  const [durationPreset, setDurationPreset] = useState<number>(2.5);
  const [weightPreset, setWeightPreset] = useState<number>(1);
  const [mirroredPreset, setMirroredPreset] = useState<boolean>(false);
  const [lookDirectionPreset, setLookDirectionPreset] = useState<HeadDirectionType | ''>('');
  const [repeatModePreset, setRepeatModePreset] = useState<MotionRepeatMode>('loop');
  const [blendSecPreset, setBlendSecPreset] = useState<number>(0.2);

  // Favoriler, son kullanılanlar ve kullanıcı paketleri
  const [favorites, setFavorites] = useState<string[]>(() => loadFavoritePresetIds());
  const [recentIds, setRecentIds] = useState<string[]>(() => loadRecentPresetIds());
  const [packages, setPackages] = useState<SavedMotionPackage[]>(() => loadSavedMotionPackages());
  const [packageNameInput, setPackageNameInput] = useState('');
  const [editingPkgId, setEditingPkgId] = useState<string | null>(null);
  const [editingPkgName, setEditingPkgName] = useState('');

  useEffect(() => {
    if (!selectedMotionClipId) return;
    const hasClip = (selectedObject.timelineData?.motionClips ?? []).some(
      (c) => c.id === selectedMotionClipId
    );
    if (!hasClip) return;
    setStudioTab((prev) => (prev === 'library' || prev === 'combos' ? prev : 'library'));
    const raf = requestAnimationFrame(() => {
      const el = document.querySelector(
        `[data-motion-clip-card-id="${selectedMotionClipId}"]`
      ) as HTMLElement | null;
      el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    });
    return () => cancelAnimationFrame(raf);
  }, [selectedMotionClipId, selectedObject.id, selectedObject.timelineData?.motionClips]);

  // Pose Kütüphanesi (Faz 4B-2)
  const [userPoses, setUserPoses] = useState<SavedCharacterPose[]>(() => loadSavedPoses());
  const [poseCategory, setPoseCategory] = useState<PoseCategoryId | 'all'>('all');
  const [poseNameInput, setPoseNameInput] = useState('');
  const [poseFeedback, setPoseFeedback] = useState<string | null>(null);
  const [motionFeedback, setMotionFeedback] = useState<string | null>(null);

  const effectiveCharConfig: CharacterConfig = useMemo(
    () =>
      selectedObject.characterConfig ||
      DEFAULT_CHARACTER_CONFIGS[selectedObject.assetId] ||
      DEFAULT_CHARACTER_CONFIGS['char-pro-sinan'],
    [selectedObject.characterConfig, selectedObject.assetId]
  );

  const rigProfile = useMemo(
    () => buildCharacterRigProfile(effectiveCharConfig, selectedObject.assetId),
    [effectiveCharConfig, selectedObject.assetId]
  );

  const categoryCounts = useMemo(() => getMotionPresetCountsByCategory(), []);

  const filteredPresets = useMemo(() => {
    if (selectedCategory === 'favorites') {
      return searchMotionPresets(searchQuery, 'all').filter((p) => favorites.includes(p.id));
    }
    if (selectedCategory === 'recent') {
      const searched = searchMotionPresets(searchQuery, 'all');
      const byId = new Map(searched.map((p) => [p.id, p]));
      return recentIds
        .map((id) => byId.get(id))
        .filter((p): p is MotionPresetDefinition => Boolean(p));
    }
    return searchMotionPresets(searchQuery, selectedCategory);
  }, [searchQuery, selectedCategory, favorites, recentIds]);

  const closeLibrary = () => {
    setIsLibraryOpen(false);
    setPinnedStagePreviewId(null);
    onStageMotionPreviewChange?.(null);
  };

  useEffect(() => {
    if (!isLibraryOpen) return;
    const focusTimer = window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 20);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        closeLibrary();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isLibraryOpen]);

  useEffect(() => {
    return () => {
      onStageMotionPreviewChange?.(null);
    };
  }, [selectedObject.id]);

  const activePreviewPreset = useMemo(
    () => getMotionPresetById(previewPresetId) ?? MOTION_PRESETS[0],
    [previewPresetId]
  );

  // Mini önizleme animasyon döngüsü
  useEffect(() => {
    if (!isPreviewPlaying || studioTab !== 'library') return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      setPreviewTime((t) => (t + dt) % Math.max(0.5, durationPreset));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [isPreviewPlaying, studioTab, durationPreset]);

  const previewLayers = useMemo(() => {
    if (!activePreviewPreset || !rigProfile.isSupported) return [];
    const tempClip: CharacterMotionClip = {
      id: 'preview-clip',
      presetId: activePreviewPreset.id,
      name: activePreviewPreset.name,
      channelId: activePreviewPreset.defaultChannelId,
      mask: activePreviewPreset.mask,
      stage: activePreviewPreset.stage,
      startTime: 0,
      duration: Math.max(0.5, durationPreset),
      speed: speedPreset,
      intensity: intensityPreset,
      weight: weightPreset,
      mirrored: mirroredPreset,
      repeatMode: repeatModePreset,
      blendInSec: 0.1,
      blendOutSec: 0.1,
    };
    return evaluateMotionClipsToRigLayers([tempClip], previewTime, rigProfile);
  }, [
    activePreviewPreset,
    rigProfile,
    durationPreset,
    speedPreset,
    intensityPreset,
    weightPreset,
    mirroredPreset,
    repeatModePreset,
    previewTime,
  ]);

  const motionClips = selectedObject.timelineData?.motionClips ?? [];
  const conflicts = useMemo(
    () => detectObjectMotionConflicts(selectedObject, rigProfile),
    [selectedObject, rigProfile]
  );

  const updateTimelineData = (updater: (prev: CharacterTimelineData) => CharacterTimelineData) => {
    const prev: CharacterTimelineData = selectedObject.timelineData ?? {};
    onUpdateObject(selectedObject.id, {
      timelineData: updater(prev),
    });
  };

  const handleAddPresetToTimeline = (preset: MotionPresetDefinition) => {
    const compat = checkMotionMaskCompatibility(preset.mask, rigProfile, preset.requiredSocket);
    if (compat.status === 'unsupported') {
      setMotionFeedback(compat.reason ?? `"${preset.name}" bu karakterle uyumlu değil.`);
      return;
    }

    const activePath = selectedObject.motionPath?.enabled ? selectedObject.motionPath : null;
    const matchPath = Boolean(activePath && preset.category === 'locomotion' && !preset.oneShot);
    const existingClips = selectedObject.timelineData?.motionClips ?? [];
    const curOverlaps = existingClips.some(
      (c) => currentTime >= c.startTime - 0.05 && currentTime < c.startTime + c.duration - 0.05
    );
    const seqEnd =
      existingClips.length > 0
        ? Math.max(...existingClips.map((c) => c.startTime + c.duration))
        : currentTime;
    const preferredStart = curOverlaps ? seqEnd : currentTime;
    const start = matchPath && activePath
      ? Math.max(0, Math.min(sceneDuration - 0.3, Number(activePath.startTime.toFixed(2))))
      : Math.max(0, Math.min(sceneDuration - 0.3, Number(preferredStart.toFixed(2))));
    const rawDur = matchPath && activePath
      ? activePath.duration
      : (durationPreset || preset.defaultDuration);
    const dur = Math.max(0.4, Math.min(sceneDuration - start, rawDur));

    const newClip: CharacterMotionClip = {
      id: `mclip-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      presetId: preset.id,
      name: preset.name,
      channelId: preset.defaultChannelId,
      mask: preset.mask,
      stage: preset.stage,
      startTime: start,
      duration: dur,
      speed: speedPreset,
      intensity: intensityPreset,
      weight: weightPreset,
      blendInSec: blendSecPreset,
      blendOutSec: blendSecPreset,
      repeatMode: repeatModePreset,
      mirrored: mirroredPreset,
      poseLookDirection: lookDirectionPreset || undefined,
      enabled: true,
      requiredSocket: preset.requiredSocket,
    };

    const prev: CharacterTimelineData = selectedObject.timelineData ?? {};
    const resetPosePatch =
      selectedObject.characterConfig &&
        (selectedObject.characterConfig.pose !== 'idle' ||
          Boolean(selectedObject.characterConfig.leftHandGesture) ||
          Boolean(selectedObject.characterConfig.rightHandGesture))
        ? {
          characterConfig: {
            ...selectedObject.characterConfig,
            pose: 'idle' as const,
            leftHandGesture: undefined,
            rightHandGesture: undefined,
          },
        }
        : {};
    onUpdateObject(selectedObject.id, {
      ...resetPosePatch,
      timelineData: {
        ...prev,
        motionClips: [...(prev.motionClips ?? []), newClip],
      },
    });
    const attachedPropName = onEnsureMotionProp?.(selectedObject.id, preset.id) ?? null;
    setRecentIds(recordRecentPresetId(preset.id));
    setMotionFeedback(
      compat.status === 'partial'
        ? `"${preset.name}" eklendi (Kısmi uyum: ${compat.reason ?? 'bazı kemikler filtrelendi'}).`
        : attachedPropName
          ? `"${preset.name}" eklendi ve "${attachedPropName}" el soketine bağlandı.`
          : `"${preset.name}" ${start.toFixed(1)}s konumuna eklendi.`
    );
  };

  const handleUpdateClip = (clipId: string, patch: Partial<CharacterMotionClip>) => {
    updateTimelineData((prev) => ({
      ...prev,
      motionClips: (prev.motionClips ?? []).map((c) => (c.id === clipId ? { ...c, ...patch } : c)),
    }));
  };

  const handleRemoveClip = (clipId: string) => {
    updateTimelineData((prev) => ({
      ...prev,
      motionClips: (prev.motionClips ?? []).filter((c) => c.id !== clipId),
    }));
    if (selectedMotionClipId === clipId) {
      onSelectMotionClip?.(null);
    }
  };

  const handleMoveClip = (clipId: string, direction: 'up' | 'down') => {
    updateTimelineData((prev) => ({
      ...prev,
      motionClips: moveMotionClip(prev.motionClips ?? [], clipId, direction),
    }));
  };

  const handleAlignClipToPrevious = (clipId: string) => {
    updateTimelineData((prev) => ({
      ...prev,
      motionClips: alignMotionClipToPreviousEnd(prev.motionClips ?? [], clipId, sceneDuration),
    }));
  };

  const handleUpdateClipTiming = (
    clipId: string,
    patch: { startTime?: number; duration?: number }
  ) => {
    updateTimelineData((prev) => ({
      ...prev,
      motionClips: updateMotionClipTiming(prev.motionClips ?? [], clipId, patch, sceneDuration),
    }));
  };

  const handleSavePackage = () => {
    const name = packageNameInput.trim() || `${selectedObject.name} Kombinasyonu`;
    const pkg = buildSavedMotionPackageFromCharacter(selectedObject, name);
    if (pkg.clips.length === 0) return;
    const next = [pkg, ...packages];
    setPackages(next);
    saveMotionPackages(next);
    setPackageNameInput('');
  };

  const handleApplyPackage = (pkg: SavedMotionPackage) => {
    const clips = instantiateMotionPackageClips(pkg, currentTime);
    updateTimelineData((prev) => ({
      ...prev,
      motionClips: [...(prev.motionClips ?? []), ...clips],
    }));
    if (pkg.expression || pkg.lipSyncEnabled !== undefined) {
      onUpdateObject(selectedObject.id, {
        characterConfig: {
          ...effectiveCharConfig,
          expression: pkg.expression ?? effectiveCharConfig.expression,
          lipSyncEnabled: pkg.lipSyncEnabled ?? effectiveCharConfig.lipSyncEnabled,
        },
      });
    }
  };

  const handleDeletePackage = (pkgId: string) => {
    const next = packages.filter((p) => p.id !== pkgId);
    setPackages(next);
    saveMotionPackages(next);
  };

  const handleDuplicatePackage = (pkg: SavedMotionPackage) => {
    const copy: SavedMotionPackage = {
      ...pkg,
      id: `pkg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: `${pkg.name} (Kopya)`,
      createdAt: Date.now(),
    };
    const next = [copy, ...packages];
    setPackages(next);
    saveMotionPackages(next);
  };

  const handleTogglePkgFav = (pkgId: string) => {
    const next = packages.map((p) => (p.id === pkgId ? { ...p, favorite: !p.favorite } : p));
    setPackages(next);
    saveMotionPackages(next);
  };

  const handleCommitRenamePkg = (pkgId: string) => {
    if (!editingPkgName.trim()) {
      setEditingPkgId(null);
      return;
    }
    const next = packages.map((p) =>
      p.id === pkgId ? { ...p, name: editingPkgName.trim() } : p
    );
    setPackages(next);
    saveMotionPackages(next);
    setEditingPkgId(null);
  };

  return (
    <div className="rounded-xl border border-indigo-200 bg-gradient-to-b from-indigo-50/70 to-white p-2.5 space-y-2.5">
      {/* Başlık */}
      <div className="flex items-center gap-1.5">
        <Sparkles className="w-4 h-4 text-indigo-600 shrink-0" />
        <span className="text-xs font-bold text-slate-800">Hareket Kütüphanesi</span>
      </div>

      {/* Mod Sekmeleri (Hareket / Poz / Eylem / Paket) */}
      <div
        className={`grid ${smartActionsContent ? 'grid-cols-4' : 'grid-cols-3'} gap-0.5 bg-slate-100 p-0.5 rounded-lg`}
      >
        <button
          type="button"
          onClick={() => setStudioTab('library')}
          className={`py-1 px-1 rounded-md text-[10px] font-semibold transition truncate cursor-pointer ${studioTab === 'library'
              ? 'bg-white text-indigo-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
            }`}
        >
          Hareket
        </button>
        <button
          type="button"
          onClick={() => setStudioTab('poses')}
          className={`py-1 px-1 rounded-md text-[10px] font-semibold transition truncate cursor-pointer ${studioTab === 'poses'
              ? 'bg-white text-indigo-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
            }`}
        >
          Poz
        </button>
        {smartActionsContent && (
          <button
            type="button"
            onClick={() => setStudioTab('actions')}
            className={`py-1 px-1 rounded-md text-[10px] font-semibold transition truncate cursor-pointer ${studioTab === 'actions'
                ? 'bg-white text-indigo-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
              }`}
          >
            Eylem
          </button>
        )}
        <button
          type="button"
          onClick={() => setStudioTab('combos')}
          className={`py-1 px-1 rounded-md text-[10px] font-semibold transition flex items-center justify-center gap-0.5 truncate cursor-pointer ${studioTab === 'combos'
              ? 'bg-white text-indigo-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
            }`}
        >
          <span>Paket</span>
          {motionClips.length > 0 && (
            <span className="px-1 rounded-full bg-indigo-600 text-white text-[9px]">
              {motionClips.length}
            </span>
          )}
        </button>
      </div>

      {!rigProfile.isSupported && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-2 text-[11px] text-amber-800 flex items-start gap-1.5">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>
            {selectedObject.name} karakteri tam kemikli rig desteklemiyor; yalnızca desteklenen
            hareketler uygulanabilir.
          </span>
        </div>
      )}

      {motionFeedback && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[10.5px] text-emerald-800 flex items-center justify-between gap-2">
          <span>{motionFeedback}</span>
          <button
            type="button"
            onClick={() => setMotionFeedback(null)}
            className="text-emerald-700 hover:text-emerald-900 font-bold"
          >
            ×
          </button>
        </div>
      )}

      {/* A. ÖĞRETMEN ODAKLI ANİMASYON GÖRÜNÜMÜ */}
      {studioTab === 'actions' && smartActionsContent && (
        <div className="space-y-2.5">{smartActionsContent}</div>
      )}

      {studioTab === 'library' && (
        <div className="space-y-2.5">
          {/* Ana CTA: + Animasyon Ekle (Sağ Panel İçi Bütünleşik Kütüphane) */}
          <button
            type="button"
            onClick={() => setIsLibraryOpen((prev) => !prev)}
            data-testid="open-motion-library-btn"
            className={`w-full py-2 px-3 rounded-lg text-xs font-semibold shadow-sm flex items-center justify-center gap-2 transition cursor-pointer ${isLibraryOpen
                ? 'bg-indigo-700 text-white ring-2 ring-indigo-300/60'
                : 'bg-indigo-600 hover:bg-indigo-700 text-white'
              }`}
          >
            {isLibraryOpen ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
            <span>{isLibraryOpen ? 'Hareket Kütüphanesini Gizle' : 'Animasyon Ekle'}</span>
          </button>

          {/* KÜÇÜK PENCERE (SAĞ MENÜ KENARI POPOVER) ANİMASYON KÜTÜPHANESİ */}
          {isLibraryOpen &&
            typeof document !== 'undefined' &&
            createPortal(
              <>
                <div
                  className="fixed inset-0 z-[119] bg-transparent"
                  onClick={closeLibrary}
                />
                <div
                  ref={libraryDrawerRef}
                  data-testid="motion-library-drawer"
                  onClick={(e) => e.stopPropagation()}
                  className="fixed top-16 right-4 sm:right-[308px] z-[120] w-[calc(100vw-2rem)] max-w-[440px] max-h-[76vh] rounded-2xl border border-slate-200/90 bg-white/98 shadow-2xl flex flex-col overflow-hidden"
                >
                  {/* Arama + Kompakt Filtreler */}
                  <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/80 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
                          <Sparkles className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-[13px] font-bold text-slate-900 truncate">
                            Hazır Hareket Kütüphanesi
                          </h3>
                          <p className="text-[10.5px] text-slate-500">
                            Hareket arayın, önizleyin veya karaktere ekleyin
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={closeLibrary}
                        aria-label="Kütüphaneyi Kapat"
                        className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Arama + Kategori Satırı */}
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                      <div className="relative flex-1">
                        <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2" />
                        <input
                          ref={searchInputRef}
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Hareket ara (örn: yürüme, selam, şaşkın)"
                          className="w-full pl-8 pr-7 py-1.5 text-[11.5px] rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-400"
                        />
                        {searchQuery && (
                          <button
                            type="button"
                            onMouseDown={(e) => e.stopPropagation()}
                            onClick={(e) => {
                              e.stopPropagation();
                              setSearchQuery('');
                              searchInputRef.current?.focus();
                            }}
                            aria-label="Aramayı Temizle"
                            className="absolute right-2 top-1.5 p-0.5 rounded text-slate-400 hover:text-slate-700"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>

                      <select
                        value={
                          selectedCategory !== 'recent' && selectedCategory !== 'favorites'
                            ? selectedCategory
                            : 'all'
                        }
                        onChange={(e) =>
                          setSelectedCategory(e.target.value as 'all' | MotionCategoryId)
                        }
                        className="sm:w-48 px-2.5 py-1.5 text-[11.5px] font-medium rounded-lg border border-slate-200 bg-white text-slate-700 focus:outline-none focus:border-indigo-400 cursor-pointer"
                      >
                        <option value="all">Tüm Kategoriler ({MOTION_PRESETS.length})</option>
                        {(Object.keys(MOTION_CATEGORY_LABELS) as MotionCategoryId[]).map((cat) => (
                          <option key={cat} value={cat}>
                            {MOTION_CATEGORY_LABELS[cat].split(',')[0]} ({categoryCounts[cat] ?? 0})
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Hızlı Filtreler: Tümü / Son / Favoriler */}
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setSelectedCategory('all')}
                        className={`px-2.5 py-1 rounded-full text-[10.5px] font-semibold transition cursor-pointer ${selectedCategory === 'all'
                            ? 'bg-indigo-600 text-white'
                            : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                      >
                        Tümü ({MOTION_PRESETS.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedCategory('recent')}
                        className={`px-2.5 py-1 rounded-full text-[10.5px] font-semibold flex items-center gap-1 transition cursor-pointer ${selectedCategory === 'recent'
                            ? 'bg-sky-600 text-white'
                            : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                      >
                        <Clock className="w-2.5 h-2.5" />
                        <span>Son ({recentIds.length})</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedCategory('favorites')}
                        className={`px-2.5 py-1 rounded-full text-[10.5px] font-semibold flex items-center gap-1 transition cursor-pointer ${selectedCategory === 'favorites'
                            ? 'bg-rose-600 text-white'
                            : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                      >
                        <Heart className="w-2.5 h-2.5" />
                        <span>Favori ({favorites.length})</span>
                      </button>
                    </div>

                    {motionFeedback && (
                      <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] text-emerald-800 flex items-center gap-1.5">
                        <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span className="truncate">{motionFeedback}</span>
                      </div>
                    )}
                  </div>

                  {/* 2 Sütunlu Ferah Hareket Kartları */}
                  <div className="flex-1 min-h-[240px] max-h-[380px] overflow-y-auto p-3 bg-slate-50/60">
                    {filteredPresets.length === 0 ? (
                      <div className="py-10 text-center text-slate-400 space-y-1">
                        <Search className="w-5 h-5 mx-auto text-slate-300" />
                        <div className="text-[11.5px] font-medium text-slate-500">
                          {selectedCategory === 'recent' && recentIds.length === 0
                            ? 'Henüz son kullanılan hareket yok.'
                            : selectedCategory === 'favorites' && favorites.length === 0
                              ? 'Henüz favori hareket eklenmedi.'
                              : 'Aramaya uygun hareket bulunamadı.'}
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {filteredPresets.map((preset) => {
                          const compat = checkMotionMaskCompatibility(
                            preset.mask,
                            rigProfile,
                            preset.requiredSocket
                          );
                          const isFav = favorites.includes(preset.id);
                          const isStagePreviewing =
                            stageMotionPreview?.objectId === selectedObject.id &&
                            stageMotionPreview?.presetId === preset.id;
                          const isPinned = pinnedStagePreviewId === preset.id;

                          return (
                            <div
                              key={preset.id}
                              draggable={compat.status !== 'unsupported'}
                              onDragStart={(e) => {
                                e.dataTransfer.setData(
                                  'application/x-banimora-motion',
                                  JSON.stringify({
                                    presetId: preset.id,
                                    speed: speedPreset,
                                    intensity: intensityPreset,
                                    weight: weightPreset,
                                    duration: durationPreset || preset.defaultDuration,
                                    mirrored: mirroredPreset,
                                    repeatMode: repeatModePreset,
                                    blendInSec: blendSecPreset,
                                    blendOutSec: blendSecPreset,
                                  })
                                );
                                e.dataTransfer.effectAllowed = 'copy';
                              }}
                              className={`rounded-lg border p-2 transition space-y-1.5 ${compat.status === 'unsupported'
                                  ? 'bg-slate-100/80 border-slate-200 opacity-65'
                                  : isStagePreviewing
                                    ? 'bg-indigo-50/70 border-indigo-400 shadow-xs'
                                    : 'bg-white border-slate-200 hover:border-indigo-300'
                                }`}
                            >
                              <div className="flex items-start justify-between gap-1.5">
                                <div className="min-w-0">
                                  <div className="text-[11px] font-bold text-slate-800 truncate">
                                    {preset.name}
                                  </div>
                                  <div className="flex items-center gap-1 mt-0.5">
                                    <span className="text-[9px] font-medium px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                                      {MOTION_CATEGORY_LABELS[preset.category].split(',')[0]}
                                    </span>
                                    <span className="text-[9px] text-slate-400">
                                      {preset.defaultDuration}s
                                    </span>
                                    {compat.status === 'partial' && (
                                      <span
                                        className="text-[9px] px-1 py-0.5 rounded bg-orange-100 text-orange-700 font-medium"
                                        title={compat.reason}
                                      >
                                        Kısmi
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setFavorites(toggleFavoritePresetId(preset.id));
                                  }}
                                  className={`p-1 rounded hover:bg-rose-50 shrink-0 cursor-pointer ${isFav ? 'text-rose-500' : 'text-slate-300 hover:text-rose-400'
                                    }`}
                                  title={isFav ? 'Favorilerden çıkar' : 'Favorilere ekle'}
                                >
                                  <Heart className="w-3 h-3" fill={isFav ? 'currentColor' : 'none'} />
                                </button>
                              </div>

                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  disabled={compat.status === 'unsupported'}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (isPinned) {
                                      setPinnedStagePreviewId(null);
                                      onStageMotionPreviewChange?.(null);
                                    } else {
                                      setPinnedStagePreviewId(preset.id);
                                      setPreviewPresetId(preset.id);
                                      onStageMotionPreviewChange?.({
                                        objectId: selectedObject.id,
                                        presetId: preset.id,
                                        mirrored: mirroredPreset,
                                        speed: speedPreset,
                                        intensity: intensityPreset,
                                      });
                                    }
                                  }}
                                  className={`flex-1 py-1 px-2 rounded-md border text-[10px] font-semibold flex items-center justify-center gap-1 transition cursor-pointer ${isStagePreviewing
                                      ? 'bg-amber-50 border-amber-300 text-amber-800'
                                      : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700 disabled:opacity-40'
                                    }`}
                                >
                                  {isPinned ? (
                                    <>
                                      <Square className="w-2.5 h-2.5 fill-current" />
                                      <span>Durdur</span>
                                    </>
                                  ) : (
                                    <>
                                      <Eye className="w-3 h-3" />
                                      <span>Önizle</span>
                                    </>
                                  )}
                                </button>

                                <button
                                  type="button"
                                  disabled={compat.status === 'unsupported'}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setPreviewPresetId(preset.id);
                                    handleAddPresetToTimeline(preset);
                                  }}
                                  className="flex-1 py-1 px-2 rounded-md bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white text-[10px] font-semibold flex items-center justify-center gap-1 transition cursor-pointer"
                                >
                                  <Plus className="w-3 h-3" />
                                  <span>Ekle</span>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </>,
              document.body
            )}

          {/* Aktif Hareketler Özeti (yalnızca klip varsa gösterilir) */}
          {motionClips.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-2.5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-800 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Karakterdeki Hareketler ({motionClips.length})</span>
                </span>
                <button
                  type="button"
                  onClick={() => setIsLibraryOpen(true)}
                  className="text-[10px] font-semibold text-indigo-600 hover:text-indigo-800"
                >
                  + Birlikte Ekle
                </button>
              </div>

              <div className="space-y-1.5 max-h-60 overflow-y-auto pr-0.5">
                {motionClips.map((clip, clipIdx) => (
                  <MotionClipCard
                    key={clip.id}
                    clip={clip}
                    index={clipIdx}
                    totalCount={motionClips.length}
                    sceneDuration={sceneDuration}
                    motionPath={selectedObject.motionPath}
                    isSelected={selectedMotionClipId === clip.id}
                    onSelect={(id) => onSelectMotionClip?.(id)}
                    onUpdate={handleUpdateClip}
                    onUpdateTiming={handleUpdateClipTiming}
                    onMove={handleMoveClip}
                    onAlignToPrevious={handleAlignClipToPrevious}
                    onRemove={handleRemoveClip}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Katlanabilir Gelişmiş Parametreler */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 overflow-hidden">
            <button
              type="button"
              onClick={() => setShowAdvancedParams((v) => !v)}
              className="w-full px-2.5 py-2 flex items-center justify-between text-[11px] font-semibold text-slate-700 hover:bg-slate-100/70 transition"
            >
              <span className="flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5 text-slate-500" />
                <span>Gelişmiş Ayarlar (Hız, Yoğunluk, Döngü)</span>
              </span>
              {showAdvancedParams ? (
                <ChevronUp className="w-3.5 h-3.5 text-slate-500" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 text-slate-500" />
              )}
            </button>

            {showAdvancedParams && (
              <div className="p-2.5 pt-1 border-t border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-slate-500">Eklenecek hareket varsayılanları</span>
                  <button
                    type="button"
                    onClick={() => setMirroredPreset((v) => !v)}
                    className={`px-1.5 py-0.5 rounded border text-[10px] flex items-center gap-1 ${mirroredPreset
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-slate-600 border-slate-200'
                      }`}
                  >
                    <FlipHorizontal2 className="w-2.5 h-2.5" />
                    <span>Aynala</span>
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                  <label className="space-y-0.5">
                    <span className="text-slate-500">Hız</span>
                    <select
                      value={speedPreset}
                      onChange={(e) => setSpeedPreset(Number(e.target.value))}
                      className="w-full rounded border border-slate-200 bg-white px-1 py-0.5 text-[10px]"
                    >
                      <option value={0.6}>Yavaş (0.6x)</option>
                      <option value={1}>Normal (1x)</option>
                      <option value={1.5}>Hızlı (1.5x)</option>
                      <option value={2}>Çok Hızlı (2x)</option>
                    </select>
                  </label>
                  <label className="space-y-0.5">
                    <span className="text-slate-500">Yoğunluk</span>
                    <select
                      value={intensityPreset}
                      onChange={(e) => setIntensityPreset(Number(e.target.value))}
                      className="w-full rounded border border-slate-200 bg-white px-1 py-0.5 text-[10px]"
                    >
                      <option value={0.6}>Hafif</option>
                      <option value={1}>Orta</option>
                      <option value={1.35}>Güçlü</option>
                    </select>
                  </label>
                  <label className="space-y-0.5">
                    <span className="text-slate-500">Tekrar</span>
                    <select
                      value={repeatModePreset}
                      onChange={(e) => setRepeatModePreset(e.target.value as MotionRepeatMode)}
                      className="w-full rounded border border-slate-200 bg-white px-1 py-0.5 text-[10px]"
                    >
                      <option value="loop">Döngü</option>
                      <option value="once">Tek Sefer</option>
                      <option value="count">Belirli</option>
                    </select>
                  </label>
                  <label className="space-y-0.5">
                    <span className="text-slate-500">Klip Kafa Yönü</span>
                    <select
                      value={lookDirectionPreset}
                      onChange={(e) =>
                        setLookDirectionPreset(e.target.value as HeadDirectionType | '')
                      }
                      className="w-full rounded border border-slate-200 bg-white px-1 py-0.5 text-[10px]"
                    >
                      <option value="">Normal (Karakter)</option>
                      <option value="left">← Sola</option>
                      <option value="center">● Karşıya</option>
                      <option value="right">Sağa →</option>
                    </select>
                  </label>
                </div>
                <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                  <label className="space-y-0.5">
                    <span className="text-slate-500">Süre: {durationPreset.toFixed(1)}s</span>
                    <input
                      type="range"
                      min={0.5}
                      max={Math.max(4, sceneDuration)}
                      step={0.25}
                      value={durationPreset}
                      onChange={(e) => setDurationPreset(Number(e.target.value))}
                      className="w-full accent-indigo-600"
                    />
                  </label>
                  <label className="space-y-0.5">
                    <span className="text-slate-500">
                      Ağırlık: {Math.round(weightPreset * 100)}%
                    </span>
                    <input
                      type="range"
                      min={0.1}
                      max={1}
                      step={0.05}
                      value={weightPreset}
                      onChange={(e) => setWeightPreset(Number(e.target.value))}
                      className="w-full accent-indigo-600"
                    />
                  </label>
                  <label className="space-y-0.5">
                    <span className="text-slate-500">Geçiş: {blendSecPreset.toFixed(2)}s</span>
                    <input
                      type="range"
                      min={0}
                      max={0.6}
                      step={0.05}
                      value={blendSecPreset}
                      onChange={(e) => setBlendSecPreset(Number(e.target.value))}
                      className="w-full accent-indigo-600"
                    />
                  </label>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* A2. POZ KÜTÜPHANESİ (FAZ 4B-2 — SAĞ MENÜ KENARI POPOVER + CANLI ÖNİZLEME) */}
      {studioTab === 'poses' && (() => {
        const allPoses = [...userPoses, ...BUILT_IN_POSES];
        const filteredPoses = allPoses.filter(
          (p) => poseCategory === 'all' || p.category === poseCategory
        );
        const previewPose = previewPoseId
          ? allPoses.find((p) => p.id === previewPoseId) ?? null
          : null;

        const setPoseStagePreview = (pose: SavedCharacterPose | null) => {
          setPreviewPoseId(pose ? pose.id : null);
          if (pose) {
            onStageMotionPreviewChange?.({
              objectId: selectedObject.id,
              presetId: 'pose-preview',
              poseBones: pose.bones,
              poseExpression: pose.expression,
              poseLookDirection: pose.lookDirection,
            });
          } else {
            onStageMotionPreviewChange?.(null);
          }
        };

        const addPoseToTimeline = (pose: SavedCharacterPose) => {
          const existingClips = selectedObject.timelineData?.motionClips ?? [];
          const curOverlaps = existingClips.some(
            (c) =>
              currentTime >= c.startTime - 0.05 &&
              currentTime < c.startTime + c.duration - 0.05
          );
          const seqEnd =
            existingClips.length > 0
              ? Math.max(...existingClips.map((c) => c.startTime + c.duration))
              : currentTime;
          const start = Math.max(
            0,
            Math.min(sceneDuration - 0.4, Number((curOverlaps ? seqEnd : currentTime).toFixed(2)))
          );
          const dur = Math.max(
            0.5,
            Math.min(sceneDuration - start, durationPreset || 2.0)
          );
          const poseClip = buildPoseMotionClip(pose, start, dur, rigProfile, {
            blendSec: blendSecPreset,
            mirrored: mirroredPreset,
          });
          const prevTd: CharacterTimelineData = selectedObject.timelineData ?? {};
          const resetPosePatch =
            selectedObject.characterConfig &&
              (selectedObject.characterConfig.pose !== 'idle' ||
                Boolean(selectedObject.characterConfig.leftHandGesture) ||
                Boolean(selectedObject.characterConfig.rightHandGesture))
              ? {
                characterConfig: {
                  ...selectedObject.characterConfig,
                  pose: 'idle' as const,
                  leftHandGesture: undefined,
                  rightHandGesture: undefined,
                },
              }
              : {};
          onUpdateObject(selectedObject.id, {
            ...resetPosePatch,
            timelineData: {
              ...prevTd,
              motionClips: [...(prevTd.motionClips ?? []), poseClip],
            },
          });
          onSelectMotionClip?.(poseClip.id);
          setPoseFeedback(
            `"${pose.name}" pozu ${start.toFixed(1)}s konumuna (${dur.toFixed(1)}s) eklendi.`
          );
          setIsPoseLibraryOpen(false);
        };

        return (
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => setIsPoseLibraryOpen((prev) => !prev)}
              className={`w-full py-2 px-3 rounded-lg text-xs font-semibold shadow-sm flex items-center justify-center gap-2 transition cursor-pointer ${isPoseLibraryOpen
                  ? 'bg-indigo-700 text-white ring-2 ring-indigo-300/60'
                  : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                }`}
            >
              {isPoseLibraryOpen ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              <span>{isPoseLibraryOpen ? 'Poz Kütüphanesini Gizle' : `Poz Seç (${allPoses.length})`}</span>
            </button>

            {poseFeedback && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[10.5px] text-emerald-800 flex items-center justify-between gap-2">
                <span className="truncate">{poseFeedback}</span>
                <button
                  type="button"
                  onClick={() => setPoseFeedback(null)}
                  className="text-emerald-700 hover:text-emerald-900 font-bold cursor-pointer"
                >
                  ×
                </button>
              </div>
            )}

            {isPoseLibraryOpen &&
              typeof document !== 'undefined' &&
              createPortal(
                <>
                  <div
                    className="fixed inset-0 z-[119] bg-transparent"
                    onClick={() => setIsPoseLibraryOpen(false)}
                  />
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="fixed top-16 right-4 sm:right-[308px] z-[120] w-[calc(100vw-2rem)] max-w-[460px] max-h-[78vh] rounded-2xl border border-slate-200/90 bg-white/98 shadow-2xl flex flex-col overflow-hidden"
                  >
                    {/* Pencere Başlığı + Kategori Filtresi */}
                    <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/80 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
                            <Sparkles className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <h3 className="text-[13px] font-bold text-slate-900 truncate">
                              Hazır Poz Kütüphanesi
                            </h3>
                            <p className="text-[10.5px] text-slate-500">
                              Bir pozu seçip önizleyin veya sahneye ekleyin
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setIsPoseLibraryOpen(false)}
                          aria-label="Kapat"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-1">
                        <button
                          type="button"
                          onClick={() => setPoseCategory('all')}
                          className={`px-2 py-0.5 rounded-full text-[9.5px] font-semibold cursor-pointer ${poseCategory === 'all'
                              ? 'bg-indigo-600 text-white'
                              : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                            }`}
                        >
                          Tümü ({allPoses.length})
                        </button>
                        {(Object.keys(POSE_CATEGORY_LABELS) as PoseCategoryId[]).map((cat) => (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setPoseCategory(cat)}
                            className={`px-2 py-0.5 rounded-full text-[9.5px] font-semibold cursor-pointer ${poseCategory === cat
                                ? 'bg-indigo-600 text-white'
                                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                              }`}
                          >
                            {POSE_CATEGORY_LABELS[cat]}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* 2 Sütunlu Poz Kartları */}
                    <div className="flex-1 min-h-[200px] max-h-[320px] overflow-y-auto p-3 bg-slate-50/60">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {filteredPoses.map((pose) => {
                          const compat = checkPoseCompatibility(pose, rigProfile);
                          const isPreviewing = previewPose?.id === pose.id;
                          return (
                            <div
                              key={pose.id}
                              onClick={() => setPoseStagePreview(pose)}
                              className={`rounded-xl border p-2.5 transition space-y-2 cursor-pointer ${isPreviewing
                                  ? 'border-indigo-500 bg-indigo-50/80 ring-1 ring-indigo-500/30'
                                  : 'border-slate-200 bg-white hover:border-indigo-300'
                                }`}
                            >
                              <div className="flex items-start justify-between gap-1.5">
                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1">
                                    <span className="text-[11px] font-bold text-slate-800 truncate">
                                      {pose.name}
                                    </span>
                                    {!pose.isBuiltIn && (
                                      <span className="text-[8.5px] px-1 rounded bg-emerald-100 text-emerald-700 font-semibold shrink-0">
                                        Özel
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-[9.5px] text-slate-500 truncate">
                                    {POSE_CATEGORY_LABELS[pose.category]} • {compat.supportedBoneCount} kemik
                                  </div>
                                </div>
                                {!pose.isBuiltIn && (
                                  <div className="flex items-center gap-0.5 shrink-0">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        const copy = duplicateSavedPose(pose);
                                        const next = [copy, ...userPoses];
                                        setUserPoses(next);
                                        saveUserPoses(next);
                                      }}
                                      className="p-1 rounded hover:bg-slate-100 text-slate-500 cursor-pointer"
                                      title="Pozu çoğalt"
                                    >
                                      <Copy className="w-3 h-3" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        const next = userPoses.filter((u) => u.id !== pose.id);
                                        setUserPoses(next);
                                        saveUserPoses(next);
                                      }}
                                      className="p-1 rounded hover:bg-rose-50 text-slate-400 hover:text-rose-600 cursor-pointer"
                                      title="Pozu sil"
                                    >
                                      <Trash2 className="w-3 h-3" />
                                    </button>
                                  </div>
                                )}
                              </div>

                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setPoseStagePreview(isPreviewing ? null : pose);
                                  }}
                                  className={`flex-1 py-1 px-2 rounded-md border text-[10px] font-semibold flex items-center justify-center gap-1 transition cursor-pointer ${isPreviewing
                                      ? 'bg-amber-50 border-amber-300 text-amber-800'
                                      : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'
                                    }`}
                                >
                                  <Eye className="w-3 h-3" />
                                  <span>{isPreviewing ? 'Seçili' : 'Önizle'}</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={compat.status === 'unsupported'}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    addPoseToTimeline(pose);
                                  }}
                                  className="flex-1 py-1 px-2 rounded-md bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white text-[10px] font-semibold flex items-center justify-center gap-0.5 cursor-pointer"
                                >
                                  <Plus className="w-3 h-3" />
                                  <span>Ekle</span>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Canlı Poz Önizleme Alt Çubuğu */}
                    <div className="px-4 py-3 border-t border-slate-200 bg-white">
                      {previewPose ? (
                        <div className="flex items-center gap-3.5">
                          <div className="w-28 h-36 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center overflow-hidden shrink-0 p-1">
                            <ArticulatedCharacterRig
                              assetId={selectedObject.assetId}
                              config={{
                                ...effectiveCharConfig,
                                pose: 'idle',
                                expression:
                                  previewPose.expression ?? effectiveCharConfig.expression,
                                headDirection:
                                  previewPose.lookDirection ?? effectiveCharConfig.headDirection,
                              }}
                              canonicalBoneAngles={previewPose.bones}
                              animTime={0}
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="text-[12px] font-bold text-slate-900 truncate">
                              {previewPose.name}
                            </div>
                            <p className="text-[10px] text-slate-500 line-clamp-2 mt-0.5">
                              {previewPose.description}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => addPoseToTimeline(previewPose)}
                            className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold flex items-center gap-1 shadow-xs cursor-pointer shrink-0"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>{currentTime.toFixed(1)}s Ekle</span>
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-between text-[11px] text-slate-500">
                          <span>Önizlemek için yukarıdan bir poz seçin.</span>
                          <button
                            type="button"
                            onClick={() => {
                              setIsPoseLibraryOpen(false);
                              setPoseStagePreview(null);
                            }}
                            className="px-3 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-semibold cursor-pointer"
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
      })()}

      {/* B. HAREKET KOMBİNASYONLARI */}
      {studioTab === 'combos' && (
        <div className="space-y-2.5">
          {/* Hızlı Yüz İfadesi ve Lip-Sync */}
          <div className="rounded-lg border border-slate-200 bg-white p-2 space-y-1.5">
            <div className="text-[10px] font-bold text-slate-700">
              Yüz İfadesi & Konuşma (Hareketlerden Bağımsız)
            </div>
            <div className="grid grid-cols-4 gap-1">
              {(
                [
                  ['neutral', 'Nötr'],
                  ['happy', 'Mutlu'],
                  ['thinking', 'Düşünen'],
                  ['surprised', 'Şaşkın'],
                ] as Array<[CharacterExpressionType, string]>
              ).map(([expr, label]) => (
                <button
                  key={expr}
                  type="button"
                  onClick={() =>
                    onUpdateObject(selectedObject.id, {
                      characterConfig: { ...effectiveCharConfig, expression: expr },
                    })
                  }
                  className={`py-1 rounded text-[10px] font-semibold border ${effectiveCharConfig.expression === expr
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <label className="flex items-center justify-between text-[10px] text-slate-700 pt-0.5 cursor-pointer">
              <span>Konuşma (Lip-Sync) Aktif</span>
              <input
                type="checkbox"
                checked={Boolean(effectiveCharConfig.lipSyncEnabled)}
                onChange={(e) =>
                  onUpdateObject(selectedObject.id, {
                    characterConfig: { ...effectiveCharConfig, lipSyncEnabled: e.target.checked },
                  })
                }
                className="accent-indigo-600"
              />
            </label>
          </div>

          {/* Karakterin Aktif Hareketleri */}
          <div className="space-y-1.5 max-h-52 overflow-y-auto pr-0.5">
            {motionClips.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-200 p-4 text-center text-[11px] text-slate-400">
                Bu karakterde henüz hareket klibi yok. &ldquo;Hazır Hareketler&rdquo; sekmesinden ekleyin.
              </div>
            ) : (
              motionClips.map((clip, clipIdx) => (
                <MotionClipCard
                  key={clip.id}
                  clip={clip}
                  index={clipIdx}
                  totalCount={motionClips.length}
                  sceneDuration={sceneDuration}
                  motionPath={selectedObject.motionPath}
                  isSelected={selectedMotionClipId === clip.id}
                  onSelect={(id) => onSelectMotionClip?.(id)}
                  onUpdate={handleUpdateClip}
                  onUpdateTiming={handleUpdateClipTiming}
                  onMove={handleMoveClip}
                  onAlignToPrevious={handleAlignClipToPrevious}
                  onRemove={handleRemoveClip}
                />
              ))
            )}
          </div>

          {/* Kombinasyonu Paket Olarak Kaydet */}
          <div className="rounded-lg border border-indigo-200 bg-indigo-50/50 p-2 space-y-1.5">
            <div className="text-[10px] font-bold text-indigo-900 flex items-center gap-1">
              <Save className="w-3 h-3" /> Kombinasyonu Paket Olarak Kaydet
            </div>
            <div className="flex gap-1">
              <input
                type="text"
                value={packageNameInput}
                onChange={(e) => setPackageNameInput(e.target.value)}
                placeholder="Örn: Kartla Yürüyen Öğretmen"
                className="flex-1 px-2 py-1 text-[10px] rounded border border-indigo-200 bg-white"
              />
              <button
                type="button"
                disabled={motionClips.filter((c) => c.enabled !== false).length === 0}
                onClick={handleSavePackage}
                className="px-2 py-1 rounded bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white text-[10px] font-semibold"
              >
                Kaydet
              </button>
            </div>
          </div>

          {/* Kayıtlı Kullanıcı Paketleri */}
          {packages.length > 0 && (
            <div className="space-y-1">
              <div className="text-[10px] font-bold text-slate-600">
                Kayıtlı Hareket Paketlerim ({packages.length})
              </div>
              <div className="max-h-36 overflow-y-auto space-y-1">
                {packages.map((pkg) => (
                  <div
                    key={pkg.id}
                    className="rounded-lg border border-slate-200 bg-white p-1.5 flex items-center justify-between gap-1"
                  >
                    <div className="min-w-0 flex-1">
                      {editingPkgId === pkg.id ? (
                        <div className="flex items-center gap-1">
                          <input
                            type="text"
                            value={editingPkgName}
                            onChange={(e) => setEditingPkgName(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleCommitRenamePkg(pkg.id)}
                            className="w-full px-1 py-0.5 text-[10px] border rounded"
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={() => handleCommitRenamePkg(pkg.id)}
                            className="p-0.5 text-emerald-600"
                          >
                            <Check className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <div
                          className="text-[10px] font-semibold text-slate-800 truncate cursor-pointer"
                          onDoubleClick={() => {
                            setEditingPkgId(pkg.id);
                            setEditingPkgName(pkg.name);
                          }}
                          title="Yeniden adlandırmak için çift tıklayın"
                        >
                          {pkg.name}
                        </div>
                      )}
                      <div className="text-[9px] text-slate-400">
                        {pkg.clips.length} hareket birleşimi
                      </div>
                    </div>
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleTogglePkgFav(pkg.id)}
                        className={`p-1 rounded ${pkg.favorite ? 'text-amber-500' : 'text-slate-300 hover:text-amber-500'
                          }`}
                        title="Favori"
                      >
                        <Star className="w-3 h-3" fill={pkg.favorite ? 'currentColor' : 'none'} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDuplicatePackage(pkg)}
                        className="p-1 rounded text-slate-400 hover:text-indigo-600"
                        title="Çoğalt"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeletePackage(pkg.id)}
                        className="p-1 rounded text-slate-400 hover:text-rose-600"
                        title="Sil"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleApplyPackage(pkg)}
                        className="px-1.5 py-0.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[9px] font-semibold"
                      >
                        Uygula
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
