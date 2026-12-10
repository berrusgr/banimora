import React from 'react';
import { ChartsAndTablesRenderer } from '../components/ChartsAndTablesRenderer';
import { ElementsSvgRenderer } from '../components/ElementsSvgRenderer';
import { RoughBubbleVariant, RoughSpeechBubble } from '../components/RoughSpeechBubble';
import {
  AnimationComboPreset,
  AudioClip,
  CharacterConfig,
  ChartDataPoint,
  ChartPaletteId,
  CustomJointAngles,
  LibraryAssetItem,
  RigJointKey,
  Scene,
  SceneBackground,
  TableDataConfig,
  UploadedMediaKind,
  VectorAssetId,
} from '../types/studio';
import {
  computeVideoPlaybackTargetTime,
  isVideoMediaUrl,
} from '../utils/uploadedMediaHelpers';
import {
  getCachedSvgMarkupSync,
  isEditableSvgUrl,
  recolorSvgMarkupToDataUrl,
  resolveRecoloredSvgDataUrl,
} from '../utils/svgColorPalette';
import { Model3DCanvas } from '../components/Model3DCanvas';
import type { Model3DConfig } from '../types/studio';
import {
  ArticulatedCharacterRig,
  DEFAULT_CHARACTER_CONFIGS,
} from '../components/ArticulatedCharacterRig';
import {
  buildProceduralMicroLifeLayer,
  type TimelineRigBridgeResult,
} from '../utils/timelineRigBridge';
import {
  ComputedMathAssetState,
  MATH_ASSET_REGISTRY,
} from './mathAssetsRegistry';
import { MathAssetRenderer } from '../components/MathAssetRenderer';
import { renderLatexToHtml } from '../utils/latexRenderer';

const MATH_LIBRARY_ITEMS: LibraryAssetItem[] = Object.values(MATH_ASSET_REGISTRY)
  .filter((d): d is NonNullable<typeof d> => Boolean(d))
  .map((def) => ({
    id: def.id,
    name: def.name,
    subtitle: def.subtitle,
    category: 'objects',
    assetClass: def.assetClass,
    topic: def.topic,
    defaultWidth: def.defaultWidth,
    defaultHeight: def.defaultHeight,
    defaultColor: def.defaultColor,
    defaultSecondaryColor: def.defaultSecondaryColor,
    trackColor: def.trackColor,
    defaultAnimations: {
      enter: { type: 'pop', duration: 0.6, delay: 0, easing: 'spring' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'fade-out', duration: 0.5, delay: 0, easing: 'ease-out' },
    },
  }));

