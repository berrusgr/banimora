/**
 * Multi-color SVG palette extractor & shading-preserving recolorer.
 *
 * Extracts editable color regions from vector SVGs (e.g. chairs, pens, uploaded SVGs),
 * clusters nearby highlights/shadows into clean Canva-style color circles, and shifts
 * each cluster's shades in HSL space when the user picks a new color.
 */

import { decodeSvgDataUrl } from './animatedSvgExport';

export interface SvgColorGroup {
  /** Representative hex color of the cluster (lowercase #rrggbb) */
  id: string;
  representativeHex: string;
  memberHexes: string[];
  count: number;
}

const rawSvgCache = new Map<string, string>();
const colorGroupsCache = new Map<string, SvgColorGroup[]>();
const recoloredUrlCache = new Map<string, string>();

export function isEditableSvgUrl(url?: string): boolean {
  if (!url) return false;
  if (url.startsWith('data:image/svg+xml')) return true;
  const clean = url.split('?')[0].split('#')[0].toLowerCase();
  return clean.endsWith('.svg');
}

function normalizeHex(raw: string): string | null {
  const s = raw.trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(s)) return s;
  if (/^#[0-9a-f]{3}$/.test(s)) {
    return `#${s[1]}${s[1]}${s[2]}${s[2]}${s[3]}${s[3]}`;
  }
  return null;
}

