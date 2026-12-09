/**
 * Shared singleton Three.js GLB renderer for Banimora Stage, Library Thumbnails, and MP4 Export.
 *
 * Uses ONE offscreen transparent WebGLRenderer so we never hit browser WebGL context limits,
 * caches loaded & auto-normalized GLB models in memory, and blits crisp anti-aliased frames
 * onto any 2D Canvas (stage component or ExportModal video frame).
 */

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { Model3DConfig } from '../types/studio';

interface SharedThreeState {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  pivot: THREE.Group;
}

let sharedState: SharedThreeState | null = null;
const modelCache = new Map<string, Promise<THREE.Group | null>>();
const loader = new GLTFLoader();

function getSharedThree(): SharedThreeState | null {
  if (typeof document === 'undefined') return null;
  if (sharedState) return sharedState;

  try {
    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    const scene = new THREE.Scene();

    // Clean 3-point studio lighting so any GLB looks bright & dimensional
    const hemi = new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 1.35);
    hemi.position.set(0, 4, 0);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.65);
    keyLight.position.set(3.5, 5, 4.5);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xe0f2fe, 0.75);
    fillLight.position.set(-4, 2, 3);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xfff7ed, 0.65);
    rimLight.position.set(0, 3, -5);
    scene.add(rimLight);

    const camera = new THREE.PerspectiveCamera(34, 1, 0.05, 50);
    camera.position.set(0, 0.15, 3.2);
    camera.lookAt(0, 0, 0);

    const pivot = new THREE.Group();
    scene.add(pivot);

    sharedState = { renderer, scene, camera, pivot };
    return sharedState;
  } catch {
    return null;
  }
}

/**
 * Loads a .glb model once, centers it at origin, and scales it to fit cleanly inside a unit sphere.
 */
export function loadNormalizedGlbModel(modelUrl: string): Promise<THREE.Group | null> {
  const existing = modelCache.get(modelUrl);
  if (existing) return existing;

  const promise = new Promise<THREE.Group | null>((resolve) => {
    loader.load(
      modelUrl,
      (gltf) => {
        const root = gltf.scene || gltf.scenes?.[0];
        if (!root) {
          resolve(null);
          return;
        }

        const wrapper = new THREE.Group();
        wrapper.add(root);

        // Compute bounding box and normalize scale & center
        const box = new THREE.Box3().setFromObject(root);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        const maxDim = Math.max(size.x, size.y, size.z, 0.0001);
        const targetScale = 1.65 / maxDim;
        root.scale.setScalar(targetScale);
        root.position.set(
          -center.x * targetScale,
          -center.y * targetScale,
          -center.z * targetScale
        );

        resolve(wrapper);
      },
      undefined,
      () => {
        resolve(null);
      }
    );
  });

  modelCache.set(modelUrl, promise);
  return promise;
}

/**
 * Renders the given 3D model at exact pose & time onto a target 2D CanvasRenderingContext2D.
 */
export async function renderModel3DToContext(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  config: Model3DConfig,
  animTimeSec = 0
): Promise<boolean> {
  const state = getSharedThree();
  if (!state) return false;

  const model = await loadNormalizedGlbModel(config.modelUrl);
  if (!model) return false;

  const renderW = Math.max(32, Math.min(1024, Math.round(width)));
  const renderH = Math.max(32, Math.min(1024, Math.round(height)));

  if (
    state.renderer.domElement.width !== renderW ||
    state.renderer.domElement.height !== renderH
  ) {
    state.renderer.setSize(renderW, renderH, false);
  }

  state.camera.aspect = renderW / renderH;
  const zoom = Math.max(0.4, Math.min(2.5, config.zoom ?? 1));
  state.camera.position.set(0, 0.12, 3.2 / zoom);
  state.camera.lookAt(0, 0, 0);
  state.camera.updateProjectionMatrix();

  // Swap model into pivot cleanly
  while (state.pivot.children.length > 0) {
    state.pivot.remove(state.pivot.children[0]);
  }
  state.pivot.add(model);

  const degToRad = Math.PI / 180;
  const spinDeg = (config.autoSpinSpeed ?? 0) * Math.max(0, animTimeSec);
  const rotX = (config.rotX ?? 15) * degToRad;
  const rotY = ((config.rotY ?? -35) + spinDeg) * degToRad;
  const rotZ = (config.rotZ ?? 0) * degToRad;

  state.pivot.rotation.set(rotX, rotY, rotZ, 'YXZ');
  state.renderer.render(state.scene, state.camera);

  ctx.clearRect(0, 0, width, height);
  ctx.drawImage(state.renderer.domElement, 0, 0, width, height);
  return true;
}

/**
 * Renders a 3D model frame into an offscreen HTMLCanvasElement (ideal for synchronous Canvas 2D drawImage in MP4 export).
 */
export async function renderModel3DToOffscreenCanvas(
  config: Model3DConfig,
  width: number,
  height: number,
  animTimeSec = 0
): Promise<HTMLCanvasElement | null> {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(32, Math.min(1024, Math.round(width)));
  canvas.height = Math.max(32, Math.min(1024, Math.round(height)));
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const ok = await renderModel3DToContext(ctx, canvas.width, canvas.height, config, animTimeSec);
  return ok ? canvas : null;
}
