/**
 * Browser-native SMIL animated SVG frame baker for MP4 export.
 * Mounts an uploaded animated SVG (<animate>, <animateTransform>, <animateMotion>, <set>)
 * in an offscreen hidden DOM container, seeks it to exact `timeSec` via SVGSVGElement.setCurrentTime(),
 * bakes the evaluated animated attributes & CTM transforms into a static SVG snapshot,
 * and rasterizes it into an HTMLImageElement for synchronous Canvas 2D drawing.
 */

const SMIL_TAG_REGEX = /<(?:animate|animateTransform|animateMotion|set)\b/i;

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
  return SMIL_TAG_REGEX.test(raw);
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

export class LiveAnimatedSvgSampler {
  private host: HTMLDivElement | null = null;
  private svgEl: SVGSVGElement | null = null;
  private serializer = new XMLSerializer();

  constructor(svgMarkup: string) {
    if (typeof document === 'undefined') return;
    const parser = new DOMParser();
    const doc = parser.parseFromString(svgMarkup, 'image/svg+xml');
    const parsedSvg = doc.documentElement;
    if (!parsedSvg || parsedSvg.tagName.toLowerCase() !== 'svg') return;

    const host = document.createElement('div');
    host.style.position = 'fixed';
    host.style.left = '-99999px';
    host.style.top = '-99999px';
    host.style.width = '800px';
    host.style.height = '600px';
    host.style.pointerEvents = 'none';
    host.style.opacity = '0';
    host.style.overflow = 'hidden';
    host.setAttribute('aria-hidden', 'true');

    const imported = document.importNode(parsedSvg, true) as unknown as SVGSVGElement;
    host.appendChild(imported);
    document.body.appendChild(host);

    if (typeof imported.pauseAnimations === 'function') {
      imported.pauseAnimations();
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

    const cloneSvg = this.svgEl.cloneNode(true) as SVGSVGElement;

    // Walk live & cloned DOM trees in parallel to bake evaluated SMIL state into static attributes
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

      // 1. Bake <animateTransform> and <animateMotion> via exact local CTM matrix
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

      // 2. Bake <animate> / <set> attribute values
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
    cloneSvg
      .querySelectorAll('animate, animateTransform, animateMotion, set')
      .forEach((node) => node.remove());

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
    if (this.host && this.host.parentNode) {
      this.host.parentNode.removeChild(this.host);
    }
    this.host = null;
    this.svgEl = null;
  }
}
