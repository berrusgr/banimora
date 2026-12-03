export interface SmoothBentArmParams {
  shoulderX: number;
  shoulderY: number;
  elbowX: number;
  elbowY: number;
  forearmLen: number;
  elbowAngleDeg: number;
  upperRadius?: number;
  elbowRadius?: number;
  wristRadius?: number;
}

export interface SmoothBentArmGeometry {
  /** Tek parça, üst kol + yumuşak dirsek + ön kol SVG path d değeri */
  sleevePath: string;
  /** Dirsek iç kıvrımında bükülme açısına bağlı dinamik kumaş kırışığı */
  creasePath: string;
  creaseOpacity: number;
  /** Hesaplanan bilek merkezi (üst kol yerel koordinatında) */
  wristX: number;
  wristY: number;
}

function r2(n: number): number {
  return Number(n.toFixed(2));
}

/**
 * Faz 4 (Smooth Joint) + Faz 5 (SVG Path Deformation):
 * Üst kol yerel koordinat uzayında, dirsek bükülme açısına (`elbowAngleDeg`) göre
 * dış kenarı yumuşakça esneyen ve iç kenarı doğal kumaş katlanması oluşturan
 * tek parça bükülebilir kol silüeti üretir.
 *
 * SVG konvansiyonu: 0° = aşağı (+Y), +deg = saat yönü (-X yönüne), -deg = saat yönü tersi (+X yönüne).
 */
export function buildSmoothBentArmPath(params: SmoothBentArmParams): SmoothBentArmGeometry {
  const {
    shoulderX,
    shoulderY,
    elbowX,
    elbowY,
    forearmLen,
    elbowAngleDeg,
    upperRadius = 7.5,
    elbowRadius = 7.0,
    wristRadius = 5.4,
  } = params;

  const clampedDeg = Math.max(-150, Math.min(150, Number.isFinite(elbowAngleDeg) ? elbowAngleDeg : 0));
  const rad = (clampedDeg * Math.PI) / 180;

  // Üst kol yönü (omuz -> dirsek)
  const uDx = elbowX - shoulderX;
  const uDy = elbowY - shoulderY;
  const uLen = Math.hypot(uDx, uDy) || 1;
  const uTx = uDx / uLen;
  const uTy = uDy / uLen;
  // Üst kol sol (+X/-X) normalleri: leftNormal = (+uTy, -uTx) => +X tarafı, rightNormal = (-uTy, +uTx) => -X tarafı
  const uRightX = uTy;
  const uRightY = -uTx;
  const uLeftX = -uTy;
  const uLeftY = uTx;

  // Ön kol yönü: (0, 1) vektörünün SVG rotate(rad) ile dönmüş hâli = (-sin(rad), cos(rad))
  const fTx = -Math.sin(rad);
  const fTy = Math.cos(rad);
  // Ön kol yan normalleri (0° iken fRight = (+1, 0), fLeft = (-1, 0))
  const fRightX = fTy;
  const fRightY = -fTx;
  const fLeftX = -fTy;
  const fLeftY = fTx;

  const wristX = elbowX + fTx * forearmLen;
  const wristY = elbowY + fTy * forearmLen;

  // Omuz başlangıç noktaları
  const sLeftX = shoulderX + uLeftX * upperRadius;
  const sLeftY = shoulderY + uLeftY * upperRadius;
  const sRightX = shoulderX + uRightX * upperRadius;
  const sRightY = shoulderY + uRightY * upperRadius;

  // Bilek bitiş noktaları
  const wLeftX = wristX + fLeftX * wristRadius;
  const wLeftY = wristY + fLeftY * wristRadius;
  const wRightX = wristX + fRightX * wristRadius;
  const wRightY = wristY + fRightY * wristRadius;

  // Bükülme miktarı (0..1)
  const absDeg = Math.abs(clampedDeg);
  const bendFactor = Math.min(1, absDeg / 120);

  // Dirsek eklemi için ortalama (bisector) normaller: dış kenar yumuşak kavis, iç kenar sıkışan kıvrım
  const avgLeftX = uLeftX + fLeftX;
  const avgLeftY = uLeftY + fLeftY;
  const avgLeftLen = Math.hypot(avgLeftX, avgLeftY);
  const bLeftX = avgLeftLen > 0.15 ? avgLeftX / avgLeftLen : uLeftX;
  const bLeftY = avgLeftLen > 0.15 ? avgLeftY / avgLeftLen : uLeftY;

  const avgRightX = uRightX + fRightX;
  const avgRightY = uRightY + fRightY;
  const avgRightLen = Math.hypot(avgRightX, avgRightY);
  const bRightX = avgRightLen > 0.15 ? avgRightX / avgRightLen : uRightX;
  const bRightY = avgRightLen > 0.15 ? avgRightY / avgRightLen : uRightY;

  // +clampedDeg => ön kol -X (sola) bükülür => sol kenar İÇ, sağ kenar DIŞ
  // -clampedDeg => ön kol +X (sağa) bükülür => sağ kenar İÇ, sol kenar DIŞ
  const leftIsInner = clampedDeg > 0;
  const leftRadiusScale = leftIsInner ? 1 - 0.24 * bendFactor : 1 + 0.18 * bendFactor;
  const rightRadiusScale = !leftIsInner ? 1 - 0.24 * bendFactor : 1 + 0.18 * bendFactor;

  const eLeftX = elbowX + bLeftX * (elbowRadius * leftRadiusScale);
  const eLeftY = elbowY + bLeftY * (elbowRadius * leftRadiusScale);
  const eRightX = elbowX + bRightX * (elbowRadius * rightRadiusScale);
  const eRightY = elbowY + bRightY * (elbowRadius * rightRadiusScale);

  // Üst kol -> dirsek -> ön kol tek parça pürüzsüz kuadratik kontur
  const sleevePath = [
    `M${r2(sLeftX)} ${r2(sLeftY)}`,
    `A${r2(upperRadius)} ${r2(upperRadius)} 0 0 1 ${r2(sRightX)} ${r2(sRightY)}`,
    `Q${r2(eRightX)} ${r2(eRightY)} ${r2(wRightX)} ${r2(wRightY)}`,
    `L${r2(wLeftX)} ${r2(wLeftY)}`,
    `Q${r2(eLeftX)} ${r2(eLeftY)} ${r2(sLeftX)} ${r2(sLeftY)}`,
    'Z',
  ].join(' ');

  // Dirsek iç kıvrımında dinamik kumaş kırışığı
  const innerX = leftIsInner ? eLeftX : eRightX;
  const innerY = leftIsInner ? eLeftY : eRightY;
  const creaseMidX = elbowX + (innerX - elbowX) * 0.45;
  const creaseMidY = elbowY + (innerY - elbowY) * 0.45;
  const creaseSpan = 3.2 + bendFactor * 2.2;
  const creasePath = `M${r2(innerX)} ${r2(innerY)} Q${r2(creaseMidX)} ${r2(creaseMidY)} ${r2(elbowX + (elbowX - innerX) * 0.25)} ${r2(elbowY + (elbowY - innerY) * 0.25 + creaseSpan * 0.12)}`;

  return {
    sleevePath,
    creasePath,
    creaseOpacity: Number((0.16 + bendFactor * 0.34).toFixed(2)),
    wristX: r2(wristX),
    wristY: r2(wristY),
  };
}

