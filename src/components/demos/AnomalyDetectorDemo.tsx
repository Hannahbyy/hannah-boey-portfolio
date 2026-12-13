import { useMemo, useState } from 'react';
import { Activity, AlertTriangle, RotateCcw } from 'lucide-react';
import { detectRollingZScoreAnomalies } from '../../utils/mlMath.ts';

const INITIAL_SERIES = [
  42, 43, 41, 44, 42, 43, 45, 43, 42, 44,
  41, 43, 44, 42, 68, 43, 42, 44, 43, 45,
  44, 42, 43, 41, 44, 43, 72, 44, 43, 42,
];

export function AnomalyDetectorDemo() {
  const [series, setSeries] = useState<number[]>(INITIAL_SERIES);
  const [windowSize, setWindowSize] = useState(8);
  const [threshold, setThreshold] = useState(2.4);

  const analysis = useMemo(
    () => detectRollingZScoreAnomalies(series, windowSize, threshold),
    [series, windowSize, threshold]
  );

  const anomalyCount = analysis.filter((pt) => pt.isAnomaly).length;

  function injectSpike() {
    setSeries((prev) => {
      const next = [...prev.slice(1), Math.round(74 + Math.random() * 14)];
      return next;
    });
  }

  function injectNormal() {
    setSeries((prev) => {
      const next = [...prev.slice(1), Math.round(41 + Math.random() * 4)];
      return next;
    });
  }

  const width = 520;
  const height = 180;
  const minVal = 25;
  const maxVal = 95;

  const toX = (idx: number) => (idx / Math.max(1, analysis.length - 1)) * (width - 24) + 12;
  const toY = (val: number) =>
    height - 16 - ((Math.min(maxVal, Math.max(minVal, val)) - minVal) / (maxVal - minVal)) * (height - 32);

  const signalPath = analysis
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(pt.value).toFixed(1)}`)
    .join(' ');

  const meanPath = analysis
    .map(
      (pt, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(pt.rollingMean).toFixed(1)}`
    )
    .join(' ');

  return (
    <div className="space-y-4 rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-900/60">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-medium text-zinc-600 dark:text-zinc-300">
          <Activity className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
          <span>Streaming Telemetry Z-Score Monitor</span>
        </div>
        <span className="font-mono tabular-nums text-xs font-medium text-zinc-700 dark:text-zinc-300">
          {anomalyCount} {anomalyCount === 1 ? 'anomaly' : 'anomalies'} flagged
        </span>
      </div>

      <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white p-2 dark:border-zinc-800 dark:bg-zinc-950">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full"
          role="img"
          aria-label="Time series anomaly chart"
        >
          <path
            d={meanPath}
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeDasharray="4 4"
            className="text-zinc-400 dark:text-zinc-600"
          />
          <path
            d={signalPath}
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            className="text-blue-600 dark:text-blue-400"
          />
          {analysis.map((pt, idx) =>
            pt.isAnomaly ? (
              <circle
                key={idx}
                cx={toX(idx)}
                cy={toY(pt.value)}
                r={4.5}
                className="fill-rose-600 stroke-white dark:fill-rose-500 dark:stroke-zinc-950"
                strokeWidth="1.5"
              />
            ) : null
          )}
        </svg>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <div className="mb-1 flex justify-between text-xs">
            <label htmlFor="window-slider" className="font-medium text-zinc-600 dark:text-zinc-400">
              Rolling Window
            </label>
            <span className="font-mono tabular-nums text-zinc-900 dark:text-zinc-100">
              {windowSize} samples
            </span>
          </div>
          <input
            id="window-slider"
            type="range"
            min={4}
            max={16}
            value={windowSize}
            onChange={(e) => setWindowSize(Number(e.target.value))}
            className="w-full accent-blue-600"
          />
        </div>

        <div>
          <div className="mb-1 flex justify-between text-xs">
            <label htmlFor="sigma-slider" className="font-medium text-zinc-600 dark:text-zinc-400">
              Z-Score Threshold
            </label>
            <span className="font-mono tabular-nums text-zinc-900 dark:text-zinc-100">
              {threshold.toFixed(1)} sigma
            </span>
          </div>
          <input
            id="sigma-slider"
            type="range"
            min={1.2}
            max={4.0}
            step={0.1}
            value={threshold}
            onChange={(e) => setThreshold(Number(e.target.value))}
            className="w-full accent-blue-600"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={injectSpike}
          className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 whitespace-nowrap shrink-0"
        >
          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
          Inject Spike
        </button>
        <button
          type="button"
          onClick={injectNormal}
          className="rounded-lg border border-zinc-300 px-3.5 py-2 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800 whitespace-nowrap shrink-0"
        >
          Step Nominal
        </button>
        <button
          type="button"
          onClick={() => setSeries(INITIAL_SERIES)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 px-3 py-2 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800 whitespace-nowrap shrink-0"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset
        </button>
      </div>
    </div>
  );
}
