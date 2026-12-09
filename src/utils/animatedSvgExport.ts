/**
 * Browser-native SMIL + CSS @keyframes animated SVG frame baker for MP4 export.
 *
 * Mounts an uploaded animated SVG inside an isolated offscreen ShadowRoot so
 * <style>, @keyframes, and <defs> IDs never collide across multiple scenes.
 * Seeks both SMIL (SVGSVGElement.setCurrentTime) and CSS @keyframes
 * (Web Animations API Animation.currentTime) to exact `timeSec`, bakes the
 * evaluated attributes & transforms into a static frozen SVG snapshot, and
 * rasterizes it into an HTMLImageElement for deterministic Canvas 2D drawing.
 */

const SMIL_TAG_REGEX = /<(?:animate|animateTransform|animateMotion|set)\b/i;
const CSS_KEYFRAMES_REGEX = /@keyframes\b/i;

export function decodeSvgDataUrl(url?: string): string | null {
  if (!url || !url.startsWith('data:image/svg+xml')) return null;
  const commaIdx = url.indexOf(',');
  if (commaIdx === -1) return null;
  const meta = url.slice(0, commaIdx).toLowerCase();
  const payload = url.slice(commaIdx + 1);
  try {
    if (meta.includes(';base64')) {
      const binary = atob(payload);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      return new TextDecoder('utf-8').decode(bytes);
    }
    return decodeURIComponent(payload);
  } catch {
    return null;
  }
}

export function isAnimatedSvgDataUrl(url?: string): boolean {
  const raw = decodeSvgDataUrl(url);
  if (!raw) return false;
  return SMIL_TAG_REGEX.test(raw) || CSS_KEYFRAMES_REGEX.test(raw);
}

const PRESENTATION_ATTRS = new Set([
  'opacity',
  'fill-opacity',
  'stroke-opacity',
  'stroke-dashoffset',
  'stroke-dasharray',
  'stroke-width',
  'fill',
  'stroke',
  'visibility',
  'display',
]);

const CSS_BAKED_PROPS = [
  'opacity',
  'fill-opacity',
  'stroke-opacity',
  'stroke-dashoffset',
  'stroke-dasharray',
  'stroke-width',
  'fill',
  'stroke',
  'visibility',
  'display',
] as const;

const GEOMETRIC_ATTRS = new Set([
  'x',
  'y',
  'x1',
  'y1',
  'x2',
  'y2',
  'cx',
  'cy',
  'r',
  'rx',
  'ry',
  'width',
  'height',
]);

function loadSvgImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = dataUrl;
  });
}

function parseSvgIntrinsicSize(svgEl: SVGSVGElement): { w: number; h: number } {
  const vb = svgEl.getAttribute('viewBox');
  if (vb) {
    const parts = vb
      .trim()
      .split(/[\s,]+/)
      .map(Number);
    if (parts.length === 4 && Number.isFinite(parts[2]) && Number.isFinite(parts[3]) && parts[2] > 0 && parts[3] > 0) {
      return { w: parts[2], h: parts[3] };
    }
  }
  const attrW = parseFloat(svgEl.getAttribute('width') || '');
  const attrH = parseFloat(svgEl.getAttribute('height') || '');
  return {
    w: Number.isFinite(attrW) && attrW > 0 ? attrW : 800,
    h: Number.isFinite(attrH) && attrH > 0 ? attrH : 600,
  };
}

export class LiveAnimatedSvgSampler {
  private host: HTMLDivElement | null = null;
  private svgEl: SVGSVGElement | null = null;
  private cssAnimations: Animation[] = [];
  private hasSmil = false;
  private hasCssKeyframes = false;
  private serializer = new XMLSerializer();