/**
 * Faz 7 (Eller): Bilek ve dirsek açısına göre elin yatay ölçeğini hafifçe modüle ederek
 * 2D düz elde avuç dönüşü (supinasyon/pronasyon) derinliği oluşturur.
 */
export function computeHandPalmScaleX(
  wristAngleDeg: number,
  elbowAngleDeg: number
): number {
  const w = Number.isFinite(wristAngleDeg) ? Math.abs(wristAngleDeg) : 0;
  const e = Number.isFinite(elbowAngleDeg) ? Math.abs(elbowAngleDeg) : 0;
  const twist = Math.min(1, (w / 55) * 0.7 + Math.max(0, (e - 80) / 140) * 0.3);
  return Number((1 - twist * 0.14).toFixed(3));
}

export interface SmoothBentLegParams {
  hipX: number;
  hipY: number;
  kneeX: number;
  kneeY: number;
  shinLen: number;
  kneeAngleDeg: number;
  thighRadius?: number;
  kneeRadius?: number;
  ankleRadius?: number;
}

/**
 * Faz 4 & 5 (Bacaklar): Uyluk + yumuşak diz eklemi + baldır için tek parça bükülebilir
 * pantolon/bacak silüeti ve diz arkası kumaş kırışığı üretir.
 */
export function buildSmoothBentLegPath(params: SmoothBentLegParams): SmoothBentArmGeometry {
  return buildSmoothBentArmPath({
    shoulderX: params.hipX,
    shoulderY: params.hipY,
    elbowX: params.kneeX,
    elbowY: params.kneeY,
    forearmLen: params.shinLen,
    elbowAngleDeg: params.kneeAngleDeg,
    upperRadius: params.thighRadius ?? 14.2,
    elbowRadius: params.kneeRadius ?? 11.4,
    wristRadius: params.ankleRadius ?? 9.2,
  });
}

/**
 * Faz 11 (Deterministik İkincil Hareket): Timeline'da geriye sarılabilir ve MP4 export ile
 * birebir aynı kalan hafif saç/kıyafet gecikmeli salınım açısı üretir.
 */
export function computeSecondaryMotionSway(
  animTime: number,
  bodyBobY = 0
): number {
  if (!Number.isFinite(animTime) || animTime <= 0) return 0;
  const lagWave = Math.sin((animTime - 0.16) * 2.2);
  const bobInfluence = Math.max(-2.5, Math.min(2.5, bodyBobY * 0.22));
  return Number((lagWave * 1.1 + bobInfluence).toFixed(2));
}
