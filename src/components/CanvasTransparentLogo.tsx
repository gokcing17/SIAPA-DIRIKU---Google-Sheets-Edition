import React, { useEffect, useState } from 'react';
import { removeOuterWhiteBackgroundOnCanvas } from '../types';

const processedLogoCache = new Map<string, string>();
const pendingLogoPromises = new Map<string, Promise<string>>();

function processLogoWithCanvasFloodFill(src: string, maxDimension = 560): Promise<string> {
  const cached = processedLogoCache.get(src);
  if (cached) return Promise.resolve(cached);

  const existingPromise = pendingLogoPromises.get(src);
  if (existingPromise) return existingPromise;

  const promise = new Promise<string>((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx || img.width <= 0 || img.height <= 0) {
          resolve(src);
          return;
        }

        const scale = Math.min(maxDimension / img.width, maxDimension / img.height, 1);
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));

        canvas.width = w;
        canvas.height = h;
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);

        // Flood-fill from all 4 outer corners/edges so outer white pixels (R>=240, G>=240, B>=240)
        // become transparent (alpha = 0) while preserving white inside the magnifying glass & text
        removeOuterWhiteBackgroundOnCanvas(ctx, w, h);

        const transparentPngDataUrl = canvas.toDataURL('image/png');
        processedLogoCache.set(src, transparentPngDataUrl);
        resolve(transparentPngDataUrl);
      } catch {
        resolve(src);
      } finally {
        pendingLogoPromises.delete(src);
      }
    };
    img.onerror = () => {
      pendingLogoPromises.delete(src);
      resolve(src);
    };
    img.src = src;
  });

  pendingLogoPromises.set(src, promise);
  return promise;
}

export interface CanvasTransparentLogoProps
  extends Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src'> {
  src?: string;
}

/**
 * Renders `/logo-siapa-diriku.png` (or any logo image) with outer white background
 * automatically removed via HTML5 <canvas> flood-fill from all 4 corners.
 */
export function CanvasTransparentLogo({
  src = '/logo-siapa-diriku.png',
  alt = 'Logo SIAPA DIRIKU?',
  style,
  className,
  ...rest
}: CanvasTransparentLogoProps) {
  const [resolvedSrc, setResolvedSrc] = useState<string>(() => processedLogoCache.get(src) || src);

  useEffect(() => {
    let cancelled = false;
    const cached = processedLogoCache.get(src);
    if (cached) {
      setResolvedSrc(cached);
      return;
    }
    processLogoWithCanvasFloodFill(src).then((dataUrl) => {
      if (!cancelled) {
        setResolvedSrc(dataUrl);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [src]);

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      className={className}
      style={style}
      {...rest}
    />
  );
}
