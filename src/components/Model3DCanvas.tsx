import React, { useEffect, useRef } from 'react';
import type { Model3DConfig } from '../types/studio';
import { renderModel3DToContext } from '../utils/model3dRenderer';

interface Model3DCanvasProps {
  config: Model3DConfig;
  animTime?: number;
  width?: number;
  height?: number;
}

export const Model3DCanvas: React.FC<Model3DCanvasProps> = ({
  config,
  animTime = 0,
  width = 360,
  height = 360,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    void renderModel3DToContext(ctx, canvas.width, canvas.height, config, animTime).then(() => {
      if (cancelled) return;
    });

    return () => {
      cancelled = true;
    };
  }, [
    config.modelUrl,
    config.rotX,
    config.rotY,
    config.rotZ,
    config.zoom,
    config.autoSpinSpeed,
    animTime,
  ]);

  return (
    <canvas
      ref={canvasRef}
      width={width}
      height={height}
      className="w-full h-full object-contain pointer-events-none select-none"
    />
  );
};
