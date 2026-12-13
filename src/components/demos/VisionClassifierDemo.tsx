import { useEffect, useRef, useState } from 'react';
import { Eye, SlidersHorizontal } from 'lucide-react';

type FilterMode = 'original' | 'sobel' | 'heatmap';

interface SampleScene {
  id: string;
  label: string;
  src: string;
  predictions: { label: string; confidence: number }[];
}

const SCENES: readonly SampleScene[] = [
  {
    id: 'calibration',
    label: 'Optical Calibration Grid',
    src: '/src/assets/images/project_vision_inspector_1797150032359.jpg',
    predictions: [
      { label: 'Checkerboard Target', confidence: 0.942 },
      { label: 'Anodized Lens Housing', confidence: 0.891 },
      { label: 'Alignment Fiducial', confidence: 0.814 },
    ],
  },
  {
    id: 'refraction',
    label: 'Refractive Glass Stack',
    src: '/src/assets/images/project_semantic_rag_1797150030481.jpg',
    predictions: [
      { label: 'Borosilicate Prism Edge', confidence: 0.917 },
      { label: 'Metric Grid Reference', confidence: 0.858 },
      { label: 'Cobalt Dispersion Plane', confidence: 0.773 },
    ],
  },
  {
    id: 'dials',
    label: 'Precision Micrometer Rings',
    src: '/src/assets/images/project_transformer_lab_1797150030989.jpg',
    predictions: [
      { label: 'Calibrated Vernier Ring', confidence: 0.956 },
      { label: 'Knurled Aluminum Dial', confidence: 0.904 },
      { label: 'Travertine Substrate', confidence: 0.761 },
    ],
  },
];