function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      default:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }
  return [h, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  if (s === 0) {
    const v = Math.round(l * 255);
    return [v, v, v];
  }
  const hue2rgb = (p: number, q: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return [
    Math.round(hue2rgb(p, q, h + 1 / 3) * 255),
    Math.round(hue2rgb(p, q, h) * 255),
    Math.round(hue2rgb(p, q, h - 1 / 3) * 255),
  ];
}

function rgbDist(a: [number, number, number], b: [number, number, number]): number {
  const dr = a[0] - b[0];
  const dg = a[1] - b[1];
  const db = a[2] - b[2];
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

/**
 * Loads raw SVG markup from either a data:image/svg+xml URL or a relative/HTTP .svg URL.
 */
export async function loadSvgMarkupCached(url: string): Promise<string | null> {
  if (!isEditableSvgUrl(url)) return null;
  const cached = rawSvgCache.get(url);
  if (cached !== undefined) return cached;

  if (url.startsWith('data:image/svg+xml')) {
    const decoded = decodeSvgDataUrl(url);
    if (decoded) {
      rawSvgCache.set(url, decoded);
      return decoded;
    }
    return null;
  }

  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const text = await res.text();
    if (!text.includes('<svg')) return null;
    rawSvgCache.set(url, text);
    return text;
  } catch {
    return null;
  }
}

export function getCachedSvgMarkupSync(url?: string): string | null {
  if (!url) return null;
  const cached = rawSvgCache.get(url);
  if (cached !== undefined) return cached;
  if (url.startsWith('data:image/svg+xml')) {
    const decoded = decodeSvgDataUrl(url);
    if (decoded) {
      rawSvgCache.set(url, decoded);
      return decoded;
    }
  }
  return null;
}

/**
 * Extracts up to `maxGroups` clustered editable color groups from vector SVG markup.
 * Returns empty array for raster-wrapped SVGs (SVGs with <image> and no vector paths).
 */
export function extractSvgColorGroups(
  svgMarkup: string,
  maxGroups = 6
): SvgColorGroup[] {
  const cacheKey = `${svgMarkup.length}:${svgMarkup.slice(0, 120)}:${maxGroups}`;
  const cached = colorGroupsCache.get(cacheKey);
  if (cached) return cached;

  // Skip raster-wrapped SVGs that contain <image> and no <path>/<rect>/<circle>/<polygon>
  if (
    /<image\b/i.test(svgMarkup) &&
    !/<(?:path|rect|circle|ellipse|polygon|polyline)\b/i.test(svgMarkup)
  ) {
    colorGroupsCache.set(cacheKey, []);
    return [];
  }

  const freq = new Map<string, number>();
  const colorAttrRegex = /\b(?:fill|stroke)\s*=\s*["'](#[0-9a-fA-F]{3,6})["']/g;
  let match: RegExpExecArray | null;
  while ((match = colorAttrRegex.exec(svgMarkup)) !== null) {
    const hex = normalizeHex(match[1]);
    if (hex) {
      freq.set(hex, (freq.get(hex) ?? 0) + 1);
    }
  }

  // Also check inline style fill:/stroke:
  const styleColorRegex = /\b(?:fill|stroke)\s*:\s*(#[0-9a-fA-F]{3,6})\b/g;
  while ((match = styleColorRegex.exec(svgMarkup)) !== null) {
    const hex = normalizeHex(match[1]);
    if (hex) {
      freq.set(hex, (freq.get(hex) ?? 0) + 1);
    }
  }

  if (freq.size === 0) {
    colorGroupsCache.set(cacheKey, []);
    return [];
  }

  // Sort unique colors by frequency descending
  const sorted = [...freq.entries()].sort((a, b) => b[1] - a[1]);

  // Cluster perceptually close shades (distance <= 48) into clean editable groups
  const groups: SvgColorGroup[] = [];
  for (const [hex, count] of sorted) {
    const rgb = hexToRgb(hex);
    let targetGroup: SvgColorGroup | null = null;
    let bestDist = Infinity;
    for (const g of groups) {
      const d = rgbDist(rgb, hexToRgb(g.representativeHex));
      if (d <= 48 && d < bestDist) {
        bestDist = d;
        targetGroup = g;
      }
    }
    if (targetGroup) {
      targetGroup.memberHexes.push(hex);
      targetGroup.count += count;
    } else if (groups.length < maxGroups) {
      groups.push({
        id: hex,
        representativeHex: hex,
        memberHexes: [hex],
        count,
      });
    } else {
      // Assign remaining minor shades to nearest existing group so they recolor smoothly too
      let nearest = groups[0];
      let minD = Infinity;
      for (const g of groups) {
        const d = rgbDist(rgb, hexToRgb(g.representativeHex));
        if (d < minD) {
          minD = d;
          nearest = g;
        }
      }
      nearest.memberHexes.push(hex);
      nearest.count += count;
    }
  }

  colorGroupsCache.set(cacheKey, groups);
  return groups;
}

/**
 * Recolors vector SVG markup using `overrides` (representativeHex -> targetHex),
 * preserving relative highlights and shadows within each color cluster.
 */
export function recolorSvgMarkupToDataUrl(
  svgMarkup: string,
  overrides: Record<string, string>
): string {
  const overrideEntries = Object.entries(overrides).filter(
    ([k, v]) => Boolean(normalizeHex(k)) && Boolean(normalizeHex(v))
  );
  if (overrideEntries.length === 0) {
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`;
  }

  const groups = extractSvgColorGroups(svgMarkup);
  const hexReplacementMap = new Map<string, string>();

  for (const group of groups) {
    const targetRaw = overrides[group.id] || overrides[group.representativeHex];
    const targetHex = targetRaw ? normalizeHex(targetRaw) : null;
    if (!targetHex || targetHex === group.representativeHex) continue;

    const [, baseS, baseL] = rgbToHsl(...hexToRgb(group.representativeHex));
    const [targetH, targetS, targetL] = rgbToHsl(...hexToRgb(targetHex));

    for (const memberHex of group.memberHexes) {
      if (memberHex === group.representativeHex) {
        hexReplacementMap.set(memberHex, targetHex);
        continue;
      }
      const [, memS, memL] = rgbToHsl(...hexToRgb(memberHex));
      // Preserve relative lightness & subtle saturation variance for natural shading
      const deltaL = memL - baseL;
      const nextL = Math.max(0.05, Math.min(0.96, targetL + deltaL * 0.85));
      const satRatio = baseS > 0.05 ? Math.min(1.25, Math.max(0.5, memS / baseS)) : 1;
      const nextS = Math.max(0, Math.min(1, targetS * satRatio));
      const [r, g, b] = hslToRgb(targetH, nextS, nextL);
      hexReplacementMap.set(memberHex, rgbToHex(r, g, b));
    }
  }

  if (hexReplacementMap.size === 0) {
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgMarkup)}`;
  }

  const replaced = svgMarkup.replace(
    /(#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3}))\b/g,
    (full) => {
      const norm = normalizeHex(full);
      return (norm && hexReplacementMap.get(norm)) || full;
    }
  );

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(replaced)}`;
}

export async function resolveRecoloredSvgDataUrl(
  url: string,
  overrides?: Record<string, string>
): Promise<string> {
  if (!overrides || Object.keys(overrides).length === 0 || !isEditableSvgUrl(url)) {
    return url;
  }
  const cacheKey = `${url}::${JSON.stringify(overrides)}`;
  const cached = recoloredUrlCache.get(cacheKey);
  if (cached) return cached;

  const markup = await loadSvgMarkupCached(url);
  if (!markup) return url;

  const dataUrl = recolorSvgMarkupToDataUrl(markup, overrides);
  recoloredUrlCache.set(cacheKey, dataUrl);
  return dataUrl;
}
