import type { CharacterExpressionType, HeadDirectionType } from '../types/studio.ts';

export const ENHANCED_RIG_EXCLUDED_ASSET_IDS: readonly string[] = ['char-robot-mira'] as const;

/**
 * Özellik bayrağı: Pilot (Öğretmen Sinan) doğrulaması sonrası desteklenen tüm
 * insansı karakterlerde (robot hariç) gelişmiş rig iyileştirmeleri (Faz 0–11) aktiftir.
 */
export function isEnhancedRigPilot(assetId?: string): boolean {
  if (!assetId) return true;
  return !ENHANCED_RIG_EXCLUDED_ASSET_IDS.includes(assetId);
}

/**
 * Faz 3: Asimetrik, deterministik göz kırpma eğrisi (0 = tam açık, 1 = tam kapalı).
 * - Hızlı kapanış (~55 ms), kısa tutuş (~25 ms), daha yumuşak açılış (~95 ms).
 * - `animTime <= 0` iken 0 döner (statik kare ve thumbnail kararlılığı için).
 */
export function computeContinuousBlinkAmount(
  animTime: number,
  forceBlink = false
): number {
  if (forceBlink) return 1;
  if (!Number.isFinite(animTime) || animTime <= 0) return 0;

  const cycleSec = 3.6;
  const t = animTime % cycleSec;
  const blinkStart = 3.38;
  const closeDur = 0.055;
  const holdDur = 0.025;
  const openDur = 0.095;

  if (t < blinkStart) return 0;
  const local = t - blinkStart;
  if (local < closeDur) {
    const u = local / closeDur;
    return u * u;
  }
  if (local < closeDur + holdDur) {
    return 1;
  }
  if (local < closeDur + holdDur + openDur) {
    const u = (local - closeDur - holdDur) / openDur;
    // Yavaş açılış (ease-out)
    return 1 - (1 - Math.pow(1 - u, 2));
  }
  return 0;
}

/**
 * Faz 3: Aktif viseme türüne göre konuşma enerjisi (0..1).
 * Kaş kaldırma ve baş vurgusunu periyodik sinüs yerine konuşma ritmine bağlar.
 */
export function computeSpeechVisemeEnergy(viseme: string): number {
  switch (viseme) {
    case 'open_wide':
      return 1.0;
    case 'round_o':
      return 0.78;
    case 'narrow_i':
      return 0.55;
    case 'consonant_sz':
      return 0.42;
    case 'fv':
      return 0.35;
    case 'closed':
    default:
      return 0;
  }
}

export interface DicebearParallaxTransform {
  yaw: number;
  noseShiftX: number;
  eyesShiftX: number;
  mouthShiftX: number;
  browShiftX: number;
  facialHairShiftX: number;
  glassesShiftX: number;
  /** Uzak gözün 3/4 perspektifte hafif daralması (0.86..1.0) */
  leftEyeScaleX: number;
  rightEyeScaleX: number;
  /** Göz bebeğinin baş dönüşünden hafifçe önde gitmesi (bakış liderliği) */
  gazeLeadX: number;
}

/**
 * Faz 2: Sürekli baş dönüşü (yaw ∈ [-1, 1]) için katman bazlı 3/4 paralaks hesabı.
 * Burun en fazla, göz ve ağız orta, kaş biraz daha az kayar; uzak göz hafif daralır.
 */
export function computeDicebearHeadParallax(
  headDirection: HeadDirectionType = 'center',
  continuousYaw?: number
): DicebearParallaxTransform {
  const rawYaw =
    typeof continuousYaw === 'number' && Number.isFinite(continuousYaw)
      ? continuousYaw
      : headDirection === 'left'
        ? -1
        : headDirection === 'right'
          ? 1
          : 0;
  const yaw = Math.max(-1, Math.min(1, rawYaw));
  const absYaw = Math.abs(yaw);

  return {
    yaw,
    noseShiftX: Number((yaw * 14).toFixed(2)),
    eyesShiftX: Number((yaw * 10.5).toFixed(2)),
    mouthShiftX: Number((yaw * 10).toFixed(2)),
    browShiftX: Number((yaw * 9.5).toFixed(2)),
    facialHairShiftX: Number((yaw * 10).toFixed(2)),
    glassesShiftX: Number((yaw * 10.5).toFixed(2)),
    leftEyeScaleX: yaw < 0 ? Number((1 - absYaw * 0.14).toFixed(3)) : 1,
    rightEyeScaleX: yaw > 0 ? Number((1 - absYaw * 0.14).toFixed(3)) : 1,
    gazeLeadX: Number((yaw * 2.4).toFixed(2)),
  };
}