export function VisionClassifierDemo() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [sceneIdx, setSceneIdx] = useState(0);
  const [mode, setMode] = useState<FilterMode>('sobel');
  const [threshold, setThreshold] = useState(42);
  const [edgeDensity, setEdgeDensity] = useState(0);

  const activeScene = SCENES[sceneIdx];

  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = activeScene.src;

    img.onload = () => {
      if (cancelled) return;
      const width = 480;
      const height = 320;
      canvas.width = width;
      canvas.height = height;
      ctx.drawImage(img, 0, 0, width, height);

      const srcData = ctx.getImageData(0, 0, width, height);
      const pixels = srcData.data;

      if (mode === 'original') {
        setEdgeDensity(18.4);
        return;
      }

      const gray = new Float32Array(width * height);
      for (let i = 0; i < width * height; i += 1) {
        const idx = i * 4;
        gray[i] = 0.299 * pixels[idx] + 0.587 * pixels[idx + 1] + 0.114 * pixels[idx + 2];
      }

      const outData = ctx.createImageData(width, height);
      const out = outData.data;
      let activeEdges = 0;

      for (let y = 1; y < height - 1; y += 1) {
        for (let x = 1; x < width - 1; x += 1) {
          const idx = y * width + x;
          const outIdx = idx * 4;

          if (mode === 'sobel') {
            const gx =
              -gray[(y - 1) * width + (x - 1)] +
              gray[(y - 1) * width + (x + 1)] -
              2 * gray[y * width + (x - 1)] +
              2 * gray[y * width + (x + 1)] -
              gray[(y + 1) * width + (x - 1)] +
              gray[(y + 1) * width + (x + 1)];

            const gy =
              -gray[(y - 1) * width + (x - 1)] -
              2 * gray[(y - 1) * width + x] -
              gray[(y - 1) * width + (x + 1)] +
              gray[(y + 1) * width + (x - 1)] +
              2 * gray[(y + 1) * width + x] +
              gray[(y + 1) * width + (x + 1)];

            const mag = Math.sqrt(gx * gx + gy * gy);
            const active = mag >= threshold;
            if (active) activeEdges += 1;

            const intensity = active ? Math.min(255, mag * 1.15) : 14;
            out[outIdx] = active ? Math.min(255, intensity * 0.28) : 10;
            out[outIdx + 1] = active ? Math.min(255, intensity * 0.62) : 14;
            out[outIdx + 2] = active ? Math.min(255, intensity) : 22;
            out[outIdx + 3] = 255;
          } else {
            const lum = gray[idx] / 255;
            const active = gray[idx] >= threshold * 2;
            if (active) activeEdges += 1;
            out[outIdx] = Math.round(255 * Math.min(1, Math.max(0, 1.5 * lum)));
            out[outIdx + 1] = Math.round(255 * Math.sin(lum * Math.PI));
            out[outIdx + 2] = Math.round(255 * (1 - lum));
            out[outIdx + 3] = 255;
          }
        }
      }

      ctx.putImageData(outData, 0, 0);
      setEdgeDensity(Number(((activeEdges / (width * height)) * 100).toFixed(1)));
    };

    return () => {
      cancelled = true;
    };
  }, [activeScene.src, mode, threshold]);

  return (
    <div className="space-y-4 rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-900/60">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs font-medium text-zinc-600 dark:text-zinc-300">
          <Eye className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
          <span>Interactive Pixel Kernel Inspector</span>
        </div>
        <div className="flex flex-wrap items-center gap-1 rounded-lg bg-zinc-200/70 p-1 dark:bg-zinc-800">
          {(['original', 'sobel', 'heatmap'] as const).map((nextMode) => (
            <button
              key={nextMode}
              type="button"
              onClick={() => setMode(nextMode)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                mode === nextMode
                  ? 'bg-white text-zinc-900 shadow-sm dark:bg-zinc-950 dark:text-zinc-100'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              {nextMode === 'original'
                ? 'Source'
                : nextMode === 'sobel'
                  ? 'Sobel Edges'
                  : 'Luminance Map'}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-[1.4fr_1fr]">
        <div className="overflow-hidden rounded-lg border border-zinc-200 bg-zinc-950 dark:border-zinc-800">
          <canvas
            ref={canvasRef}
            data-testid="vision-demo-canvas"
            className="h-auto w-full block aspect-[3/2] object-cover"
          />
        </div>

        <div className="flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div>
              <label
                htmlFor="vision-scene-select"
                className="mb-1.5 block text-xs font-medium text-zinc-600 dark:text-zinc-400"
              >
                Sample Optical Input
              </label>
              <select
                id="vision-scene-select"
                value={sceneIdx}
                onChange={(e) => setSceneIdx(Number(e.target.value))}
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              >
                {SCENES.map((scene, idx) => (
                  <option key={scene.id} value={idx}>
                    {scene.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-xs">
                <label
                  htmlFor="vision-threshold-slider"
                  className="flex items-center gap-1.5 font-medium text-zinc-600 dark:text-zinc-400"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                  Gradient Threshold
                </label>
                <span className="font-mono tabular-nums text-zinc-900 dark:text-zinc-100">
                  {threshold}
                </span>
              </div>
              <input
                id="vision-threshold-slider"
                type="range"
                min={10}
                max={120}
                value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value))}
                className="w-full accent-blue-600"
              />
            </div>
          </div>

          <div className="space-y-2 border-t border-zinc-200 pt-3 dark:border-zinc-800">
            <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
              <span>Active Feature Density</span>
              <span className="font-mono tabular-nums font-medium text-zinc-900 dark:text-zinc-100">
                {edgeDensity}%
              </span>
            </div>
            {activeScene.predictions.map((pred) => {
              const adjusted = Math.max(
                0.35,
                Math.min(0.99, pred.confidence - (threshold - 42) * 0.0012)
              );
              return (
                <div key={pred.label} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-zinc-700 dark:text-zinc-300">{pred.label}</span>
                    <span className="font-mono tabular-nums text-zinc-900 dark:text-zinc-100">
                      {(adjusted * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                    <div
                      className="h-full bg-blue-600 transition-all duration-150 dark:bg-blue-500"
                      style={{ width: `${Math.round(adjusted * 100)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