  constructor(svgMarkup: string) {
    if (typeof document === 'undefined') return;
    this.hasSmil = SMIL_TAG_REGEX.test(svgMarkup);
    this.hasCssKeyframes = CSS_KEYFRAMES_REGEX.test(svgMarkup);

    const parser = new DOMParser();
    const doc = parser.parseFromString(svgMarkup, 'image/svg+xml');
    const parsedSvg = doc.documentElement;
    if (!parsedSvg || parsedSvg.tagName.toLowerCase() !== 'svg') return;

    const imported = document.importNode(parsedSvg, true) as unknown as SVGSVGElement;
    const { w, h } = parseSvgIntrinsicSize(imported);

    const host = document.createElement('div');
    host.style.position = 'fixed';
    host.style.left = '-99999px';
    host.style.top = '-99999px';
    host.style.width = `${w}px`;
    host.style.height = `${h}px`;
    host.style.pointerEvents = 'none';
    host.style.opacity = '0';
    host.style.overflow = 'hidden';
    host.setAttribute('aria-hidden', 'true');

    // Isolate <style>, @keyframes, and <defs> IDs per SVG via Shadow DOM
    const shadow = typeof host.attachShadow === 'function'
      ? host.attachShadow({ mode: 'open' })
      : null;

    if (shadow) {
      shadow.appendChild(imported);
    } else {
      host.appendChild(imported);
    }
    document.body.appendChild(host);

    if (typeof imported.pauseAnimations === 'function') {
      imported.pauseAnimations();
    }

    // Flush styles & immediately capture/pause all CSS animations at t=0
    if (this.hasCssKeyframes) {
      imported.getBoundingClientRect();
      if (typeof imported.getAnimations === 'function') {
        try {
          const anims = imported.getAnimations({ subtree: true });
          for (const anim of anims) {
            anim.pause();
            anim.currentTime = 0;
          }
          this.cssAnimations = anims;
        } catch {
          this.cssAnimations = [];
        }
      }
    }

    this.host = host;
    this.svgEl = imported;
  }