export interface ParametricBrowOffset {
  offsetY: number;
  tiltDeg: number;
}

/**
 * Faz 3: İfade + konuşma enerjisine bağlı parametrik kaş konumu ve eğimi.
 */
export function computeParametricBrowOffset(
  expression: CharacterExpressionType = 'neutral',
  speechEnergy = 0
): ParametricBrowOffset {
  let baseOffsetY = 0;
  let baseTiltDeg = 0;

  switch (expression) {
    case 'surprised':
    case 'excited':
      baseOffsetY = -4.2;
      baseTiltDeg = -2.5;
      break;
    case 'happy':
      baseOffsetY = -1.6;
      baseTiltDeg = -1.2;
      break;
    case 'angry':
      baseOffsetY = 2.4;
      baseTiltDeg = 7.5;
      break;
    case 'sad':
    case 'worried':
      baseOffsetY = 1.2;
      baseTiltDeg = -6.5;
      break;
    case 'thinking':
    case 'confused':
      baseOffsetY = -1.0;
      baseTiltDeg = 3.5;
      break;
    case 'serious':
      baseOffsetY = 1.6;
      baseTiltDeg = 3.0;
      break;
    default:
      break;
  }

  const clampedEnergy = Math.max(0, Math.min(1, speechEnergy));
  return {
    offsetY: Number((baseOffsetY - clampedEnergy * 2.2).toFixed(2)),
    tiltDeg: Number(baseTiltDeg.toFixed(2)),
  };
}

export interface AdditiveLifeDeltas {
  bodyBobY: number;
  neckDeg: number;
  headDeg: number;
  leftShoulderDeg: number;
  rightShoulderDeg: number;
  leftWristDeg: number;
  rightWristDeg: number;
}

/**
 * Faz 1: Her zaman açık, ince nefes + mikro hareket + konuşma vurgusu katmanı.
 * `animTime <= 0` iken tüm değerler 0 döner (statik kareler etkilenmez).
 */
export function computeAdditiveLifeLayer(
  animTime: number,
  isSpeaking = false,
  visemeEnergy = 0
): AdditiveLifeDeltas {
  if (!Number.isFinite(animTime) || animTime <= 0) {
    return {
      bodyBobY: 0,
      neckDeg: 0,
      headDeg: 0,
      leftShoulderDeg: 0,
      rightShoulderDeg: 0,
      leftWristDeg: 0,
      rightWristDeg: 0,
    };
  }

  // Doğal nefes ritmi (~3.8 sn döngü) + hafif asimetrik salınım
  const breath = Math.sin(animTime * 1.65);
  const slowSway = Math.sin(animTime * 0.72 + 0.6);
  // Boyun önden gider, baş hafif gecikmeli takip eder (overlap)
  const headLag = Math.sin((animTime - 0.14) * 0.72 + 0.6);
  const speechPulse = isSpeaking ? visemeEnergy * 1.6 : 0;

  return {
    bodyBobY: Number((breath * -1.05 - speechPulse * 0.35).toFixed(2)),
    neckDeg: Number((slowSway * 0.9).toFixed(2)),
    headDeg: Number((headLag * 1.15 + speechPulse * 1.1).toFixed(2)),
    leftShoulderDeg: Number((breath * 1.35).toFixed(2)),
    rightShoulderDeg: Number((-breath * 1.35).toFixed(2)),
    leftWristDeg: Number((Math.sin((animTime - 0.18) * 1.65) * 1.8).toFixed(2)),
    rightWristDeg: Number((-Math.sin((animTime - 0.18) * 1.65) * 1.8).toFixed(2)),
  };
}