export const LIBRARY_ITEMS: LibraryAssetItem[] = [
  ...MATH_LIBRARY_ITEMS,
  {
    id: 'el-anim-compass-square',
    name: 'Sabit Pergelle Çember İçine Kare',
    subtitle: 'Hareketli Geometri Çizimi (Tek Açıklık)',
    category: 'objects',
    topic: 'geometry',
    defaultWidth: 320,
    defaultHeight: 250,
    defaultColor: '#2563EB',
    defaultSecondaryColor: '#1E293B',
    trackColor: '#2563EB',
  },
  {
    id: 'el-anim-square-equilateral',
    name: 'Kare İçine Eşkenar Üçgen',
    subtitle: 'Hareketli Geometri Çizimi (60°-60°-60°)',
    category: 'objects',
    topic: 'geometry',
    defaultWidth: 320,
    defaultHeight: 250,
    defaultColor: '#7C3AED',
    defaultSecondaryColor: '#1E293B',
    trackColor: '#7C3AED',
  },
  {
    id: 'el-anim-magnifying-glass',
    name: 'Canlı Büyüteç (2.6x)',
    subtitle: 'Altındaki Görseli 2.6x Büyüten Mercek (SVG)',
    category: 'objects',
    assetClass: 'animated',
    topic: 'tools',
    defaultWidth: 185,
    defaultHeight: 185,
    defaultColor: '#334155',
    defaultSecondaryColor: '#d97706',
    trackColor: '#0ea5e9',
  },
  // 3D MODELLER (GLB - THREE.JS)
  {
    id: 'obj-3d-sandalye',
    name: '3D Sandalye',
    subtitle: 'Etkileşimli 3D Model (.glb)',
    category: 'objects',
    topic: '3d-models',
    defaultWidth: 210,
    defaultHeight: 210,
    defaultColor: '#6366f1',
    defaultSecondaryColor: '#94a3b8',
    model3d: {
      modelUrl: './models/sandalye-3d.glb',
      rotX: 15,
      rotY: -35,
      rotZ: 0,
      zoom: 1,
      autoSpinSpeed: 0,
    },
    trackColor: '#6366f1',
  },
  // ============================================================================
  // 1. SLENDER PRO CHARACTER GROUP (MATCHING UPLOADED IMAGE 3: MAN WITH CLIPBOARD, WOMAN, SENIOR, YOUTH, CHILD)
  // ============================================================================
  {
    id: 'char-pro-sinan',
    name: 'Sinan Bey',
    subtitle: 'Kurumsal Eğitmen',
    category: 'characters',
    defaultWidth: 175,
    defaultHeight: 285,
    defaultColor: '#a3be4c',
    defaultSecondaryColor: '#364f59',
    trackColor: '#84cc16',
    characterConfig: DEFAULT_CHARACTER_CONFIGS['char-pro-sinan'],
    defaultAnimations: {
      enter: { type: 'none', duration: 0.9, delay: 0, easing: 'spring' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'char-pro-elvan',
    name: 'Elvan Öğretmen',
    subtitle: 'Kurumsal Eğitmen & Uzman',
    category: 'characters',
    defaultWidth: 170,
    defaultHeight: 280,
    defaultColor: '#e06d53',
    defaultSecondaryColor: '#2d3e4e',
    trackColor: '#f43f5e',
    characterConfig: DEFAULT_CHARACTER_CONFIGS['char-pro-elvan'],
    defaultAnimations: {
      enter: { type: 'none', duration: 0.8, delay: 0, easing: 'spring' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'char-pro-haluk',
    name: 'Prof. Haluk (Yaşlı)',
    subtitle: 'Kıdemli Akademisyen (Panolu)',
    category: 'characters',
    defaultWidth: 175,
    defaultHeight: 285,
    defaultColor: '#648894',
    defaultSecondaryColor: '#334155',
    trackColor: '#0284c7',
    characterConfig: DEFAULT_CHARACTER_CONFIGS['char-pro-haluk'],
    defaultAnimations: {
      enter: { type: 'none', duration: 0.9, delay: 0, easing: 'spring' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'char-pro-kaan',
    name: 'Kaan (Genç)',
    subtitle: 'Üniversite / Lise Genci (Pro)',
    category: 'characters',
    defaultWidth: 165,
    defaultHeight: 270,
    defaultColor: '#3b82f6',
    defaultSecondaryColor: '#364f59',
    trackColor: '#3b82f6',
    characterConfig: DEFAULT_CHARACTER_CONFIGS['char-pro-kaan'],
    defaultAnimations: {
      enter: { type: 'none', duration: 0.8, delay: 0, easing: 'spring' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'char-pro-efe',
    name: 'Küçük Efe (Çocuk)',
    subtitle: 'İlkokul Öğrencisi (Pro Stil)',
    category: 'characters',
    defaultWidth: 152,
    defaultHeight: 245,
    defaultColor: '#eab308',
    defaultSecondaryColor: '#364f59',
    trackColor: '#eab308',
    characterConfig: DEFAULT_CHARACTER_CONFIGS['char-pro-efe'],
    defaultAnimations: {
      enter: { type: 'none', duration: 0.8, delay: 0, easing: 'spring' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'char-pro-selma',
    name: 'Prof. Selma (Kadın)',
    subtitle: 'Kıdemli Kadın Akademisyen',
    category: 'characters',
    defaultWidth: 170,
    defaultHeight: 280,
    defaultColor: '#f8fafc',
    defaultSecondaryColor: '#4f46e5',
    trackColor: '#6366f1',
    characterConfig: DEFAULT_CHARACTER_CONFIGS['char-pro-selma'],
    defaultAnimations: {
      enter: { type: 'none', duration: 0.9, delay: 0, easing: 'spring' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'char-pro-defne',
    name: 'Ressam Pınar',
    subtitle: 'Ressam / Sanatçı',
    category: 'characters',
    defaultWidth: 162,
    defaultHeight: 268,
    defaultColor: '#ec4899',
    defaultSecondaryColor: '#1e3a5f',
    trackColor: '#ec4899',
    characterConfig: DEFAULT_CHARACTER_CONFIGS['char-pro-defne'],
    defaultAnimations: {
      enter: { type: 'none', duration: 0.8, delay: 0, easing: 'spring' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'char-pro-zeynep',
    name: 'Küçük Zeynep (Kız)',
    subtitle: 'İlkokul Kız Öğrencisi',
    category: 'characters',
    defaultWidth: 150,
    defaultHeight: 242,
    defaultColor: '#8b5cf6',
    defaultSecondaryColor: '#312e81',
    trackColor: '#8b5cf6',
    characterConfig: DEFAULT_CHARACTER_CONFIGS['char-pro-zeynep'],
    defaultAnimations: {
      enter: { type: 'none', duration: 0.8, delay: 0, easing: 'spring' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },

  // ============================================================================
  // 2. CLASSIC LINELESS CHARACTER TEMPLATES (MATCHING IMAGE 2 LINEUP)
  // ============================================================================
  {
    id: 'char-coach-emre',
    name: 'Emre Hoca',
    subtitle: 'Genç Eğitmen (Açık Gömlek)',
    category: 'characters',
    defaultWidth: 165,
    defaultHeight: 265,
    defaultColor: '#e4e4e7',
    defaultSecondaryColor: '#3f3f46',
    trackColor: '#3b82f6',
    characterConfig: DEFAULT_CHARACTER_CONFIGS['char-coach-emre'],
    defaultAnimations: {
      enter: { type: 'none', duration: 0.9, delay: 0, easing: 'spring' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'char-exec-kemal',
    name: 'Doç. Dr. Kemal',
    subtitle: 'Kıdemli Uzman (Cepli Gömlek)',
    category: 'characters',
    defaultWidth: 165,
    defaultHeight: 265,
    defaultColor: '#6ea0c8',
    defaultSecondaryColor: '#1f2428',
    trackColor: '#0284c7',
    characterConfig: DEFAULT_CHARACTER_CONFIGS['char-exec-kemal'],
    defaultAnimations: {
      enter: { type: 'none', duration: 0.8, delay: 0, easing: 'spring' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'char-prof-atlas',
    name: 'Prof. Dr. İlhan',
    subtitle: 'Bilge Profesör (Gözlüklü)',
    category: 'characters',
    defaultWidth: 165,
    defaultHeight: 260,
    defaultColor: '#a1a1aa',
    defaultSecondaryColor: '#27272a',
    trackColor: '#6366f1',
    characterConfig: DEFAULT_CHARACTER_CONFIGS['char-prof-atlas'],
    defaultAnimations: {
      enter: { type: 'none', duration: 0.9, delay: 0, easing: 'spring' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'char-teen-ege',
    name: 'Ege (Genç)',
    subtitle: 'Lise / Üniversite Öğrencisi',
    category: 'characters',
    defaultWidth: 160,
    defaultHeight: 255,
    defaultColor: '#27272a',
    defaultSecondaryColor: '#18181b',
    trackColor: '#a855f7',
    characterConfig: DEFAULT_CHARACTER_CONFIGS['char-teen-ege'],
    defaultAnimations: {
      enter: { type: 'none', duration: 0.8, delay: 0, easing: 'spring' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'char-astro-leo',
    name: 'Mert (Okul Çocuğu)',
    subtitle: 'Ortaokul Öğrencisi (Reglan)',
    category: 'characters',
    defaultWidth: 155,
    defaultHeight: 240,
    defaultColor: '#2f855a',
    defaultSecondaryColor: '#c56b62',
    trackColor: '#10b981',
    characterConfig: DEFAULT_CHARACTER_CONFIGS['char-astro-leo'],
    defaultAnimations: {
      enter: { type: 'none', duration: 0.8, delay: 0, easing: 'spring' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'char-kid-can',
    name: 'Küçük Can',
    subtitle: 'İlkokul Öğrencisi (Çocuk)',
    category: 'characters',
    defaultWidth: 148,
    defaultHeight: 230,
    defaultColor: '#1e4e79',
    defaultSecondaryColor: '#e2e8f0',
    trackColor: '#3b82f6',
    characterConfig: DEFAULT_CHARACTER_CONFIGS['char-kid-can'],
  },
  {
    id: 'char-dr-ada',
    name: 'Dr. Ada Bilgin',
    subtitle: 'Biyokimya Uzmanı (Kadın)',
    category: 'characters',
    defaultWidth: 160,
    defaultHeight: 255,
    defaultColor: '#6366f1',
    defaultSecondaryColor: '#27272a',
    trackColor: '#8b5cf6',
    characterConfig: DEFAULT_CHARACTER_CONFIGS['char-dr-ada'],
    defaultAnimations: {
      enter: { type: 'none', duration: 0.8, delay: 0, easing: 'spring' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'char-student-zeynep',
    name: 'Zeynep',
    subtitle: 'Genç Kız Öğrenci',
    category: 'characters',
    defaultWidth: 155,
    defaultHeight: 250,
    defaultColor: '#f472b6',
    defaultSecondaryColor: '#1e293b',
    trackColor: '#ec4899',
    characterConfig: DEFAULT_CHARACTER_CONFIGS['char-student-zeynep'],
  },

  // 15 CLASSIC PROFESSION CHARACTERS ("Meslekler")
  {
    id: 'char-prof-doctor',
    name: 'Doktor',
    subtitle: 'Doktor (Önlüklü)',
    category: 'characters',
    topic: 'Meslekler',
    defaultWidth: 160,
    defaultHeight: 260,
    defaultColor: '#f8fafc',
    defaultSecondaryColor: '#0284c7',
    trackColor: '#0284c7',
    characterConfig: DEFAULT_CHARACTER_CONFIGS['char-prof-doctor'],
    defaultAnimations: {
      enter: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'char-prof-nurse',
    name: 'Hemşire',
    subtitle: 'Hemşire',
    category: 'characters',
    topic: 'Meslekler',
    defaultWidth: 158,
    defaultHeight: 256,
    defaultColor: '#0d9488',
    defaultSecondaryColor: '#0f766e',
    trackColor: '#0d9488',
    characterConfig: DEFAULT_CHARACTER_CONFIGS['char-prof-nurse'],
    defaultAnimations: {
      enter: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'char-prof-teacher',
    name: 'Öğretmen',
    subtitle: 'Öğretmen',
    category: 'characters',
    topic: 'Meslekler',
    defaultWidth: 160,
    defaultHeight: 260,
    defaultColor: '#1d4ed8',
    defaultSecondaryColor: '#1e293b',
    trackColor: '#2563eb',
    characterConfig: DEFAULT_CHARACTER_CONFIGS['char-prof-teacher'],
    defaultAnimations: {
      enter: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'char-prof-police',
    name: 'Polis',
    subtitle: 'Polis Memuru',
    category: 'characters',
    topic: 'Meslekler',
    defaultWidth: 162,
    defaultHeight: 262,
    defaultColor: '#1e3a8a',
    defaultSecondaryColor: '#0f172a',
    trackColor: '#1d4ed8',
    characterConfig: DEFAULT_CHARACTER_CONFIGS['char-prof-police'],
    defaultAnimations: {
      enter: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'char-prof-firefighter',
    name: 'İtfaiyeci',
    subtitle: 'İtfaiyeci',
    category: 'characters',
    topic: 'Meslekler',
    defaultWidth: 164,
    defaultHeight: 264,
    defaultColor: '#dc2626',
    defaultSecondaryColor: '#991b1b',
    trackColor: '#ef4444',
    characterConfig: DEFAULT_CHARACTER_CONFIGS['char-prof-firefighter'],
    defaultAnimations: {
      enter: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'char-prof-chef',
    name: 'Aşçı',
    subtitle: 'Aşçı / Şef',
    category: 'characters',
    topic: 'Meslekler',
    defaultWidth: 160,
    defaultHeight: 260,
    defaultColor: '#ffffff',
    defaultSecondaryColor: '#1e293b',
    trackColor: '#f59e0b',
    characterConfig: DEFAULT_CHARACTER_CONFIGS['char-prof-chef'],
    defaultAnimations: {
      enter: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'char-prof-scientist',
    name: 'Bilim İnsanı',
    subtitle: 'Laboratuvar Araştırmacısı',
    category: 'characters',
    topic: 'Meslekler',
    defaultWidth: 160,
    defaultHeight: 260,
    defaultColor: '#f8fafc',
    defaultSecondaryColor: '#4f46e5',
    trackColor: '#6366f1',
    characterConfig: DEFAULT_CHARACTER_CONFIGS['char-prof-scientist'],
    defaultAnimations: {
      enter: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'char-prof-artist',
    name: 'Ressam',
    subtitle: 'Ressam (Bereli)',
    category: 'characters',
    topic: 'Meslekler',
    defaultWidth: 158,
    defaultHeight: 256,
    defaultColor: '#f43f5e',
    defaultSecondaryColor: '#334155',
    trackColor: '#f43f5e',
    characterConfig: DEFAULT_CHARACTER_CONFIGS['char-prof-artist'],
    defaultAnimations: {
      enter: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'char-prof-farmer',
    name: 'Çiftçi',
    subtitle: 'Çiftçi (Tulumlu)',
    category: 'characters',
    topic: 'Meslekler',
    defaultWidth: 162,
    defaultHeight: 262,
    defaultColor: '#16a34a',
    defaultSecondaryColor: '#1d4ed8',
    trackColor: '#16a34a',
    characterConfig: DEFAULT_CHARACTER_CONFIGS['char-prof-farmer'],
    defaultAnimations: {
      enter: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'char-prof-builder',
    name: 'İnşaat İşçisi',
    subtitle: 'İnşaat İşçisi (Baretli)',
    category: 'characters',
    topic: 'Meslekler',
    defaultWidth: 164,
    defaultHeight: 264,
    defaultColor: '#f97316',
    defaultSecondaryColor: '#334155',
    trackColor: '#f97316',
    characterConfig: DEFAULT_CHARACTER_CONFIGS['char-prof-builder'],
    defaultAnimations: {
      enter: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'char-prof-astronaut',
    name: 'Astronot',
    subtitle: 'Astronot (Uzay Kıyafetli)',
    category: 'characters',
    topic: 'Meslekler',
    defaultWidth: 166,
    defaultHeight: 266,
    defaultColor: '#f1f5f9',
    defaultSecondaryColor: '#cbd5e1',
    trackColor: '#38bdf8',
    characterConfig: DEFAULT_CHARACTER_CONFIGS['char-prof-astronaut'],
    defaultAnimations: {
      enter: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'char-prof-pilot',
    name: 'Pilot',
    subtitle: 'Uçak Pilotu',
    category: 'characters',
    topic: 'Meslekler',
    defaultWidth: 162,
    defaultHeight: 262,
    defaultColor: '#0f172a',
    defaultSecondaryColor: '#1e293b',
    trackColor: '#0284c7',
    characterConfig: DEFAULT_CHARACTER_CONFIGS['char-prof-pilot'],
    defaultAnimations: {
      enter: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'char-prof-mechanic',
    name: 'Tamirci',
    subtitle: 'Oto / Teknik Tamirci',
    category: 'characters',
    topic: 'Meslekler',
    defaultWidth: 162,
    defaultHeight: 262,
    defaultColor: '#2563eb',
    defaultSecondaryColor: '#1e40af',
    trackColor: '#2563eb',
    characterConfig: DEFAULT_CHARACTER_CONFIGS['char-prof-mechanic'],
    defaultAnimations: {
      enter: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'char-prof-dentist',
    name: 'Diş Hekimi',
    subtitle: 'Diş Hekimi (Maskeli)',
    category: 'characters',
    topic: 'Meslekler',
    defaultWidth: 158,
    defaultHeight: 256,
    defaultColor: '#f8fafc',
    defaultSecondaryColor: '#06b6d4',
    trackColor: '#06b6d4',
    characterConfig: DEFAULT_CHARACTER_CONFIGS['char-prof-dentist'],
    defaultAnimations: {
      enter: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'char-prof-vet',
    name: 'Veteriner',
    subtitle: 'Veteriner Hekim',
    category: 'characters',
    topic: 'Meslekler',
    defaultWidth: 160,
    defaultHeight: 260,
    defaultColor: '#10b981',
    defaultSecondaryColor: '#047857',
    trackColor: '#10b981',
    characterConfig: DEFAULT_CHARACTER_CONFIGS['char-prof-vet'],
    defaultAnimations: {
      enter: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },

  // EDUCATIONAL & SCIENCE OBJECTS (SVG)
  {
    id: 'obj-geometrik-cisimler',
    name: 'Geometrik Cisimler Seti',
    subtitle: 'Koni, Silindir, Küp, Piramit, Küre',
    category: 'objects',
    defaultWidth: 240,
    defaultHeight: 106,
    defaultColor: '#f59e0b',
    defaultSecondaryColor: '#3b82f6',
    imageUrl: './objects/geometrik-cisimler.svg',
    trackColor: '#f59e0b',
  },
  {
    id: 'obj-cetvel-gonye-pergel',
    name: 'Cetvel, Gönye ve Pergel',
    subtitle: 'Geometri Çizim Takımı',
    category: 'objects',
    defaultWidth: 170,
    defaultHeight: 190,
    defaultColor: '#d97706',
    defaultSecondaryColor: '#92400e',
    imageUrl: './objects/cetvel-gonye-pergel.svg',
    trackColor: '#d97706',
  },
  {
    id: 'obj-ogretmen-masasi',
    name: 'Öğretmen Masası',
    subtitle: 'Bilgisayarlı Sınıf Masası',
    category: 'objects',
    defaultWidth: 260,
    defaultHeight: 162,
    defaultColor: '#d97706',
    defaultSecondaryColor: '#64748b',
    imageUrl: './objects/ogretmen-masasi.svg',
    trackColor: '#b45309',
  },
  {
    id: 'obj-robotik-kol',
    name: 'Robotik Kol',
    subtitle: 'STEM & Kodlama Atölyesi',
    category: 'objects',
    defaultWidth: 165,
    defaultHeight: 214,
    defaultColor: '#f97316',
    defaultSecondaryColor: '#3b82f6',
    imageUrl: './objects/robotik-kol.svg',
    trackColor: '#f97316',
  },
  {
    id: 'obj-3d-yazici',
    name: '3D Yazıcı',
    subtitle: 'Üç Boyutlu Üretim Cihazı',
    category: 'objects',
    defaultWidth: 175,
    defaultHeight: 218,
    defaultColor: '#334155',
    defaultSecondaryColor: '#3b82f6',
    imageUrl: './objects/3d-yazici.svg',
    trackColor: '#334155',
  },
  {
    id: 'obj-mikroskop-pro',
    name: 'Laboratuvar Mikroskobu',
    subtitle: 'Fen Bilimleri İnceleme Cihazı',
    category: 'objects',
    defaultWidth: 135,
    defaultHeight: 224,
    defaultColor: '#0d9488',
    defaultSecondaryColor: '#334155',
    imageUrl: './objects/mikroskop-pro.svg',
    trackColor: '#0d9488',
  },
  {
    id: 'obj-deney-tupleri-pro',
    name: 'Deney Tüpleri ve Beherler',
    subtitle: 'Kimya Laboratuvar Seti',
    category: 'objects',
    defaultWidth: 230,
    defaultHeight: 111,
    defaultColor: '#0ea5e9',
    defaultSecondaryColor: '#10b981',
    imageUrl: './objects/deney-tupleri-pro.svg',
    trackColor: '#0ea5e9',
  },
  {
    id: 'obj-dna-modeli-pro',
    name: 'DNA Sarmal Modeli',
    subtitle: 'Biyoloji & Genetik Modeli',
    category: 'objects',
    defaultWidth: 105,
    defaultHeight: 250,
    defaultColor: '#0284c7',
    defaultSecondaryColor: '#ef4444',
    imageUrl: './objects/dna-modeli-pro.svg',
    trackColor: '#0284c7',
  },
  {
    id: 'obj-cami-maketi',
    name: 'Cami Maketi',
    subtitle: 'Mimari & Kültürel Model',
    category: 'objects',
    defaultWidth: 220,
    defaultHeight: 182,
    defaultColor: '#0d9488',
    defaultSecondaryColor: '#b45309',
    imageUrl: './objects/cami-maketi.svg',
    trackColor: '#0f766e',
  },
  {
    id: 'obj-rahle-kitap',
    name: 'Rahle ve Açık Kitap',
    subtitle: 'Ahşap Oymalı Rahle',
    category: 'objects',
    defaultWidth: 200,
    defaultHeight: 163,
    defaultColor: '#92400e',
    defaultSecondaryColor: '#fef3c7',
    imageUrl: './objects/rahle-kitap.svg',
    trackColor: '#92400e',
  },
  // FRAKTALLER (MATEMATİK & DOĞA)
  {
    id: 'obj-fraktal-koch-kar-tanesi',
    name: 'Koch Kar Tanesi Fraktalı',
    subtitle: 'Kendine Benzer Geometri',
    category: 'objects',
    topic: 'geometry',
    defaultWidth: 192,
    defaultHeight: 220,
    defaultColor: '#3b82f6',
    defaultSecondaryColor: '#38bdf8',
    imageUrl: './objects/fraktal-koch-kar-tanesi.png',
    trackColor: '#3b82f6',
  },
  {
    id: 'obj-fraktal-sierpinski-ucgeni',
    name: 'Sierpinski Üçgeni Fraktalı',
    subtitle: 'Üçgen Özyinelemeli Fraktal',
    category: 'objects',
    topic: 'geometry',
    defaultWidth: 220,
    defaultHeight: 194,
    defaultColor: '#0d9488',
    defaultSecondaryColor: '#eab308',
    imageUrl: './objects/fraktal-sierpinski-ucgeni.png',
    trackColor: '#0d9488',
  },
  {
    id: 'obj-fraktal-sierpinski-halisi',
    name: 'Sierpinski Halısı Fraktalı',
    subtitle: 'Kare Özyinelemeli Fraktal',
    category: 'objects',
    topic: 'geometry',
    defaultWidth: 200,
    defaultHeight: 200,
    defaultColor: '#f97316',
    defaultSecondaryColor: '#2563eb',
    imageUrl: './objects/fraktal-sierpinski-halisi.png',
    trackColor: '#f97316',
  },
  {
    id: 'obj-fraktal-cantor-kumesi',
    name: 'Cantor Kümesi Fraktalı',
    subtitle: 'Adım Adım Bölünme (n=1..4)',
    category: 'objects',
    topic: 'geometry',
    defaultWidth: 240,
    defaultHeight: 113,
    defaultColor: '#1d4ed8',
    defaultSecondaryColor: '#60a5fa',
    imageUrl: './objects/fraktal-cantor-kumesi.png',
    trackColor: '#1d4ed8',
  },
  {
    id: 'obj-fraktal-pisagor-agaci',
    name: 'Pisagor Ağacı Fraktalı',
    subtitle: 'Dik Üçgen ve Kareler Fraktalı',
    category: 'objects',
    topic: 'geometry',
    defaultWidth: 230,
    defaultHeight: 158,
    defaultColor: '#15803d',
    defaultSecondaryColor: '#9a3412',
    imageUrl: './objects/fraktal-pisagor-agaci.png',
    trackColor: '#15803d',
  },
  {
    id: 'obj-fraktal-mandelbrot',
    name: 'Mandelbrot Kümesi Fraktalı',
    subtitle: 'Karmaşık Düzlem Fraktalı',
    category: 'objects',
    topic: 'geometry',
    defaultWidth: 210,
    defaultHeight: 201,
    defaultColor: '#7e22ce',
    defaultSecondaryColor: '#f97316',
    imageUrl: './objects/fraktal-mandelbrot.png',
    trackColor: '#7e22ce',
  },
  {
    id: 'obj-fraktal-julia-kumesi',
    name: 'Julia Kümesi Fraktalı',
    subtitle: 'Spiral Karmaşık Fraktal',
    category: 'objects',
    topic: 'geometry',
    defaultWidth: 230,
    defaultHeight: 173,
    defaultColor: '#ec4899',
    defaultSecondaryColor: '#facc15',
    imageUrl: './objects/fraktal-julia-kumesi.png',
    trackColor: '#ec4899',
  },
  {
    id: 'obj-fraktal-ejderha-egrisi',
    name: 'Ejderha Eğrisi Fraktalı',
    subtitle: 'Heighway Dragon Eğrisi',
    category: 'objects',
    topic: 'geometry',
    defaultWidth: 235,
    defaultHeight: 143,
    defaultColor: '#06b6d4',
    defaultSecondaryColor: '#ec4899',
    imageUrl: './objects/fraktal-ejderha-egrisi.png',
    trackColor: '#06b6d4',
  },
  {
    id: 'obj-fraktal-romanesco',
    name: 'Romanesco Brokoli Fraktalı',
    subtitle: 'Doğadaki Fibonacci Fraktalı',
    category: 'objects',
    topic: 'geometry',
    defaultWidth: 205,
    defaultHeight: 196,
    defaultColor: '#65a30d',
    defaultSecondaryColor: '#84cc16',
    imageUrl: './objects/fraktal-romanesco.png',
    trackColor: '#65a30d',
  },
  {
    id: 'obj-fraktal-barnsley-egrelti',
    name: 'Barnsley Eğrelti Otu Fraktalı',
    subtitle: 'Doğadaki Yaprak Fraktalı',
    category: 'objects',
    topic: 'geometry',
    defaultWidth: 148,
    defaultHeight: 230,
    defaultColor: '#166534',
    defaultSecondaryColor: '#22c55e',
    imageUrl: './objects/fraktal-barnsley-egrelti.png',
    trackColor: '#166534',
  },
  // SANDALYELER (30 VEKTÖREL SVG - ÖN / ÇAPRAZ / YAN)
  ...(
    [
      {
        slug: 'sandalye-ofis',
        name: 'Ofis Sandalyesi',
        color: '#1e3a5f',
        sec: '#0f172a',
        dims: { on: [126, 180], capraz: [122, 180], yan: [121, 180] },
      },
      {
        slug: 'sandalye-misafir',
        name: 'Misafir Sandalyesi',
        color: '#334155',
        sec: '#1e293b',
        dims: { on: [130, 180], capraz: [145, 180], yan: [126, 180] },
      },
      {
        slug: 'sandalye-okul-mavi',
        name: 'Mavi Okul Sandalyesi',
        color: '#2563eb',
        sec: '#94a3b8',
        dims: { on: [121, 180], capraz: [141, 180], yan: [120, 180] },
      },
      {
        slug: 'sandalye-yazitablali-ahsap',
        name: 'Yazı Tablalı Sıra',
        color: '#d97706',
        sec: '#64748b',
        dims: { on: [135, 180], capraz: [134, 180], yan: [154, 180] },
      },
      {
        slug: 'sandalye-ahsap-ogrenci',
        name: 'Ahşap Öğrenci Sandalyesi',
        color: '#d97706',
        sec: '#64748b',
        dims: { on: [114, 180], capraz: [134, 180], yan: [120, 180] },
      },
      {
        slug: 'sandalye-ergonomik-kirmizi',
        name: 'Kırmızı Ergonomik Sandalye',
        color: '#ef4444',
        sec: '#94a3b8',
        dims: { on: [118, 180], capraz: [138, 180], yan: [117, 180] },
      },
      {
        slug: 'sandalye-citali-ahsap',
        name: 'Ahşap Çıtalı Sandalye',
        color: '#d97706',
        sec: '#334155',
        dims: { on: [115, 180], capraz: [133, 180], yan: [119, 180] },
      },
      {
        slug: 'sandalye-laboratuvar-tabure',
        name: 'Laboratuvar Taburesi',
        color: '#d97706',
        sec: '#64748b',
        dims: { on: [94, 190], capraz: [111, 190], yan: [105, 190] },
      },
      {
        slug: 'sandalye-katlanir-tablali',
        name: 'Katlanır Tablalı Sandalye',
        color: '#1e3a5f',
        sec: '#64748b',
        dims: { on: [130, 180], capraz: [134, 180], yan: [148, 180] },
      },
      {
        slug: 'sandalye-konferans-yesil',
        name: 'Yeşil Konferans Sandalyesi',
        color: '#16a34a',
        sec: '#94a3b8',
        dims: { on: [115, 180], capraz: [133, 180], yan: [122, 180] },
      },
    ] as const
  ).flatMap((chair) =>
    (
      [
        { key: 'on', label: 'Ön' },
        { key: 'capraz', label: 'Çapraz' },
        { key: 'yan', label: 'Yan' },
      ] as const
    ).map((angle): LibraryAssetItem => ({
      id: `obj-${chair.slug}-${angle.key}` as VectorAssetId,
      name: `${chair.name} (${angle.label})`,
      subtitle: `Sandalye — ${angle.label} Açı (SVG)`,
      category: 'objects',
      defaultWidth: chair.dims[angle.key][0],
      defaultHeight: chair.dims[angle.key][1],
      defaultColor: chair.color,
      defaultSecondaryColor: chair.sec,
      imageUrl: `./objects/${chair.slug}-${angle.key}.svg`,
      trackColor: chair.color,
    }))
  ),
  // KALEMLER (9 VEKTÖREL SVG)
  ...(
    [
      { slug: 'kalem-kursun-sari', name: 'Kurşun Kalem (Silgili)', sub: 'Klasik Sarı Kalem (SVG)', color: '#f59e0b', sec: '#f43f5e' },
      { slug: 'kalem-tukenmez-mavi', name: 'Tükenmez Kalem (Mavi)', sub: 'Basmalı Kalem (SVG)', color: '#1d4ed8', sec: '#cbd5e1' },
      { slug: 'kalem-uclu-yesil', name: 'Uçlu Kalem (Yeşil)', sub: 'Mekanik Kalem (SVG)', color: '#14532d', sec: '#94a3b8' },
      { slug: 'kalem-dolma-lacivert', name: 'Dolma Kalem (Lacivert)', sub: 'Altın Uçlu Kalem (SVG)', color: '#1e293b', sec: '#eab308' },
      { slug: 'kalem-tahta-mavi', name: 'Tahta Kalemi (Mavi)', sub: 'Beyaz Tahta Marker (SVG)', color: '#2563eb', sec: '#e2e8f0' },
      { slug: 'kalem-fosforlu-sari', name: 'Fosforlu Kalem (Sarı)', sub: 'İşaretleme Kalemi (SVG)', color: '#d9f99d', sec: '#64748b' },
      { slug: 'kalem-keceli-turkuaz', name: 'Keçeli Kalem (Turkuaz)', sub: 'Çizim & Boyama Kalemi (SVG)', color: '#14b8a6', sec: '#0f766e' },
      { slug: 'kalem-pastel-mor', name: 'Pastel Boya (Mor)', sub: 'Sanat & Boyama Kalemi (SVG)', color: '#9333ea', sec: '#d8b4fe' },
      { slug: 'kalem-kuru-boya-kirmizi', name: 'Kırmızı Kuru Boya', sub: 'Renkli Boya Kalemi (SVG)', color: '#dc2626', sec: '#fde68a' },
    ] as const
  ).map((pen): LibraryAssetItem => ({
    id: `obj-${pen.slug}` as VectorAssetId,
    name: pen.name,
    subtitle: pen.sub,
    category: 'objects',
    defaultWidth: 140,
    defaultHeight: 140,
    defaultColor: pen.color,
    defaultSecondaryColor: pen.sec,
    imageUrl: `./objects/${pen.slug}.svg`,
    trackColor: pen.color,
  })),
  // TEKNOLOJİ & ÇERÇEVELER (8 ŞEFFAF EKRAN ÇERÇEVESİ)
  ...(
    [
      { slug: 'cerceve-laptop', name: 'Dizüstü Bilgisayar Çerçevesi', sub: 'Teknoloji Çerçevesi (Şeffaf Ekran)', w: 380, h: 220, color: '#334155' },
      { slug: 'cerceve-monitor', name: 'Masaüstü Monitör Çerçevesi', sub: 'Teknoloji Çerçevesi (Şeffaf Ekran)', w: 340, h: 250, color: '#1e293b' },
      { slug: 'cerceve-tablet', name: 'Tablet Ekran Çerçevesi', sub: 'Teknoloji Çerçevesi (Şeffaf Ekran)', w: 340, h: 240, color: '#1e293b' },
      { slug: 'cerceve-telefon', name: 'Akıllı Telefon Çerçevesi', sub: 'Teknoloji Çerçevesi (Şeffaf Ekran)', w: 170, h: 352, color: '#0f172a' },
      { slug: 'cerceve-tarayici', name: 'Web Tarayıcı Penceresi', sub: 'Teknoloji Çerçevesi (Şeffaf Ekran)', w: 390, h: 250, color: '#64748b' },
      { slug: 'cerceve-video-oynatici', name: 'Video Oynatıcı Çerçevesi', sub: 'YouTube / Video Arayüzü', w: 390, h: 221, color: '#dc2626' },
      { slug: 'cerceve-sosyal-gonderi', name: 'Sosyal Medya Gönderi Çerçevesi', sub: 'Kare Gönderi Arayüzü', w: 230, h: 321, color: '#ec4899' },
      { slug: 'cerceve-dikey-reels', name: 'Dikey Video / Reels Çerçevesi', sub: 'Mobil Dikey Video Arayüzü', w: 185, h: 344, color: '#475569' },
    ] as const
  ).map((fr): LibraryAssetItem => ({
    id: `obj-${fr.slug}` as VectorAssetId,
    name: fr.name,
    subtitle: fr.sub,
    category: 'objects',
    topic: 'tech-frames',
    defaultWidth: fr.w,
    defaultHeight: fr.h,
    defaultColor: fr.color,
    defaultSecondaryColor: '#e2e8f0',
    imageUrl: `./objects/${fr.slug}.png`,
    trackColor: fr.color,
  })),
  {
    id: 'obj-planet-saturn',
    name: 'Gezegen (Satürn)',
    subtitle: 'Halkalı Gaz Devi',
    category: 'objects',
    defaultWidth: 190,
    defaultHeight: 140,
    defaultColor: '#f59e0b',
    defaultSecondaryColor: '#818cf8',
    trackColor: '#f59e0b',
    defaultAnimations: {
      enter: { type: 'bounce-in', duration: 1.0, delay: 0.2, easing: 'spring' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'shrink', duration: 0.6, delay: 0, easing: 'ease-in-out' },
    },
  },
  {
    id: 'obj-microscope',
    name: 'Mikroskop',
    subtitle: 'Optik Laboratuvar Cihazı',
    category: 'objects',
    defaultWidth: 145,
    defaultHeight: 175,
    defaultColor: '#6366f1',
    defaultSecondaryColor: '#14b8a6',
    trackColor: '#14b8a6',
    defaultAnimations: {
      enter: { type: 'pop', duration: 0.8, delay: 0, easing: 'spring' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'fade-out', duration: 0.6, delay: 0, easing: 'ease-out' },
    },
  },
  {
    id: 'obj-test-tube',
    name: 'Deney Tüpü & Beher',
    subtitle: 'Kimyasal Reaksiyon Seti',
    category: 'objects',
    defaultWidth: 140,
    defaultHeight: 165,
    defaultColor: '#10b981',
    defaultSecondaryColor: '#8b5cf6',
    trackColor: '#10b981',
    defaultAnimations: {
      enter: { type: 'bounce-in', duration: 0.8, delay: 0, easing: 'spring' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'fade-out', duration: 0.5, delay: 0, easing: 'ease-out' },
    },
  },
  {
    id: 'obj-atom-model',
    name: 'Atom Modeli',
    subtitle: 'Elektron Yörüngeli Çekirdek',
    category: 'objects',
    defaultWidth: 160,
    defaultHeight: 160,
    defaultColor: '#06b6d4',
    defaultSecondaryColor: '#f43f5e',
    trackColor: '#06b6d4',
    defaultAnimations: {
      enter: { type: 'pop', duration: 0.8, delay: 0, easing: 'spring' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'shrink', duration: 0.6, delay: 0, easing: 'ease-out' },
    },
  },
  {
    id: 'obj-dna-helix',
    name: 'DNA Çift Sarmalı',
    subtitle: 'Genetik & Moleküler Biyoloji',
    category: 'objects',
    defaultWidth: 130,
    defaultHeight: 185,
    defaultColor: '#8b5cf6',
    defaultSecondaryColor: '#ec4899',
    trackColor: '#ec4899',
    defaultAnimations: {
      enter: { type: 'draw', duration: 1.4, delay: 0, easing: 'ease-out' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'fade-out', duration: 0.6, delay: 0, easing: 'ease-out' },
    },
  },
  {
    id: 'obj-speech-bubble',
    name: 'Konuşma Balonu',
    subtitle: 'Diyalog & Açıklama Kutusu',
    category: 'objects',
    defaultWidth: 250,
    defaultHeight: 115,
    defaultColor: '#4f46e5',
    defaultSecondaryColor: '#ffffff',
    defaultText: 'Satürn’ün halkaları %99 saf su buzundan oluşur!',
    defaultFontSize: 15,
    trackColor: '#818cf8',
    defaultAnimations: {
      enter: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'obj-lightbulb',
    name: 'Fikir Ampulü',
    subtitle: 'İpucu & Önemli Kavram',
    category: 'objects',
    defaultWidth: 120,
    defaultHeight: 145,
    defaultColor: '#eab308',
    defaultSecondaryColor: '#6366f1',
    trackColor: '#eab308',
    defaultAnimations: {
      enter: { type: 'bounce-in', duration: 0.8, delay: 0, easing: 'spring' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'shrink', duration: 0.5, delay: 0, easing: 'ease-out' },
    },
  },
  {
    id: 'obj-prism-geo',
    name: 'Geometrik Prizma',
    subtitle: '3B Optik & Geometri Şekli',
    category: 'objects',
    defaultWidth: 145,
    defaultHeight: 145,
    defaultColor: '#6366f1',
    defaultSecondaryColor: '#22d3ee',
    trackColor: '#22d3ee',
    defaultAnimations: {
      enter: { type: 'draw', duration: 1.2, delay: 0, easing: 'ease-in-out' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'fade-out', duration: 0.5, delay: 0, easing: 'ease-out' },
    },
  },
  {
    id: 'obj-arrow-neon',
    name: 'Vurgu Oku',
    subtitle: 'Yönlendirme & Diyagram Oku',
    category: 'objects',
    defaultWidth: 150,
    defaultHeight: 70,
    defaultColor: '#f43f5e',
    defaultSecondaryColor: '#fbbf24',
    trackColor: '#f43f5e',
    defaultAnimations: {
      enter: { type: 'draw', duration: 0.9, delay: 0, easing: 'ease-out' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'fade-out', duration: 0.5, delay: 0, easing: 'ease-out' },
    },
  },
  {
    id: 'obj-magnet',
    name: 'U Mıknatıs',
    subtitle: 'Manyetik Alan & Fizik',
    category: 'objects',
    defaultWidth: 135,
    defaultHeight: 145,
    defaultColor: '#ef4444',
    defaultSecondaryColor: '#3b82f6',
    trackColor: '#ef4444',
  },

  // TEXT & TYPOGRAPHY CALLOUTS
  {
    id: 'text-heading',
    name: 'Ana Başlık Metni',
    subtitle: 'Büyük Bölüm Başlığı',
    category: 'text',
    defaultWidth: 420,
    defaultHeight: 74,
    defaultColor: '#18181b',
    defaultSecondaryColor: '#6366f1',
    defaultText: 'BÖLÜM 1: GÜNEŞ SİSTEMİ KEŞFİ',
    defaultFontSize: 28,
    trackColor: '#a855f7',
    defaultAnimations: {
      enter: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'text-subheading',
    name: 'Alt Başlık & Açıklama',
    subtitle: 'Konu Özeti Bandı',
    category: 'text',
    defaultWidth: 380,
    defaultHeight: 60,
    defaultColor: '#4f46e5',
    defaultSecondaryColor: '#e0e7ff',
    defaultText: 'Yörünge Hızı ve Kütleçekim Kuvveti Analizi',
    defaultFontSize: 18,
    trackColor: '#6366f1',
    defaultAnimations: {
      enter: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'text-formula',
    name: 'Bilimsel Formül Kartı',
    subtitle: 'Denklem & Matematik Kutusu',
    category: 'text',
    defaultWidth: 310,
    defaultHeight: 85,
    defaultColor: '#0f172a',
    defaultSecondaryColor: '#38bdf8',
    defaultText: 'F = G · (m₁ · m₂) / r²',
    defaultFontSize: 24,
    trackColor: '#0ea5e9',
    defaultAnimations: {
      enter: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'text-callout',
    name: 'Önemli Bilgi Etiketi',
    subtitle: 'Numaralı Ders Notu Kartı',
    category: 'text',
    defaultWidth: 320,
    defaultHeight: 90,
    defaultColor: '#7c3aed',
    defaultSecondaryColor: '#f59e0b',
    defaultText: 'İPUCU: Gaz devlerinin katı bir yüzeyi yoktur.',
    defaultFontSize: 16,
    trackColor: '#8b5cf6',
    defaultAnimations: {
      enter: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'text-sticky-note',
    name: 'Yapışkan Not (Post-it)',
    subtitle: 'Kıvrık Köşeli Ders Notu',
    category: 'text',
    defaultWidth: 230,
    defaultHeight: 160,
    defaultColor: '#fef08a',
    defaultSecondaryColor: '#eab308',
    defaultText: 'Unutma: Bu kavramı örneklerle pekiştir!',
    defaultFontSize: 17,
    trackColor: '#eab308',
    defaultAnimations: {
      enter: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'text-quote',
    name: 'Alıntı / Söz Kutusu',
    subtitle: 'Tırnak İşaretli Vurgu',
    category: 'text',
    defaultWidth: 360,
    defaultHeight: 110,
    defaultColor: '#1e293b',
    defaultSecondaryColor: '#6366f1',
    defaultText: 'Bilim, merakla başlayan bir yolculuktur.',
    defaultFontSize: 18,
    trackColor: '#6366f1',
    defaultAnimations: {
      enter: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'text-thought-bubble',
    name: 'Düşünce Balonu',
    subtitle: 'Bulut Şekilli İç Ses',
    category: 'text',
    defaultWidth: 260,
    defaultHeight: 120,
    defaultColor: '#0ea5e9',
    defaultSecondaryColor: '#ffffff',
    defaultText: 'Acaba bunun sonucu nasıl değişir?',
    defaultFontSize: 15,
    trackColor: '#38bdf8',
    defaultAnimations: {
      enter: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'text-warning-box',
    name: 'Uyarı / Dikkat Kutusu',
    subtitle: 'Önemli Hatırlatma Bandı',
    category: 'text',
    defaultWidth: 330,
    defaultHeight: 88,
    defaultColor: '#dc2626',
    defaultSecondaryColor: '#fef2f2',
    defaultText: 'DİKKAT: Birimleri dönüştürmeyi unutmayın!',
    defaultFontSize: 16,
    trackColor: '#ef4444',
    defaultAnimations: {
      enter: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'text-tip-box',
    name: 'İpucu / Çözüm Kutusu',
    subtitle: 'Yeşil Rehber Kartı',
    category: 'text',
    defaultWidth: 330,
    defaultHeight: 88,
    defaultColor: '#059669',
    defaultSecondaryColor: '#ecfdf5',
    defaultText: 'İPUCU: Önce verilenleri listeleyin.',
    defaultFontSize: 16,
    trackColor: '#10b981',
    defaultAnimations: {
      enter: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'text-chalkboard',
    name: 'Yazı Tahtası Kutusu',
    subtitle: 'Sınıf Tahtası Görünümlü Metin',
    category: 'text',
    defaultWidth: 360,
    defaultHeight: 130,
    defaultColor: '#14532d',
    defaultSecondaryColor: '#b45309',
    defaultText: 'Günün Konusu: Kesirler ve Oran',
    defaultFontSize: 20,
    trackColor: '#16a34a',
    defaultAnimations: {
      enter: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'text-hanging-board',
    name: 'Askılı Sarı Tabela',
    subtitle: 'Transparan askılı beyaz metin kutusu',
    category: 'text',
    defaultWidth: 320,
    defaultHeight: 232,
    defaultColor: '#1e293b',
    defaultSecondaryColor: '#f6bd00',
    defaultText: 'KONU BAŞLIĞI\nAçıklama metnini buraya yazın.',
    defaultFontSize: 18,
    trackColor: '#eab308',
    defaultAnimations: {
      enter: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'text-rough-speech',
    name: 'Klasik Konuşma Balonu',
    subtitle: 'Rough.js dalgalı konuşma balonu',
    category: 'text',
    defaultWidth: 260,
    defaultHeight: 132,
    defaultColor: '#1e293b',
    defaultSecondaryColor: '#ffffff',
    defaultText: 'Merhaba! Bugün birlikte keşfedelim.',
    defaultFontSize: 15,
    trackColor: '#3b82f6',
    defaultAnimations: {
      enter: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'text-rough-speech-oval',
    name: 'Oval Konuşma Balonu',
    subtitle: 'Rough.js oval konuşma balonu',
    category: 'text',
    defaultWidth: 260,
    defaultHeight: 132,
    defaultColor: '#1e293b',
    defaultSecondaryColor: '#ffffff',
    defaultText: 'Harika bir fikir! Hemen deneyelim.',
    defaultFontSize: 15,
    trackColor: '#2563eb',
    defaultAnimations: {
      enter: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'text-rough-speech-side',
    name: 'Yandan Kuyruklu Balon',
    subtitle: 'Rough.js yan ok konuşma balonu',
    category: 'text',
    defaultWidth: 260,
    defaultHeight: 132,
    defaultColor: '#1e293b',
    defaultSecondaryColor: '#ffffff',
    defaultText: 'Buraya dikkatlice bakalım!',
    defaultFontSize: 15,
    trackColor: '#0284c7',
    defaultAnimations: {
      enter: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'text-rough-speech-cloud',
    name: 'Bulut Konuşma Balonu',
    subtitle: 'Rough.js bulut kuyruklu balon',
    category: 'text',
    defaultWidth: 260,
    defaultHeight: 132,
    defaultColor: '#0369a1',
    defaultSecondaryColor: '#f0f9ff',
    defaultText: 'Yumuşacık bir anlatımla başlayalım.',
    defaultFontSize: 14,
    trackColor: '#0ea5e9',
    defaultAnimations: {
      enter: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'text-rough-thought',
    name: 'Bulut Düşünce Balonu',
    subtitle: 'Rough.js bulut düşünce balonu',
    category: 'text',
    defaultWidth: 260,
    defaultHeight: 132,
    defaultColor: '#1e293b',
    defaultSecondaryColor: '#f8fafc',
    defaultText: 'Acaba bunun arkasındaki sebep ne olabilir?',
    defaultFontSize: 14,
    trackColor: '#8b5cf6',
    defaultAnimations: {
      enter: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'text-rough-thought-double',
    name: 'Çift Çizgili Düşünce',
    subtitle: 'Rough.js çift konturlu düşünce balonu',
    category: 'text',
    defaultWidth: 260,
    defaultHeight: 132,
    defaultColor: '#4338ca',
    defaultSecondaryColor: '#eef2ff',
    defaultText: 'Bunu farklı bir açıdan düşünsek?',
    defaultFontSize: 14,
    trackColor: '#6366f1',
    defaultAnimations: {
      enter: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'text-rough-burst',
    name: 'Yıldız Patlaması Kutusu',
    subtitle: 'Rough.js efekt vurgu balonu',
    category: 'text',
    defaultWidth: 260,
    defaultHeight: 138,
    defaultColor: '#b45309',
    defaultSecondaryColor: '#fef08a',
    defaultText: 'SÜPER!\nÖnemli Nokta!',
    defaultFontSize: 15,
    trackColor: '#f59e0b',
    defaultAnimations: {
      enter: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'text-rough-zigzag',
    name: 'Zig-Zag Dikkat Kutusu',
    subtitle: 'Rough.js zig-zag kenarlı vurgu',
    category: 'text',
    defaultWidth: 260,
    defaultHeight: 132,
    defaultColor: '#b91c1c',
    defaultSecondaryColor: '#fee2e2',
    defaultText: 'DİKKAT!\nBu kuralı unutma!',
    defaultFontSize: 15,
    trackColor: '#ef4444',
    defaultAnimations: {
      enter: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'text-rough-note',
    name: 'Bantlı Post-it Not',
    subtitle: 'Rough.js bantlı post-it not kutusu',
    category: 'text',
    defaultWidth: 250,
    defaultHeight: 132,
    defaultColor: '#1e293b',
    defaultSecondaryColor: '#fef9c3',
    defaultText: 'Önemli Not:\nAdımları sırayla takip et!',
    defaultFontSize: 14,
    trackColor: '#eab308',
    defaultAnimations: {
      enter: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'text-rough-note-fold',
    name: 'Köşesi Kıvrık Not',
    subtitle: 'Rough.js raptiyeli kıvrık not kağıdı',
    category: 'text',
    defaultWidth: 250,
    defaultHeight: 132,
    defaultColor: '#0f172a',
    defaultSecondaryColor: '#e0f2fe',
    defaultText: 'Hatırlatma:\nFormülü kontrol et.',
    defaultFontSize: 14,
    trackColor: '#38bdf8',
    defaultAnimations: {
      enter: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'text-rough-board-chalk',
    name: 'El Çizimi Kara Tahta',
    subtitle: 'Rough.js çerçeveli kara tahta başlık',
    category: 'text',
    defaultWidth: 300,
    defaultHeight: 140,
    defaultColor: '#f8fafc',
    defaultSecondaryColor: '#14532d',
    defaultText: 'GÜNÜN KONUSU:\nTemel Kavramlar',
    defaultFontSize: 16,
    trackColor: '#16a34a',
    defaultAnimations: {
      enter: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
  {
    id: 'text-rough-board-wavy',
    name: 'Dalgalı Tahta Çerçeve',
    subtitle: 'Rough.js dalgalı beyaz tahta kutusu',
    category: 'text',
    defaultWidth: 290,
    defaultHeight: 136,
    defaultColor: '#1e293b',
    defaultSecondaryColor: '#ffffff',
    defaultText: 'BÖLÜM ÖZETİ\nAna Başlık',
    defaultFontSize: 16,
    trackColor: '#64748b',
    defaultAnimations: {
      enter: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'none', duration: 0, delay: 0, easing: 'linear' },
    },
  },
];

export const SCENE_BACKGROUNDS: SceneBackground[] = [
  {
    id: 'bg-none',
    name: 'Boş (Arka Plan Yok)',
    style: '#ffffff',
    darkCanvas: false,
  },
  {
    id: 'bg-clean-lab',
    name: 'Akademik Beyaz Stüdyo',
    style: 'linear-gradient(135deg, #ffffff 0%, #f1f5f9 55%, #e0e7ff 100%)',
    darkCanvas: false,
  },
  {
    id: 'bg-deep-space',
    name: 'Derin Uzay & Nebula',
    style: 'radial-gradient(circle at 75% 25%, #312e81 0%, #0f172a 55%, #020617 100%)',
    darkCanvas: true,
  },
  {
    id: 'bg-chalkboard',
    name: 'Modern Kara Tahta',
    style: 'linear-gradient(145deg, #064e3b 0%, #022c22 65%, #091e1a 100%)',
    darkCanvas: true,
  },
  {
    id: 'bg-chem-glow',
    name: 'Biyokimya Laboratuvarı',
    style: 'linear-gradient(135deg, #f0fdf4 0%, #dcfce7 50%, #cffafe 100%)',
    darkCanvas: false,
  },
  {
    id: 'bg-quantum-violet',
    name: 'Kuantum Mor Stüdyo',
    style: 'linear-gradient(135deg, #1e1b4b 0%, #2e1065 55%, #09090b 100%)',
    darkCanvas: true,
  },
  {
    id: 'bg-warm-paper',
    name: 'İnfografik Krem Tuval',
    style: 'linear-gradient(135deg, #fffbeb 0%, #fef3c7 50%, #ffedd5 100%)',
    darkCanvas: false,
  },
  {
    id: 'bg-modern-mavi-sinif',
    name: 'Modern Mavi Sınıf',
    imageUrl: './backgrounds/modern-mavi-sinif.jpg',
    style: 'url("./backgrounds/modern-mavi-sinif.jpg") center / cover no-repeat',
    darkCanvas: false,
  },
  {
    id: 'bg-bilisim-robotik-atolyesi',
    name: 'Bilişim ve Robotik Atölyesi',
    imageUrl: './backgrounds/bilisim-robotik-atolyesi.jpg',
    style: 'url("./backgrounds/bilisim-robotik-atolyesi.jpg") center / cover no-repeat',
    darkCanvas: false,
  },
  {
    id: 'bg-genis-krem-derslik',
    name: 'Geniş Krem Derslik',
    imageUrl: './backgrounds/genis-krem-derslik.jpg',
    style: 'url("./backgrounds/genis-krem-derslik.jpg") center / cover no-repeat',
    darkCanvas: false,
  },
  {
    id: 'bg-matematik-sinifi',
    name: 'Matematik Sınıfı',
    imageUrl: './backgrounds/matematik-sinifi.jpg',
    style: 'url("./backgrounds/matematik-sinifi.jpg") center / cover no-repeat',
    darkCanvas: false,
  },
  {
    id: 'bg-tarih-cografya-sinifi',
    name: 'Tarih ve Coğrafya Sınıfı',
    imageUrl: './backgrounds/tarih-cografya-sinifi.jpg',
    style: 'url("./backgrounds/tarih-cografya-sinifi.jpg") center / cover no-repeat',
    darkCanvas: false,
  },
  {
    id: 'bg-fen-bilimleri-laboratuvari',
    name: 'Fen Bilimleri Laboratuvarı',
    imageUrl: './backgrounds/fen-bilimleri-laboratuvari.jpg',
    style: 'url("./backgrounds/fen-bilimleri-laboratuvari.jpg") center / cover no-repeat',
    darkCanvas: false,
  },
  {
    id: 'bg-aydinlik-mavi-tahta-sinif',
    name: 'Aydınlık Sınıf (Mavi Tahta)',
    imageUrl: './backgrounds/aydinlik-mavi-tahta-sinif.jpg',
    style: 'url("./backgrounds/aydinlik-mavi-tahta-sinif.jpg") center / cover no-repeat',
    darkCanvas: false,
  },
  {
    id: 'bg-din-kulturu-sinifi',
    name: 'Din Kültürü ve Değerler Sınıfı',
    imageUrl: './backgrounds/din-kulturu-sinifi.jpg',
    style: 'url("./backgrounds/din-kulturu-sinifi.jpg") center / cover no-repeat',
    darkCanvas: false,
  },
  {
    id: 'bg-kanyon-seyir-terasi',
    name: 'Kanyon Seyir Terası',
    imageUrl: './backgrounds/kanyon-seyir-terasi.jpg',
    style: 'url("./backgrounds/kanyon-seyir-terasi.jpg") center / cover no-repeat',
    darkCanvas: false,
  },
  {
    id: 'bg-kutuphane-odasi',
    name: 'Kütüphane Odası',
    imageUrl: './backgrounds/kutuphane-odasi.jpg',
    style: 'url("./backgrounds/kutuphane-odasi.jpg") center / cover no-repeat',
    darkCanvas: false,
  },
  {
    id: 'bg-mutfak-yemek-odasi',
    name: 'Mutfak / Yemek Odası',
    imageUrl: './backgrounds/mutfak-yemek-odasi.jpg',
    style: 'url("./backgrounds/mutfak-yemek-odasi.jpg") center / cover no-repeat',
    darkCanvas: false,
  },
  {
    id: 'bg-banimora-arayuz',
    name: 'Banimora Stüdyo Arayüzü',
    imageUrl: './backgrounds/banimora-arayuz.png',
    style: 'url("./backgrounds/banimora-arayuz.png") center / cover no-repeat',
    darkCanvas: false,
  },
  {
    id: 'bg-okul-koridoru',
    name: 'Okul Koridoru',
    imageUrl: './backgrounds/okul-koridoru.jpg',
    style: 'url("./backgrounds/okul-koridoru.jpg") center / cover no-repeat',
    darkCanvas: false,
  },
  {
    id: 'bg-dolapli-merdiven-holu',
    name: 'Dolaplı Merdiven Holü',
    imageUrl: './backgrounds/dolapli-merdiven-holu.png',
    style: 'url("./backgrounds/dolapli-merdiven-holu.png") center / cover no-repeat',
    darkCanvas: false,
  },
  {
    id: 'bg-cimenlik-ve-bulutlar',
    name: 'Çimenlik ve Bulutlar',
    imageUrl: './backgrounds/cimenlik-ve-bulutlar.png',
    style: 'url("./backgrounds/cimenlik-ve-bulutlar.png") center / cover no-repeat',
    darkCanvas: false,
  },
  {
    id: 'bg-panolu-merdiven-holu',
    name: 'Panolu Merdiven Holü',
    imageUrl: './backgrounds/panolu-merdiven-holu.png',
    style: 'url("./backgrounds/panolu-merdiven-holu.png") center / cover no-repeat',
    darkCanvas: false,
  },
  {
    id: 'bg-sade-yesil-oda',
    name: 'Sade Yeşil Oda',
    imageUrl: './backgrounds/sade-yesil-oda.png',
    style: 'url("./backgrounds/sade-yesil-oda.png") center / cover no-repeat',
    darkCanvas: false,
  },
  {
    id: 'bg-oturma-odasi',
    name: 'Oturma Odası',
    imageUrl: './backgrounds/oturma-odasi.jpg',
    style: 'url("./backgrounds/oturma-odasi.jpg") center / cover no-repeat',
    darkCanvas: false,
  },
  {
    id: 'bg-gunesli-bos-oda',
    name: 'Güneşli Boş Oda',
    imageUrl: './backgrounds/gunesli-bos-oda.jpg',
    style: 'url("./backgrounds/gunesli-bos-oda.jpg") center / cover no-repeat',
    darkCanvas: false,
  },
  {
    id: 'bg-pencereli-salon',
    name: 'Pencereli Salon',
    imageUrl: './backgrounds/pencereli-salon.png',
    style: 'url("./backgrounds/pencereli-salon.png") center / cover no-repeat',
    darkCanvas: false,
  },
  {
    id: 'bg-bahce-duvari',
    name: 'Bahçe Duvarı',
    imageUrl: './backgrounds/bahce-duvari.png',
    style: 'url("./backgrounds/bahce-duvari.png") center / cover no-repeat',
    darkCanvas: false,
  },
  {
    id: 'bg-sehir-manzarali-ofis',
    name: 'Şehir Manzaralı Ofis',
    imageUrl: './backgrounds/sehir-manzarali-ofis.jpg',
    style: 'url("./backgrounds/sehir-manzarali-ofis.jpg") center / cover no-repeat',
    darkCanvas: false,
  },
  {
    id: 'bg-galeri-sunum-odasi',
    name: 'Galeri Sunum Odası',
    imageUrl: './backgrounds/galeri-sunum-odasi.jpg',
    style: 'url("./backgrounds/galeri-sunum-odasi.jpg") center / cover no-repeat',
    darkCanvas: false,
  },
];

export const ANIMATION_COMBO_PRESETS: AnimationComboPreset[] = [
  {
    id: 'preset-hero-bounce',
    name: 'Canlı Ders Girişi (Bounce + Float)',
    description: 'Sıçrayarak sahneye girer ve havada yumuşakça süzülür.',
    badge: 'Popüler',
    animations: {
      enter: { type: 'bounce-in', duration: 0.9, delay: 0, easing: 'spring' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'shrink', duration: 0.6, delay: 0, easing: 'ease-in-out' },
    },
  },
  {
    id: 'preset-whiteboard-draw',
    name: 'El Çizimi + Vurgu Nabız',
    description: 'Vektörel çizgilerle çizilerek belirir ve nabız gibi parlar.',
    badge: 'Eğitim',
    animations: {
      enter: { type: 'draw', duration: 1.4, delay: 0, easing: 'ease-out' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'fade-out', duration: 0.6, delay: 0, easing: 'ease-out' },
    },
  },
  {
    id: 'preset-typewriter-focus',
    name: 'Daktilo Başlık + Yumuşak Çıkış',
    description: 'Harf harf daktilo efektiyle yazılır, sonunda solarak kaybolur.',
    badge: 'Metin',
    animations: {
      enter: { type: 'typewriter', duration: 1.5, delay: 0, easing: 'linear' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'fade-out', duration: 0.6, delay: 0, easing: 'ease-out' },
    },
  },
  {
    id: 'preset-orbital-spin',
    name: 'Büyüyerek Giriş + Sürekli Dönüş',
    description: 'Gezegen, atom ve çark diyagramları için 360° döngü.',
    badge: 'Bilim',
    animations: {
      enter: { type: 'pop', duration: 0.8, delay: 0, easing: 'spring' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'shrink', duration: 0.6, delay: 0, easing: 'ease-out' },
    },
  },
  {
    id: 'preset-attention-wiggle',
    name: 'Soldan Kayma + Dikkat Sallanması',
    description: 'Oklar, uyarı rozetleri ve önemli ipuçları için idealdir.',
    badge: 'Vurgu',
    animations: {
      enter: { type: 'slide-left', duration: 0.7, delay: 0, easing: 'ease-out' },
      emphasis: { type: 'none', duration: 2.0, delay: 0, easing: 'ease-in-out' },
      exit: { type: 'fade-out', duration: 0.5, delay: 0, easing: 'ease-out' },
    },
  },
];

export const STUDIO_AUDIO_LIBRARY: AudioClip[] = [
  {
    id: 'sfx-pop-chime',
    name: 'Bilim Bildirim Çanı (Chime)',
    type: 'sfx',
    startTime: 0.4,
    duration: 1.8,
    freqPattern: [523.25, 659.25, 783.99, 1046.5],
    color: '#10b981',
  },
  {
    id: 'sfx-whoosh-slide',
    name: 'Sahne Geçiş Efekti (Whoosh)',
    type: 'sfx',
    startTime: 0.0,
    duration: 1.4,
    freqPattern: [220, 330, 440, 587.33],
    color: '#06b6d4',
  },
  {
    id: 'sfx-eureka',
    name: 'Fikir Bulundu (Eureka Melodisi)',
    type: 'sfx',
    startTime: 2.0,
    duration: 2.2,
    freqPattern: [440, 554.37, 659.25, 880],
    color: '#f59e0b',
  },
  {
    id: 'ambient-cosmos',
    name: 'Kozmik Fokus Arka Plan (Synth)',
    type: 'ambient',
    startTime: 0.0,
    duration: 6.0,
    freqPattern: [261.63, 329.63, 392.0, 523.25],
    color: '#6366f1',
  },
];

export const INITIAL_SCENES: Scene[] = [
  {
    id: 'scene-1',
    name: 'Sahne 1',
    duration: 8,
    background: SCENE_BACKGROUNDS[0],
    transition: { type: 'none', duration: 0 },
    audioClips: [],
    objects: [],
  },
];
interface VectorRendererProps {
  assetId: VectorAssetId;
  color: string;
  secondaryColor?: string;
  strokeWidth?: number;
  text?: string;
  fontSize?: number;
  fontFamily?: string;
  textRevealRatio?: number;
  drawProgress?: number;
  characterConfig?: CharacterConfig;
  imageUrl?: string;
  svgColorOverrides?: Record<string, string>;
  model3d?: Model3DConfig;
  mediaKind?: UploadedMediaKind;
  objectStartTime?: number;
  isPlaying?: boolean;
  videoLoop?: boolean;
  videoMuted?: boolean;
  animTime?: number;
  showJointPins?: boolean;
  activeRigPoseSlot?: 'start' | 'target';
  selectedJoint?: RigJointKey | null;
  onSelectJoint?: (joint: RigJointKey) => void;
  onChangeJointAngles?: (patch: Partial<CustomJointAngles>) => void;
  mathState?: ComputedMathAssetState;
  selectedPartId?: string | null;
  partEditMode?: boolean;
  onSelectPart?: (partId: string) => void;
  chartData?: ChartDataPoint[];
  chartPalette?: ChartPaletteId;
  tableData?: TableDataConfig;
  chartAnimProgress?: number;
  onUpdateTableData?: (next: TableDataConfig) => void;
  timelineRig?: TimelineRigBridgeResult;
}

const SyncedStageVideo: React.FC<{
  src?: string;
  animTime: number;
  objectStartTime: number;
  isPlaying: boolean;
  loop: boolean;
  muted: boolean;
}> = ({ src, animTime, objectStartTime, isPlaying, loop, muted }) => {
  const videoRef = React.useRef<HTMLVideoElement>(null);

  const syncPlayback = React.useCallback(() => {
    const el = videoRef.current;
    if (!el) return;
    const elapsed = Math.max(0, animTime - objectStartTime);
    const dur = Number.isFinite(el.duration) && el.duration > 0 ? el.duration : 0;
    const target = dur > 0 ? computeVideoPlaybackTargetTime(elapsed, dur, loop) : 0;

    if (isPlaying) {
      if (!loop && dur > 0 && elapsed >= dur - 0.02) {
        if (!el.paused) el.pause();
        if (Math.abs(el.currentTime - target) > 0.04) el.currentTime = target;
      } else {
        if (dur > 0 && Math.abs(el.currentTime - target) > 0.35) {
          el.currentTime = target;
        }
        if (el.paused) {
          void el.play().catch(() => { });
        }
      }
    } else {
      if (!el.paused) el.pause();
      if (dur > 0 && Math.abs(el.currentTime - target) > 0.04) {
        el.currentTime = target;
      }
    }
  }, [animTime, objectStartTime, isPlaying, loop]);

  React.useEffect(() => {
    syncPlayback();
  }, [syncPlayback, muted, src]);

  return (
    <video
      ref={videoRef}
      src={src}
      playsInline
      preload="auto"
      loop={loop}
      muted={!isPlaying || muted}
      onLoadedMetadata={syncPlayback}
      className="w-full h-full object-contain pointer-events-none select-none rounded-md"
    />
  );
};

const RecolorableSvgImage: React.FC<{
  src?: string;
  alt: string;
  overrides?: Record<string, string>;
}> = ({ src, alt, overrides }) => {
  const hasOverrides = Boolean(
    src && overrides && Object.keys(overrides).length > 0 && isEditableSvgUrl(src)
  );
  const overrideKey = hasOverrides ? JSON.stringify(overrides) : '';
  const syncResolved = React.useMemo(() => {
    if (!hasOverrides || !src || !overrides) return src;
    const cachedMarkup = getCachedSvgMarkupSync(src);
    if (!cachedMarkup) return null;
    return recolorSvgMarkupToDataUrl(cachedMarkup, overrides);
  }, [hasOverrides, src, overrideKey]);

  const [asyncResolved, setAsyncResolved] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!hasOverrides || !src || !overrides || syncResolved) {
      setAsyncResolved(null);
      return;
    }
    let cancelled = false;
    void resolveRecoloredSvgDataUrl(src, overrides).then((nextUrl) => {
      if (!cancelled) setAsyncResolved(nextUrl);
    });
    return () => {
      cancelled = true;
    };
  }, [hasOverrides, src, overrideKey, syncResolved]);

  return (
    <img
      src={syncResolved || asyncResolved || src}
      alt={alt}
      className="w-full h-full object-contain pointer-events-none select-none rounded-md"
      draggable={false}
    />
  );
};

export const VectorAssetRenderer: React.FC<VectorRendererProps> = ({
  assetId,
  color,
  secondaryColor = '#6366f1',
  strokeWidth,
  text = '',
  fontSize = 18,
  fontFamily = 'Inter',
  textRevealRatio = 1,
  drawProgress = 1,
  characterConfig,
  imageUrl,
  svgColorOverrides,
  model3d,
  mediaKind,
  objectStartTime = 0,
  isPlaying = false,
  videoLoop = true,
  videoMuted = false,
  animTime = 0,
  showJointPins = false,
  activeRigPoseSlot = 'start',
  selectedJoint = null,
  onSelectJoint,
  onChangeJointAngles,
  mathState,
  selectedPartId,
  partEditMode = false,
  onSelectPart,
  chartData,
  chartPalette,
  tableData,
  chartAnimProgress = 1,
  onUpdateTableData,
  timelineRig,
}) => {
  const visibleChars = Math.ceil(text.length * textRevealRatio);
  const displayedText = textRevealRatio < 1 ? text.slice(0, visibleChars) : text;
  const isDrawing = drawProgress < 0.995;

  const drawWrapperStyle: React.CSSProperties = isDrawing
    ? {
      clipPath: `inset(0 ${Math.round((1 - drawProgress) * 100)}% 0 0)`,
      filter: 'drop-shadow(0 0 6px rgba(99, 102, 241, 0.45))',
    }
    : {};

  const fallbackCharConfig = DEFAULT_CHARACTER_CONFIGS[assetId];
  const resolvedCharConfig = characterConfig || fallbackCharConfig;

  const renderContent = () => {
    if (model3d?.modelUrl) {
      return (
        <Model3DCanvas
          config={model3d}
          animTime={Math.max(0, animTime - objectStartTime)}
        />
      );
    }

    if (imageUrl || assetId === 'obj-uploaded-image') {
      if (isVideoMediaUrl(imageUrl, mediaKind)) {
        return (
          <SyncedStageVideo
            src={imageUrl}
            animTime={animTime}
            objectStartTime={objectStartTime}
            isPlaying={isPlaying}
            loop={videoLoop}
            muted={videoMuted}
          />
        );
      }
      return (
        <RecolorableSvgImage
          src={imageUrl}
          alt={text || 'Yüklenen Nesne'}
          overrides={svgColorOverrides}
        />
      );
    }

    if (
      assetId.startsWith('el-') &&
      assetId !== 'el-anim-compass-square' &&
      assetId !== 'el-anim-square-equilateral' &&
      assetId !== 'el-anim-magnifying-glass'
    ) {
      return (
        <ElementsSvgRenderer
          assetId={assetId}
          color={color}
          secondaryColor={secondaryColor}
        />
      );
    }

    if (resolvedCharConfig && assetId !== 'char-robot-mira') {
      const effectivePose =
        timelineRig?.hasMotionClips &&
          (!timelineRig.hasActiveMotionClip ||
            !['sit', 'typing', 'clipboard', 'phone-call', 'surgery', 'idea-bulb'].includes(
              resolvedCharConfig.pose
            ))
          ? 'idle'
          : resolvedCharConfig.pose;
      const effectiveHeadDirection =
        timelineRig?.lookDirectionOverride ??
        ((effectivePose === 'walk' || effectivePose === 'run') &&
          (!resolvedCharConfig.headDirection || resolvedCharConfig.headDirection === 'center')
          ? 'right'
          : resolvedCharConfig.headDirection);

      const syncedConfig: CharacterConfig = {
        ...resolvedCharConfig,
        topColor: color || resolvedCharConfig.topColor,
        pose: effectivePose,
        expression: timelineRig?.expressionOverride ?? resolvedCharConfig.expression,
        headDirection: effectiveHeadDirection,
        lipSyncEnabled:
          timelineRig?.lipSyncTalkingOverride !== undefined
            ? Boolean(resolvedCharConfig.lipSyncEnabled || timelineRig.lipSyncTalkingOverride)
            : resolvedCharConfig.lipSyncEnabled,
      };
      const microLifeLayer = showJointPins
        ? null
        : buildProceduralMicroLifeLayer(animTime, Boolean(syncedConfig.lipSyncEnabled));
      const combinedRigLayers = microLifeLayer
        ? [...(timelineRig?.layers ?? []), microLifeLayer]
        : timelineRig?.layers;

      return (
        <ArticulatedCharacterRig
          config={syncedConfig}
          assetId={assetId}
          animTime={animTime}
          portraitMode={false}
          showJointPins={showJointPins}
          activeRigPoseSlot={activeRigPoseSlot}
          selectedJoint={selectedJoint}
          onSelectJoint={onSelectJoint}
          onChangeJointAngles={onChangeJointAngles}
          rigLayers={combinedRigLayers}
          canonicalBoneAngles={timelineRig?.userCanonicalBoneOverrides}
          userBodyBobYOverride={timelineRig?.userBodyBobYOverride}
          leftArmIK={timelineRig?.leftArmIK}
          rightArmIK={timelineRig?.rightArmIK}
          leftArmIKWeight={timelineRig?.leftArmIKWeight}
          rightArmIKWeight={timelineRig?.rightArmIKWeight}
        />
      );
    }

    if (assetId.startsWith('math-')) {
      return (
        <MathAssetRenderer
          assetId={assetId}
          color={color}
          secondaryColor={secondaryColor}
          mathState={mathState}
          selectedPartId={selectedPartId}
          partEditMode={partEditMode}
          onSelectPart={onSelectPart}
        />
      );
    }

    switch (assetId) {
      case 'obj-planet-saturn':
        return (
          <svg viewBox="0 0 260 180" className="w-full h-full overflow-visible">
            <defs>
              <linearGradient id={`saturnGrad-${color}`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#fde68a" />
                <stop offset="50%" stopColor={color} />
                <stop offset="100%" stopColor="#b45309" />
              </linearGradient>
            </defs>
            <ellipse
              cx="130"
              cy="90"
              rx="114"
              ry="34"
              fill="none"
              stroke={secondaryColor}
              strokeWidth="14"
              strokeOpacity="0.45"
              transform="rotate(-16 130 90)"
            />
            <circle cx="130" cy="90" r="54" fill={`url(#saturnGrad-${color})`} />
            <path
              d="M78 78 Q130 90 182 78"
              stroke="#fef3c7"
              strokeWidth="5"
              fill="none"
              opacity="0.6"
              strokeLinecap="round"
            />
            <path
              d="M80 102 Q130 114 180 102"
              stroke="#92400e"
              strokeWidth="4"
              fill="none"
              opacity="0.45"
              strokeLinecap="round"
            />
            <path
              d="M 20 122 A 114 34 0 0 0 240 58"
              fill="none"
              stroke={secondaryColor}
              strokeWidth="14"
              strokeLinecap="round"
            />
            <path
              d="M 26 120 A 110 30 0 0 0 234 60"
              fill="none"
              stroke="#ffffff"
              strokeWidth="3.5"
              strokeOpacity="0.7"
              strokeLinecap="round"
            />
            <circle cx="226" cy="36" r="8" fill="#cbd5e1" />
          </svg>
        );

      case 'obj-microscope':
        return (
          <svg viewBox="0 0 160 190" className="w-full h-full overflow-visible">
            <rect x="28" y="158" width="104" height="18" rx="9" fill="#334155" />
            <path
              d="M98 158 C126 144, 130 88, 96 64"
              fill="none"
              stroke={color}
              strokeWidth="16"
              strokeLinecap="round"
            />
            <rect x="40" y="114" width="68" height="9" rx="4" fill="#475569" />
            <rect x="54" y="109" width="36" height="5" rx="2" fill={secondaryColor} />
            <g transform="rotate(-20 78 62)">
              <rect x="64" y="22" width="26" height="62" rx="6" fill="#e2e8f0" />
              <rect x="60" y="12" width="34" height="12" rx="4" fill="#334155" />
              <rect x="69" y="84" width="16" height="18" rx="4" fill={secondaryColor} />
            </g>
            <circle cx="110" cy="118" r="12" fill={secondaryColor} />
            <circle cx="110" cy="118" r="4" fill="#ffffff" />
          </svg>
        );

      case 'obj-test-tube':
        return (
          <svg viewBox="0 0 160 180" className="w-full h-full overflow-visible">
            <path
              d="M62 28 L98 28 L98 62 L134 146 C138 156, 132 164, 120 164 L40 164 C28 164, 22 156, 26 146 L62 62 Z"
              fill="#e2e8f0"
              fillOpacity="0.85"
            />
            <path
              d="M44 112 Q80 120 116 112 L130 146 C132 153, 128 158, 118 158 L42 158 C32 158, 28 153, 30 146 Z"
              fill={color}
            />
            <circle cx="68" cy="134" r="6" fill="#ffffff" fillOpacity="0.75" />
            <circle cx="92" cy="124" r="8" fill="#ffffff" fillOpacity="0.75" />
            <circle cx="78" cy="94" r="5" fill={secondaryColor} />
            <circle cx="88" cy="72" r="4" fill={color} />
            <circle cx="74" cy="50" r="6" fill={secondaryColor} />
            <rect x="56" y="22" width="48" height="9" rx="4.5" fill="#94a3b8" />
          </svg>
        );

      case 'obj-atom-model':
        return (
          <svg viewBox="0 0 180 180" className="w-full h-full overflow-visible">
            <ellipse
              cx="90"
              cy="90"
              rx="76"
              ry="28"
              fill="none"
              stroke={color}
              strokeWidth="3.5"
              transform="rotate(0 90 90)"
            />
            <ellipse
              cx="90"
              cy="90"
              rx="76"
              ry="28"
              fill="none"
              stroke={color}
              strokeWidth="3.5"
              transform="rotate(60 90 90)"
            />
            <ellipse
              cx="90"
              cy="90"
              rx="76"
              ry="28"
              fill="none"
              stroke={color}
              strokeWidth="3.5"
              transform="rotate(120 90 90)"
            />
            <circle cx="90" cy="90" r="18" fill={secondaryColor} />
            <circle cx="84" cy="85" r="5" fill="#ffffff" fillOpacity="0.6" />
            <circle cx="166" cy="90" r="7" fill={color} />
            <circle cx="52" cy="24" r="7" fill={secondaryColor} />
            <circle cx="52" cy="156" r="7" fill={color} />
          </svg>
        );

      case 'obj-dna-helix':
        return (
          <svg viewBox="0 0 140 210" className="w-full h-full overflow-visible">
            {[28, 52, 76, 100, 124, 148, 172].map((y, idx) => (
              <line
                key={y}
                x1="36"
                y1={y}
                x2="104"
                y2={y}
                stroke={idx % 2 === 0 ? color : secondaryColor}
                strokeWidth="5"
                strokeLinecap="round"
              />
            ))}
            <path
              d="M32 16 C112 52, 28 96, 108 136 C120 156, 40 184, 32 196"
              fill="none"
              stroke={color}
              strokeWidth="8"
              strokeLinecap="round"
            />
            <path
              d="M108 16 C28 52, 112 96, 32 136 C20 156, 100 184, 108 196"
              fill="none"
              stroke={secondaryColor}
              strokeWidth="8"
              strokeLinecap="round"
            />
          </svg>
        );

      case 'obj-speech-bubble':
        return (
          <div
            className="w-full h-full relative flex items-center justify-center p-4 rounded-2xl shadow-lg border-[3px]"
            style={{
              backgroundColor: secondaryColor,
              borderColor: color,
              color: '#1e293b',
            }}
          >
            <p
              className="font-semibold text-center leading-snug break-words"
              style={{ fontSize: `${fontSize}px`, fontFamily }}
            >
              {displayedText}
              {textRevealRatio < 1 && (
                <span className="inline-block w-0.5 h-4 bg-indigo-600 ml-0.5 animate-pulse" />
              )}
            </p>
            <div
              className="absolute -bottom-3 left-8 w-5 h-5 rotate-45 border-r-[3px] border-b-[3px]"
              style={{
                backgroundColor: secondaryColor,
                borderColor: color,
              }}
            />
          </div>
        );

      case 'obj-lightbulb':
        return (
          <svg viewBox="0 0 140 170" className="w-full h-full overflow-visible">
            <line x1="70" y1="6" x2="70" y2="20" stroke={color} strokeWidth="5" strokeLinecap="round" />
            <line x1="18" y1="36" x2="30" y2="44" stroke={color} strokeWidth="5" strokeLinecap="round" />
            <line x1="122" y1="36" x2="110" y2="44" stroke={color} strokeWidth="5" strokeLinecap="round" />
            <path
              d="M70 28 C40 28, 24 52, 34 82 C40 96, 48 106, 50 118 L90 118 C92 106, 100 96, 106 82 C116 52, 100 28, 70 28 Z"
              fill={color}
            />
            <path
              d="M58 116 L58 84 L70 72 L82 84 L82 116"
              fill="none"
              stroke="#ffffff"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <rect x="50" y="120" width="40" height="12" rx="4" fill="#94a3b8" />
            <rect x="54" y="132" width="32" height="12" rx="4" fill="#64748b" />
          </svg>
        );

      case 'obj-prism-geo':
        return (
          <svg viewBox="0 0 160 160" className="w-full h-full overflow-visible">
            <polygon
              points="80,16 144,128 16,128"
              fill={color}
              fillOpacity="0.25"
              stroke={color}
              strokeWidth="5"
              strokeLinejoin="round"
            />
            <polygon
              points="80,16 144,128 96,144"
              fill={secondaryColor}
              fillOpacity="0.45"
              strokeLinejoin="round"
            />
            <line x1="80" y1="16" x2="96" y2="144" stroke="#ffffff" strokeWidth="3" />
          </svg>
        );

      case 'obj-arrow-neon':
        return (
          <svg viewBox="0 0 180 80" className="w-full h-full overflow-visible">
            <path
              d="M14 40 L132 40 M108 16 L146 40 L108 64"
              fill="none"
              stroke={color}
              strokeWidth="12"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M14 40 L132 40 M108 16 L146 40 L108 64"
              fill="none"
              stroke={secondaryColor}
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        );

      case 'obj-magnet':
        return (
          <svg viewBox="0 0 150 160" className="w-full h-full overflow-visible">
            <path
              d="M36 28 L36 92 C36 122, 114 122, 114 92 L114 28"
              fill="none"
              stroke={color}
              strokeWidth="26"
              strokeLinecap="butt"
            />
            <rect x="23" y="20" width="26" height="24" fill="#cbd5e1" />
            <rect x="101" y="20" width="26" height="24" fill={secondaryColor} />
          </svg>
        );

      case 'text-heading':
        return (
          <div
            className="w-full h-full flex items-center px-4 py-2 rounded-xl border-l-8 shadow-sm"
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.92)',
              borderLeftColor: secondaryColor,
              color: color,
            }}
          >
            <span
              className="font-extrabold tracking-tight leading-tight"
              style={{ fontSize: `${fontSize}px`, fontFamily }}
            >
              {displayedText}
              {textRevealRatio < 1 && (
                <span className="inline-block w-1 h-6 bg-indigo-600 ml-1 animate-pulse" />
              )}
            </span>
          </div>
        );

      case 'text-subheading':
        return (
          <div
            className="w-full h-full flex items-center px-4 py-2 rounded-lg shadow-sm"
            style={{
              backgroundColor: secondaryColor,
              color: color,
            }}
          >
            <span className="font-semibold leading-snug" style={{ fontSize: `${fontSize}px`, fontFamily }}>
              {displayedText}
            </span>
          </div>
        );

      case 'text-formula':
      case 'obj-formula-card': {
        const latexHtml = renderLatexToHtml(displayedText);
        return (
          <div
            className="w-full h-full flex flex-col justify-center px-4 py-2.5 rounded-xl border-2 shadow-lg overflow-hidden"
            style={{
              backgroundColor: color,
              borderColor: secondaryColor,
            }}
          >
            <span
              className="text-[10px] uppercase tracking-widest font-bold mb-0.5 shrink-0"
              style={{ color: secondaryColor }}
            >
              BİLİMSEL DENKLEM
            </span>
            <div
              className="text-white font-semibold flex items-center justify-center overflow-hidden [&_.katex-display]:my-0 [&_.katex]:text-inherit"
              style={{ fontSize: `${fontSize}px`, lineHeight: 1.2, fontFamily }}
              dangerouslySetInnerHTML={{ __html: latexHtml }}
            />
          </div>
        );
      }

      case 'text-sticky-note':
        return (
          <div
            className="w-full h-full relative flex items-center justify-center p-4 rounded-sm shadow-lg border-t-8"
            style={{
              backgroundColor: color,
              borderTopColor: secondaryColor,
              color: '#1e293b',
            }}
          >
            <div
              className="absolute bottom-0 right-0 w-5 h-5"
              style={{
                background: `linear-gradient(135deg, ${secondaryColor} 50%, rgba(255,255,255,0.6) 50%)`,
              }}
            />
            <span
              className="font-semibold text-center leading-snug break-words"
              style={{ fontSize: `${fontSize}px`, fontFamily }}
            >
              {displayedText}
            </span>
          </div>
        );

      case 'text-quote':
        return (
          <div
            className="w-full h-full flex items-center gap-3 px-5 py-3 rounded-xl shadow-md border-l-[6px] bg-white/95"
            style={{
              borderLeftColor: secondaryColor,
              color: color,
            }}
          >
            <span
              className="text-4xl font-black leading-none select-none shrink-0 -mt-3"
              style={{ color: secondaryColor }}
            >
              “
            </span>
            <span
              className="italic font-semibold leading-snug break-words"
              style={{ fontSize: `${fontSize}px`, fontFamily }}
            >
              {displayedText}
            </span>
          </div>
        );

      case 'chart-bar':
      case 'chart-hbar':
      case 'chart-pie':
      case 'chart-donut':
      case 'chart-line':
      case 'chart-progress':
      case 'chart-gauge':
      case 'table-classic-3x3':
      case 'table-classic-4x4':
      case 'table-compare':
      case 'table-timeline':
        return (
          <ChartsAndTablesRenderer
            assetId={assetId}
            color={color}
            secondaryColor={secondaryColor}
            chartData={chartData}
            chartPalette={chartPalette}
            tableData={tableData}
            animProgress={chartAnimProgress}
            onUpdateTableData={onUpdateTableData}
          />
        );

      case 'el-arrow-right':
      case 'el-arrow-curved':
      case 'el-arrow-double':
      case 'el-arrow-dashed':
      case 'el-connector-elbow':
      case 'el-arrow-soft-pill':
      case 'el-connector-soft-s':
      case 'el-arrow-uturn-soft':
      case 'el-arrow-chevron-soft':
      case 'el-arrow-sharp-block':
      case 'el-connector-sharp-step':
      case 'el-arrow-chevron-sharp':
      case 'el-connector-fork-sharp':
      case 'el-arrow-sketch-straight':
      case 'el-arrow-sketch-curved':
      case 'el-arrow-sketch-loop':
      case 'el-arrow-cycle-vector':
      case 'el-shape-circle':
      case 'el-shape-rounded-rect':
      case 'el-shape-triangle':
      case 'el-shape-diamond':
      case 'el-shape-hexagon':
      case 'el-shape-star':
      case 'el-sci-atom':
      case 'el-sci-test-tube':
      case 'el-sci-gear':
      case 'el-sci-flask':
      case 'el-sci-magnet':
      case 'el-math-pi':
      case 'el-math-sigma':
      case 'el-math-sqrt':
      case 'el-math-infinity':
      case 'el-math-angle':
      case 'el-badge-ribbon':
      case 'el-badge-shield':
      case 'el-badge-tag':
      case 'el-badge-burst':
      case 'el-badge-bookmark':
      case 'el-tech-laptop':
      case 'el-tech-phone':
      case 'el-tech-tablet':
      case 'el-tech-monitor':
      case 'el-tech-headphones':
      case 'el-tech-watch':
      case 'el-tech-camera':
      case 'el-tech-mic':
      case 'el-ui-browser':
      case 'el-ui-social-card':
      case 'el-ui-video-player':
      case 'el-ui-notification':
      case 'el-ui-search-bar':
      case 'el-ui-like-badge':
      case 'el-life-coffee':
      case 'el-life-tea':
      case 'el-life-cookware':
      case 'el-life-coffee-maker':
      case 'el-life-cutlery':
      case 'el-life-bottle':
      case 'el-life-lamp':
      case 'el-life-plant':
      case 'el-life-books':
        return (
          <ElementsSvgRenderer
            assetId={assetId}
            color={color}
            secondaryColor={secondaryColor}
          />
        );

      case 'el-anim-compass-square': {
        // Fixed-compass (single opening R) inscribed square construction driven by animTime
        const cycle = 9.0;
        const elapsed = Math.max(0, animTime - objectStartTime);
        const t = !isPlaying && elapsed < 0.05 ? 7.8 : elapsed % cycle;
        const cx = 160;
        const cy = 125;
        const R = 68;
        const circ = 2 * Math.PI * R;
        const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

        // Step timings
        const pCircle = clamp01(t / 1.8);
        const pHoriz = clamp01((t - 1.8) / 1.0);
        const pArcA = clamp01((t - 2.9) / 1.2);
        const pArcB = clamp01((t - 4.1) / 1.2);
        const pVert = clamp01((t - 5.1) / 0.8);
        const pSq1 = clamp01((t - 5.9) / 0.4);
        const pSq2 = clamp01((t - 6.3) / 0.4);
        const pSq3 = clamp01((t - 6.7) / 0.4);
        const pSq4 = clamp01((t - 7.1) / 0.4);
        const pFill = clamp01((t - 7.4) / 0.4);

        // Compass needle (nx, ny) & pencil tip (px, py) with constant opening R
        let nx = cx;
        let ny = cy;
        let angleRad = pCircle * Math.PI * 2;
        let showCompass = true;

        if (t < 1.8) {
          nx = cx;
          ny = cy;
          angleRad = pCircle * Math.PI * 2;
        } else if (t >= 2.9 && t < 4.1) {
          nx = cx - R;
          ny = cy;
          angleRad = -Math.PI / 2.2 + pArcA * (Math.PI / 1.1);
        } else if (t >= 4.1 && t < 5.3) {
          nx = cx + R;
          ny = cy;
          angleRad = Math.PI + Math.PI / 2.2 - pArcB * (Math.PI / 1.1);
        } else {
          showCompass = false;
        }

        const px = nx + R * Math.cos(angleRad);
        const py = ny + R * Math.sin(angleRad);
        const midX = (nx + px) / 2;
        const midY = (ny + py) / 2;
        const perpX = -(py - ny) / R;
        const perpY = (px - nx) / R;
        const hingeX = midX + perpX * 42;
        const hingeY = midY + perpY * 42;

        const sqColor = color || '#2563EB';
        const inkColor = secondaryColor || '#1E293B';

        return (
          <svg viewBox="0 0 320 250" className="w-full h-full overflow-visible">
            {/* Crisp whiteboard card surface so it never appears transparent */}
            <rect x="4" y="4" width="312" height="242" rx="14" fill="#FFFFFF" fillOpacity="0.96" stroke="#CBD5E1" strokeWidth="1.5" />
            {/* Faint blueprint guide of the full construction */}
            <g opacity="0.16">
              <circle cx={cx} cy={cy} r={R} fill="none" stroke={inkColor} strokeWidth="1.6" strokeDasharray="4 4" />
              <line x1={cx - R} y1={cy} x2={cx + R} y2={cy} stroke="#64748B" strokeWidth="1.2" />
              <line x1={cx} y1={cy - R} x2={cx} y2={cy + R} stroke="#64748B" strokeWidth="1.2" />
              <polygon points={`${cx - R},${cy} ${cx},${cy - R} ${cx + R},${cy} ${cx},${cy + R}`} fill="none" stroke={sqColor} strokeWidth="1.6" />
            </g>
            {/* 1. Main Circle */}
            <circle
              cx={cx}
              cy={cy}
              r={R}
              fill="none"
              stroke={inkColor}
              strokeWidth="2.6"
              strokeDasharray={circ}
              strokeDashoffset={circ * (1 - pCircle)}
              strokeLinecap="round"
            />
            <circle cx={cx} cy={cy} r="2.8" fill={inkColor} />

            {/* 2. Horizontal Diameter AB */}
            {pHoriz > 0 && (
              <line
                x1={cx - R}
                y1={cy}
                x2={cx - R + 2 * R * pHoriz}
                y2={cy}
                stroke="#64748B"
                strokeWidth="1.5"
                strokeDasharray="4 3"
              />
            )}

            {/* 3. Fixed-radius construction arc from A */}
            {pArcA > 0 && (
              <path
                d={`M ${cx - R + R * Math.cos(-Math.PI / 2.2)} ${cy + R * Math.sin(-Math.PI / 2.2)} A ${R} ${R} 0 0 1 ${cx - R + R * Math.cos(Math.PI / 2.2)} ${cy + R * Math.sin(Math.PI / 2.2)}`}
                fill="none"
                stroke="#94A3B8"
                strokeWidth="1.4"
                strokeDasharray={circ * 0.45}
                strokeDashoffset={circ * 0.45 * (1 - pArcA)}
              />
            )}

            {/* 4. Fixed-radius construction arc from B */}
            {pArcB > 0 && (
              <path
                d={`M ${cx + R + R * Math.cos(Math.PI + Math.PI / 2.2)} ${cy + R * Math.sin(Math.PI + Math.PI / 2.2)} A ${R} ${R} 0 0 0 ${cx + R + R * Math.cos(Math.PI - Math.PI / 2.2)} ${cy + R * Math.sin(Math.PI - Math.PI / 2.2)}`}
                fill="none"
                stroke="#94A3B8"
                strokeWidth="1.4"
                strokeDasharray={circ * 0.45}
                strokeDashoffset={circ * 0.45 * (1 - pArcB)}
              />
            )}

            {/* 5. Vertical Diameter CD */}
            {pVert > 0 && (
              <>
                <line
                  x1={cx}
                  y1={cy - R}
                  x2={cx}
                  y2={cy - R + 2 * R * pVert}
                  stroke="#64748B"
                  strokeWidth="1.5"
                  strokeDasharray="4 3"
                />
                {pVert >= 0.8 && (
                  <path
                    d={`M ${cx} ${cy - 9} L ${cx + 9} ${cy - 9} L ${cx + 9} ${cy}`}
                    fill="none"
                    stroke="#64748B"
                    strokeWidth="1.3"
                  />
                )}
              </>
            )}

            {/* 6. Inscribed Square ACBD */}
            {pFill > 0 && (
              <polygon
                points={`${cx - R},${cy} ${cx},${cy - R} ${cx + R},${cy} ${cx},${cy + R}`}
                fill={sqColor}
                fillOpacity={0.14 * pFill}
              />
            )}
            {pSq1 > 0 && (
              <line
                x1={cx - R}
                y1={cy}
                x2={cx - R + R * pSq1}
                y2={cy - R * pSq1}
                stroke={sqColor}
                strokeWidth="2.8"
                strokeLinecap="round"
              />
            )}
            {pSq2 > 0 && (
              <line
                x1={cx}
                y1={cy - R}
                x2={cx + R * pSq2}
                y2={cy - R + R * pSq2}
                stroke={sqColor}
                strokeWidth="2.8"
                strokeLinecap="round"
              />
            )}
            {pSq3 > 0 && (
              <line
                x1={cx + R}
                y1={cy}
                x2={cx + R - R * pSq3}
                y2={cy + R * pSq3}
                stroke={sqColor}
                strokeWidth="2.8"
                strokeLinecap="round"
              />
            )}
            {pSq4 > 0 && (
              <line
                x1={cx}
                y1={cy + R}
                x2={cx - R * pSq4}
                y2={cy + R - R * pSq4}
                stroke={sqColor}
                strokeWidth="2.8"
                strokeLinecap="round"
              />
            )}

            {/* Corner vertices A, B, C, D */}
            {pHoriz >= 0.95 && (
              <>
                <circle cx={cx - R} cy={cy} r="3.4" fill={sqColor} />
                <text x={cx - R - 13} y={cy + 4} fontSize="11" fontWeight="700" fill={inkColor}>A</text>
                <circle cx={cx + R} cy={cy} r="3.4" fill={sqColor} />
                <text x={cx + R + 6} y={cy + 4} fontSize="11" fontWeight="700" fill={inkColor}>B</text>
              </>
            )}
            {pVert >= 0.95 && (
              <>
                <circle cx={cx} cy={cy - R} r="3.4" fill={sqColor} />
                <text x={cx - 4} y={cy - R - 7} fontSize="11" fontWeight="700" fill={inkColor}>C</text>
                <circle cx={cx} cy={cy + R} r="3.4" fill={sqColor} />
                <text x={cx - 4} y={cy + R + 15} fontSize="11" fontWeight="700" fill={inkColor}>D</text>
              </>
            )}

            {/* Animated Vector Compass (Constant Opening R) */}
            {showCompass && (
              <g>
                <line x1={hingeX} y1={hingeY} x2={nx} y2={ny} stroke="#475569" strokeWidth="3.2" strokeLinecap="round" />
                <line x1={hingeX} y1={hingeY} x2={px} y2={py} stroke="#334155" strokeWidth="3.2" strokeLinecap="round" />
                <circle cx={hingeX} cy={hingeY} r="5.5" fill="#1E293B" stroke="#94A3B8" strokeWidth="1.5" />
                <line
                  x1={hingeX}
                  y1={hingeY}
                  x2={hingeX + perpX * 14}
                  y2={hingeY + perpY * 14}
                  stroke="#1E293B"
                  strokeWidth="3.6"
                  strokeLinecap="round"
                />
                <circle cx={nx} cy={ny} r="2.2" fill="#DC2626" />
                <circle cx={px} cy={py} r="2.6" fill={sqColor} />
              </g>
            )}
          </svg>
        );
      }

      case 'el-anim-magnifying-glass': {
        // Subtle animated specular glint sweeping across the circular lens
        const glintPhase = ((animTime ?? 0) * 0.55) % 1;
        const glintShift = -60 + glintPhase * 150;
        const frameColor = color || '#334155';
        const handleColor = secondaryColor || '#b45309';
        return (
          <svg
            viewBox="0 0 200 200"
            className="w-full h-full overflow-visible"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <clipPath id="mag-lens-clip">
                <circle cx="84" cy="84" r="60" />
              </clipPath>
              <linearGradient id="mag-glass-tint" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.22" />
                <stop offset="50%" stopColor="#ffffff" stopOpacity="0.06" />
                <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.16" />
              </linearGradient>
              <linearGradient id="mag-handle-grad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor={handleColor} />
                <stop offset="100%" stopColor="#1e293b" />
              </linearGradient>
            </defs>

            {/* Handle collar & ergonomic grip (radially perpendicular to circular lens) */}
            <g transform="translate(84 84) rotate(-45)">
              <rect
                x="-7"
                y="63"
                width="14"
                height="16"
                rx="3"
                fill="#94a3b8"
                stroke="#475569"
                strokeWidth="2"
              />
              <rect
                x="-10"
                y="76"
                width="20"
                height="56"
                rx="10"
                fill="url(#mag-handle-grad)"
                stroke="#0f172a"
                strokeWidth="2.5"
              />
              <rect
                x="-5"
                y="84"
                width="4"
                height="38"
                rx="2"
                fill="#ffffff"
                opacity="0.28"
              />
            </g>

            {/* Subtle glass tint & animated reflection inside lens */}
            <g clipPath="url(#mag-lens-clip)">
              <circle cx="84" cy="84" r="60" fill="url(#mag-glass-tint)" />
              <path
                d="M 40 62 A 50 50 0 0 1 105 38"
                fill="none"
                stroke="#ffffff"
                strokeWidth="6"
                strokeLinecap="round"
                opacity="0.55"
              />
              <rect
                x={glintShift}
                y="10"
                width="18"
                height="160"
                fill="#ffffff"
                opacity="0.18"
                transform="rotate(28 84 84)"
              />
            </g>

            {/* Outer metallic bezel */}
            <circle
              cx="84"
              cy="84"
              r="62"
              fill="none"
              stroke={frameColor}
              strokeWidth="10"
            />
            <circle
              cx="84"
              cy="84"
              r="67"
              fill="none"
              stroke="#0f172a"
              strokeWidth="2"
              opacity="0.65"
            />
            <circle
              cx="84"
              cy="84"
              r="57"
              fill="none"
              stroke="#e2e8f0"
              strokeWidth="2"
              opacity="0.85"
            />
          </svg>
        );
      }

      case 'el-anim-square-equilateral': {
        // Exact maximal equilateral triangle AEF inscribed in square ABCD (tan 15° = 2 - sqrt(3))
        const cycle = 9.0;
        const elapsed = Math.max(0, animTime - objectStartTime);
        const t = !isPlaying && elapsed < 0.05 ? 7.6 : elapsed % cycle;
        const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

        const x0 = 90;
        const y0 = 55;
        const S = 140;
        const tan15 = 2 - Math.sqrt(3);
        const offset = S * tan15;

        const Ax = x0;
        const Ay = y0;
        const Bx = x0 + S;
        const By = y0;
        const Cx = x0 + S;
        const Cy = y0 + S;
        const Dx = x0;
        const Dy = y0 + S;
        const Ex = Bx;
        const Ey = By + offset;
        const Fx = Dx + offset;
        const Fy = Dy;

        // Given square ABCD is always visible immediately; equilateral triangle draws step-by-step
        const pArc = clamp01((t - 0.8) / 1.4);
        const pGuides = clamp01((t - 2.3) / 1.0);
        const pSide1 = clamp01((t - 3.4) / 0.7);
        const pSide2 = clamp01((t - 4.1) / 0.7);
        const pSide3 = clamp01((t - 4.8) / 0.7);
        const pFill = clamp01((t - 5.6) / 0.5);

        const qArcLen = (Math.PI / 2) * S;

        // Animated compass tracing quarter arc B -> D around A
        const showCompass = t >= 0.8 && t < 2.3;
        const arcAngle = pArc * (Math.PI / 2);
        const px = Ax + S * Math.cos(arcAngle);
        const py = Ay + S * Math.sin(arcAngle);
        const midX = (Ax + px) / 2;
        const midY = (Ay + py) / 2;
        const perpX = -(py - Ay) / S;
        const perpY = (px - Ax) / S;
        const hingeX = midX - perpX * 44;
        const hingeY = midY - perpY * 44;

        const triColor = color || '#7C3AED';
        const inkColor = secondaryColor || '#1E293B';

        return (
          <svg viewBox="0 0 320 250" className="w-full h-full overflow-visible">
            {/* Crisp whiteboard card surface so it never appears transparent */}
            <rect x="4" y="4" width="312" height="242" rx="14" fill="#FFFFFF" fillOpacity="0.96" stroke="#CBD5E1" strokeWidth="1.5" />
            {/* Faint blueprint guide of the full equilateral triangle inside square */}
            <polygon points={`${Ax},${Ay} ${Ex},${Ey} ${Fx},${Fy}`} fill="none" stroke={triColor} strokeOpacity="0.18" strokeWidth="1.6" strokeDasharray="4 4" />
            {/* 1. Given Square ABCD */}
            <rect
              x={x0}
              y={y0}
              width={S}
              height={S}
              fill="none"
              stroke={inkColor}
              strokeWidth="2.4"
              strokeLinejoin="round"
            />
            <text x={Ax - 13} y={Ay - 5} fontSize="11" fontWeight="700" fill={inkColor}>A</text>
            <text x={Bx + 5} y={By - 5} fontSize="11" fontWeight="700" fill={inkColor}>B</text>
            <text x={Cx + 5} y={Cy + 12} fontSize="11" fontWeight="700" fill={inkColor}>C</text>
            <text x={Dx - 13} y={Dy + 12} fontSize="11" fontWeight="700" fill={inkColor}>D</text>

            {/* 2. Quarter construction arc centered at A with radius S */}
            {pArc > 0 && (
              <path
                d={`M ${Bx} ${By} A ${S} ${S} 0 0 1 ${Dx} ${Dy}`}
                fill="none"
                stroke="#94A3B8"
                strokeWidth="1.4"
                strokeDasharray={`${qArcLen}`}
                strokeDashoffset={qArcLen * (1 - pArc)}
              />
            )}

            {/* 3. Helper diagonal AC */}
            {pGuides > 0 && (
              <line
                x1={Ax}
                y1={Ay}
                x2={Ax + (Cx - Ax) * pGuides}
                y2={Ay + (Cy - Ay) * pGuides}
                stroke="#CBD5E1"
                strokeWidth="1.3"
                strokeDasharray="4 3"
              />
            )}

            {/* 4. Inscribed Equilateral Triangle AEF */}
            {pFill > 0 && (
              <polygon
                points={`${Ax},${Ay} ${Ex},${Ey} ${Fx},${Fy}`}
                fill={triColor}
                fillOpacity={0.14 * pFill}
              />
            )}
            {pSide1 > 0 && (
              <line
                x1={Ax}
                y1={Ay}
                x2={Ax + (Ex - Ax) * pSide1}
                y2={Ay + (Ey - Ay) * pSide1}
                stroke={triColor}
                strokeWidth="2.8"
                strokeLinecap="round"
              />
            )}
            {pSide2 > 0 && (
              <line
                x1={Ex}
                y1={Ey}
                x2={Ex + (Fx - Ex) * pSide2}
                y2={Ey + (Fy - Ey) * pSide2}
                stroke={triColor}
                strokeWidth="2.8"
                strokeLinecap="round"
              />
            )}
            {pSide3 > 0 && (
              <line
                x1={Fx}
                y1={Fy}
                x2={Fx + (Ax - Fx) * pSide3}
                y2={Fy + (Ay - Fy) * pSide3}
                stroke={triColor}
                strokeWidth="2.8"
                strokeLinecap="round"
              />
            )}

            {pSide1 >= 0.95 && (
              <>
                <circle cx={Ax} cy={Ay} r="3.4" fill={triColor} />
                <circle cx={Ex} cy={Ey} r="3.4" fill={triColor} />
                <text x={Ex + 7} y={Ey + 4} fontSize="11" fontWeight="700" fill={triColor}>E</text>
              </>
            )}
            {pSide2 >= 0.95 && (
              <>
                <circle cx={Fx} cy={Fy} r="3.4" fill={triColor} />
                <text x={Fx - 3} y={Fy + 15} fontSize="11" fontWeight="700" fill={triColor}>F</text>
              </>
            )}
            {pFill >= 0.9 && (
              <text x={Ax + 30} y={Ay + 36} fontSize="10" fontWeight="700" fill={triColor}>
                60°
              </text>
            )}

            {/* Animated Vector Compass */}
            {showCompass && (
              <g>
                <line x1={hingeX} y1={hingeY} x2={Ax} y2={Ay} stroke="#475569" strokeWidth="3.2" strokeLinecap="round" />
                <line x1={hingeX} y1={hingeY} x2={px} y2={py} stroke="#334155" strokeWidth="3.2" strokeLinecap="round" />
                <circle cx={hingeX} cy={hingeY} r="5.5" fill="#1E293B" stroke="#94A3B8" strokeWidth="1.5" />
                <line
                  x1={hingeX}
                  y1={hingeY}
                  x2={hingeX - perpX * 14}
                  y2={hingeY - perpY * 14}
                  stroke="#1E293B"
                  strokeWidth="3.6"
                  strokeLinecap="round"
                />
                <circle cx={Ax} cy={Ay} r="2.2" fill="#DC2626" />
                <circle cx={px} cy={py} r="2.6" fill={triColor} />
              </g>
            )}
          </svg>
        );
      }

      case 'text-rough-speech':
      case 'text-rough-speech-oval':
      case 'text-rough-speech-side':
      case 'text-rough-speech-cloud':
      case 'text-rough-thought':
      case 'text-rough-thought-double':
      case 'text-rough-burst':
      case 'text-rough-zigzag':
      case 'text-rough-note':
      case 'text-rough-note-fold':
      case 'text-rough-board-chalk':
      case 'text-rough-board-wavy': {
        const variantMap: Record<string, { variant: RoughBubbleVariant; seed: number }> = {
          'text-rough-speech': { variant: 'speech', seed: 42 },
          'text-rough-speech-oval': { variant: 'speech-oval', seed: 53 },
          'text-rough-speech-side': { variant: 'speech-side', seed: 64 },
          'text-rough-speech-cloud': { variant: 'speech-cloud', seed: 75 },
          'text-rough-thought': { variant: 'thought', seed: 84 },
          'text-rough-thought-double': { variant: 'thought-double', seed: 95 },
          'text-rough-burst': { variant: 'burst', seed: 106 },
          'text-rough-zigzag': { variant: 'zigzag', seed: 117 },
          'text-rough-note': { variant: 'note', seed: 126 },
          'text-rough-note-fold': { variant: 'note-fold', seed: 137 },
          'text-rough-board-chalk': { variant: 'board-chalk', seed: 148 },
          'text-rough-board-wavy': { variant: 'board-wavy', seed: 159 },
        };
        const cfg = variantMap[assetId] || { variant: 'speech' as RoughBubbleVariant, seed: 42 };
        return (
          <RoughSpeechBubble
            variant={cfg.variant}
            text={text}
            color={color}
            secondaryColor={secondaryColor}
            strokeWidth={strokeWidth}
            fontSize={fontSize}
            fontFamily={fontFamily}
            textRevealRatio={textRevealRatio}
            seed={cfg.seed}
          />
        );
      }

      case 'text-thought-bubble':
        return (
          <div className="w-full h-full relative flex items-center justify-center">
            <div
              className="w-full h-[82%] mb-auto flex items-center justify-center p-4 rounded-[999px] shadow-md border-[3px]"
              style={{
                backgroundColor: secondaryColor,
                borderColor: color,
                color: '#1e293b',
              }}
            >
              <p
                className="font-semibold text-center leading-snug break-words"
                style={{ fontSize: `${fontSize}px`, fontFamily }}
              >
                {displayedText}
              </p>
            </div>
            <div
              className="absolute bottom-2 left-8 w-4 h-4 rounded-full border-2"
              style={{ backgroundColor: secondaryColor, borderColor: color }}
            />
            <div
              className="absolute bottom-0 left-5 w-2.5 h-2.5 rounded-full border-2"
              style={{ backgroundColor: secondaryColor, borderColor: color }}
            />
          </div>
        );

      case 'text-warning-box':
        return (
          <div
            className="w-full h-full flex items-center gap-3 px-4 py-3 rounded-xl shadow-md border-2"
            style={{
              backgroundColor: secondaryColor,
              borderColor: color,
              color: '#7f1d1d',
            }}
          >
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center font-black text-base text-white shrink-0"
              style={{ backgroundColor: color }}
            >
              !
            </div>
            <span
              className="font-bold leading-snug break-words"
              style={{ fontSize: `${fontSize}px`, fontFamily }}
            >
              {displayedText}
            </span>
          </div>
        );

      case 'text-tip-box':
        return (
          <div
            className="w-full h-full flex items-center gap-3 px-4 py-3 rounded-xl shadow-md border-2"
            style={{
              backgroundColor: secondaryColor,
              borderColor: color,
              color: '#064e3b',
            }}
          >
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center text-base text-white shrink-0"
              style={{ backgroundColor: color }}
            >
              💡
            </div>
            <span
              className="font-semibold leading-snug break-words"
              style={{ fontSize: `${fontSize}px`, fontFamily }}
            >
              {displayedText}
            </span>
          </div>
        );

      case 'text-chalkboard':
        return (
          <div
            className="w-full h-full flex items-center justify-center px-5 py-3 rounded-lg shadow-lg border-[6px]"
            style={{
              backgroundColor: color,
              borderColor: secondaryColor,
              color: '#f8fafc',
            }}
          >
            <span
              className="font-semibold text-center leading-snug break-words tracking-wide"
              style={{ fontSize: `${fontSize}px`, fontFamily }}
            >
              {displayedText}
            </span>
          </div>
        );

      case 'text-hanging-board': {
        const borderYellow = secondaryColor || '#f6bd00';
        const rodAmber = '#b46900';
        return (
          <div className="w-full h-full relative bg-transparent">
            <svg
              viewBox="0 0 400 290"
              preserveAspectRatio="none"
              className="w-full h-full block pointer-events-none"
            >
              {/* 3D bottom amber shadow lip */}
              <rect x="0" y="78" width="400" height="210" rx="16" fill={rodAmber} />
              {/* White board fill & outer golden-yellow border */}
              <rect
                x="2.5"
                y="72"
                width="395"
                height="207"
                rx="14"
                fill="#ffffff"
                stroke={borderYellow}
                strokeWidth="5"
              />
              {/* Inner thin golden-yellow border separated by crisp white gap */}
              <rect
                x="9"
                y="78.5"
                width="382"
                height="194"
                rx="10"
                fill="none"
                stroke={borderYellow}
                strokeWidth="2"
              />
              {/* Top hanging rods + rivet pins (drawn over top frame, outside remains transparent) */}
              <line
                x1="35"
                y1="3"
                x2="35"
                y2="96"
                stroke={rodAmber}
                strokeWidth="4.5"
                strokeLinecap="round"
              />
              <circle cx="35" cy="96" r="5" fill={rodAmber} />
              <line
                x1="365"
                y1="3"
                x2="365"
                y2="96"
                stroke={rodAmber}
                strokeWidth="4.5"
                strokeLinecap="round"
              />
              <circle cx="365" cy="96" r="5" fill={rodAmber} />
            </svg>
            <div
              className="absolute flex items-center justify-center text-center px-3 py-2 overflow-hidden"
              style={{
                top: '29%',
                left: '5%',
                right: '5%',
                bottom: '9%',
                color,
              }}
            >
              <span
                className="font-semibold leading-snug whitespace-pre-line break-words"
                style={{ fontSize: `${fontSize}px`, fontFamily }}
              >
                {displayedText}
                {textRevealRatio < 1 && (
                  <span className="inline-block w-1 h-5 bg-indigo-600 ml-1 animate-pulse" />
                )}
              </span>
            </div>
          </div>
        );
      }

      case 'text-callout':
      case 'obj-badge-star':
      default:
        return (
          <div
            className="w-full h-full flex items-center gap-3 px-4 py-3 rounded-xl shadow-md border-2"
            style={{
              backgroundColor: color,
              borderColor: secondaryColor,
              color: '#ffffff',
            }}
          >
            <div
              className="w-8 h-8 rounded-lg flex items-center justify-center font-black text-sm shrink-0"
              style={{ backgroundColor: secondaryColor, color: '#1e293b' }}
            >
              ★
            </div>
            <span className="font-semibold leading-snug" style={{ fontSize: `${fontSize}px`, fontFamily }}>
              {displayedText}
            </span>
          </div>
        );
    }
  };

  return (
    <div className="w-full h-full relative select-none" style={drawWrapperStyle}>
      {renderContent()}
      {isDrawing && (
        <div
          className="absolute top-1/2 -translate-y-1/2 w-3.5 h-3.5 rounded-full bg-indigo-500 ring-4 ring-indigo-400/50 pointer-events-none"
          style={{ left: `${Math.min(98, Math.round(drawProgress * 100))}%` }}
        />
      )}
    </div>
  );
};