  public async sampleAt(
    timeSec: number,
    width: number,
    height: number
  ): Promise<HTMLImageElement | null> {
    if (!this.svgEl) return null;
    const safeTime = Math.max(0, Number.isFinite(timeSec) ? timeSec : 0);

    // 1. Seek SMIL animations
    if (this.hasSmil) {
      try {
        if (typeof this.svgEl.pauseAnimations === 'function') {
          this.svgEl.pauseAnimations();
        }
        if (typeof this.svgEl.setCurrentTime === 'function') {
          this.svgEl.setCurrentTime(safeTime);
        }
      } catch {
        // Ignore if browser rejects setCurrentTime
      }
    }

    // 2. Seek CSS @keyframes animations via Web Animations API
    const cssAnimatedTargets = new Set<Element>();
    if (this.hasCssKeyframes) {
      // Refresh list if empty (in case animations attached asynchronously)
      if (this.cssAnimations.length === 0 && typeof this.svgEl.getAnimations === 'function') {
        try {
          this.cssAnimations = this.svgEl.getAnimations({ subtree: true });
        } catch {
          // ignore
        }
      }
      const targetMs = safeTime * 1000;
      for (const anim of this.cssAnimations) {
        try {
          anim.pause();
          anim.currentTime = targetMs;
          const effect = anim.effect as KeyframeEffect | null;
          if (effect?.target) {
            cssAnimatedTargets.add(effect.target);
          }
        } catch {
          // ignore individual animation seek errors
        }
      }
      // Force style recalculation so getComputedStyle reflects exact targetMs
      this.svgEl.getBoundingClientRect();
    }

    const cloneSvg = this.svgEl.cloneNode(true) as SVGSVGElement;

    // Walk live & cloned DOM trees in parallel to bake evaluated SMIL + CSS state
    const liveNodes = this.svgEl.querySelectorAll('*');
    const cloneNodes = cloneSvg.querySelectorAll('*');
    const count = Math.min(liveNodes.length, cloneNodes.length);

    for (let i = 0; i < count; i++) {
      const liveEl = liveNodes[i];
      const cloneEl = cloneNodes[i];
      const tag = liveEl.tagName.toLowerCase();
      if (
        tag === 'animate' ||
        tag === 'animatetransform' ||
        tag === 'animatemotion' ||
        tag === 'set'
      ) {
        continue;
      }

      // Bake CSS @keyframes animated targets via getComputedStyle
      if (cssAnimatedTargets.has(liveEl)) {
        const computed = window.getComputedStyle(liveEl);
        const cloneStyle = (cloneEl as SVGElement).style;
        for (const prop of CSS_BAKED_PROPS) {
          const val = computed.getPropertyValue(prop);
          if (val !== '') {
            cloneStyle.setProperty(prop, val.trim());
          }
        }
        const computedTransform = computed.getPropertyValue('transform');
        if (computedTransform && computedTransform !== 'none') {
          cloneStyle.setProperty('transform', computedTransform);
          const origin = computed.getPropertyValue('transform-origin');
          if (origin) {
            cloneStyle.setProperty('transform-origin', origin);
          }
          const tBox = computed.getPropertyValue('transform-box');
          if (tBox) {
            cloneStyle.setProperty('transform-box', tBox);
          }
        }
        cloneStyle.setProperty('animation', 'none');
      }

      if (!this.hasSmil) continue;

      let hasTransformAnim = false;
      const animatedAttrs: string[] = [];

      for (let c = 0; c < liveEl.children.length; c++) {
        const child = liveEl.children[c];
        const cTag = child.tagName.toLowerCase();
        if (cTag === 'animatetransform' || cTag === 'animatemotion') {
          hasTransformAnim = true;
        } else if (cTag === 'animate' || cTag === 'set') {
          const attrName = child.getAttribute('attributeName');
          if (attrName) animatedAttrs.push(attrName);
        }
      }

      // Bake SMIL <animateTransform> and <animateMotion> via exact local CTM matrix
      if (hasTransformAnim && liveEl instanceof SVGGraphicsElement) {
        try {
          const elCtm = liveEl.getCTM();
          const parentEl = liveEl.parentElement;
          const parentCtm =
            parentEl && parentEl instanceof SVGGraphicsElement
              ? parentEl.getCTM()
              : this.svgEl.getCTM();
          if (elCtm && parentCtm) {
            const localM = parentCtm.inverse().multiply(elCtm);
            cloneEl.setAttribute(
              'transform',
              `matrix(${localM.a.toFixed(5)} ${localM.b.toFixed(5)} ${localM.c.toFixed(5)} ${localM.d.toFixed(5)} ${localM.e.toFixed(3)} ${localM.f.toFixed(3)})`
            );
          }
        } catch {
          // Non-invertible CTM (e.g., scale(0)): hide element cleanly
          cloneEl.setAttribute('opacity', '0');
        }
      }

      // Bake SMIL <animate> / <set> attribute values
      if (animatedAttrs.length > 0) {
        const computed = window.getComputedStyle(liveEl);
        for (const attrName of animatedAttrs) {
          const lower = attrName.toLowerCase();
          if (PRESENTATION_ATTRS.has(lower)) {
            const val = computed.getPropertyValue(lower);
            if (val !== '') {
              cloneEl.setAttribute(attrName, val.trim());
            }
          } else if (GEOMETRIC_ATTRS.has(lower)) {
            const animProp = (liveEl as unknown as Record<string, { animVal?: { value?: number } }>)[
              attrName
            ];
            const num = animProp?.animVal?.value;
            if (typeof num === 'number' && Number.isFinite(num)) {
              cloneEl.setAttribute(attrName, String(Number(num.toFixed(3))));
            }
          } else if (lower === 'd') {
            const dVal = computed.getPropertyValue('d');
            const match = dVal.match(/path\(["'](.+)["']\)/);
            if (match && match[1]) {
              cloneEl.setAttribute('d', match[1]);
            }
          }
        }
      }
    }

    // Strip all SMIL animation tags from the baked static clone
    if (this.hasSmil) {
      cloneSvg
        .querySelectorAll('animate, animateTransform, animateMotion, set')
        .forEach((node) => node.remove());
    }

    // Freeze any remaining CSS animations in the baked static clone
    if (this.hasCssKeyframes) {
      const freezeStyle = document.createElementNS('http://www.w3.org/2000/svg', 'style');
      freezeStyle.textContent = '* { animation: none !important; transition: none !important; }';
      cloneSvg.appendChild(freezeStyle);
    }

    cloneSvg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    cloneSvg.setAttribute('width', String(Math.round(width * 2)));
    cloneSvg.setAttribute('height', String(Math.round(height * 2)));

    const bakedMarkup = this.serializer.serializeToString(cloneSvg);
    const dataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(bakedMarkup)}`;
    try {
      return await loadSvgImage(dataUrl);
    } catch {
      return null;
    }
  }

  public dispose(): void {
    for (const anim of this.cssAnimations) {
      try {
        anim.cancel();
      } catch {
        // ignore
      }
    }
    this.cssAnimations = [];
    if (this.host && this.host.parentNode) {
      this.host.parentNode.removeChild(this.host);
    }
    this.host = null;
    this.svgEl = null;
  }
}
