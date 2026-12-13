import { useMemo, useState } from 'react';
import { RotateCcw, Sparkles } from 'lucide-react';
import { computeSoftmaxProbabilities, type TokenLogit } from '../../utils/mlMath.ts';

interface PromptScenario {
  id: string;
  label: string;
  prefix: string;
  logits: TokenLogit[];
}

const SCENARIOS: readonly PromptScenario[] = [
  {
    id: 'attention',
    label: 'Transformer Attention',
    prefix: 'Scaled dot-product attention normalizes query-key products by',
    logits: [
      { token: 'sqrt(d_k)', logit: 6.1 },
      { token: 'dimension', logit: 4.9 },
      { token: 'softmax', logit: 4.3 },
      { token: 'variance', logit: 3.4 },
      { token: 'layer', logit: 2.1 },
      { token: 'dropout', logit: 1.4 },
    ],
  },
  {
    id: 'quantization',
    label: 'Model Compression',
    prefix: 'Quantizing transformer weights to INT4 requires calibrating',
    logits: [
      { token: 'activation', logit: 5.8 },
      { token: 'outlier', logit: 5.3 },
      { token: 'group', logit: 4.5 },
      { token: 'scale', logit: 3.8 },
      { token: 'residual', logit: 2.6 },
      { token: 'bias', logit: 1.5 },
    ],
  },
];

export function TokenSamplingDemo() {
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [temperature, setTemperature] = useState(0.8);
  const [topK, setTopK] = useState(4);
  const [sampledHistory, setSampledHistory] = useState<string[]>([]);

  const scenario = SCENARIOS[scenarioIdx];

  const distribution = useMemo(
    () => computeSoftmaxProbabilities(scenario.logits, temperature, topK),
    [scenario.logits, temperature, topK]
  );

  function handleSampleToken() {
    const r = Math.random();
    let cumulative = 0;
    for (const item of distribution) {
      if (!item.keptInTopK) continue;
      cumulative += item.probability;
      if (r <= cumulative) {
        setSampledHistory((prev) => [...prev.slice(-7), item.token]);
        return;
      }
    }
    if (distribution[0]) {
      setSampledHistory((prev) => [...prev.slice(-7), distribution[0].token]);
    }
  }

  return (
    <div className="space-y-4 rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-900/60">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-medium text-zinc-600 dark:text-zinc-300">
          <Sparkles className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
          <span>Softmax Temperature &amp; Top-K Sampler</span>
        </div>
        <select
          aria-label="Prompt context"
          value={scenarioIdx}
          onChange={(e) => {
            setScenarioIdx(Number(e.target.value));
            setSampledHistory([]);
          }}
          className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs text-zinc-900 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
        >
          {SCENARIOS.map((s, idx) => (
            <option key={s.id} value={idx}>
              {s.label}
            </option>
          ))}
        </select>
      </div>

      <div className="rounded-lg border border-zinc-200 bg-white p-3.5 text-sm leading-relaxed text-zinc-800 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-200">
        <span>{scenario.prefix} </span>
        {sampledHistory.map((tok, i) => (
          <span
            key={`${tok}-${i}`}
            className="mx-0.5 inline-block rounded bg-blue-600/10 px-1.5 py-0.5 font-mono text-xs text-blue-700 dark:bg-blue-500/20 dark:text-blue-300"
          >
            {tok}
          </span>
        ))}
        <span className="inline-block h-4 w-1.5 translate-y-0.5 bg-blue-600 dark:bg-blue-400" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <div className="mb-1 flex justify-between text-xs">
            <label
              htmlFor="temp-slider"
              className="font-medium text-zinc-600 dark:text-zinc-400"
            >
              Temperature (T)
            </label>
            <span className="font-mono tabular-nums text-zinc-900 dark:text-zinc-100">
              {temperature.toFixed(2)}
            </span>
          </div>
          <input
            id="temp-slider"
            type="range"
            min={0.1}
            max={2.0}
            step={0.05}
            value={temperature}
            onChange={(e) => setTemperature(Number(e.target.value))}
            className="w-full accent-blue-600"
          />
        </div>

        <div>
          <div className="mb-1 flex justify-between text-xs">
            <label
              htmlFor="topk-slider"
              className="font-medium text-zinc-600 dark:text-zinc-400"
            >
              Top-K Cutoff
            </label>
            <span className="font-mono tabular-nums text-zinc-900 dark:text-zinc-100">
              k = {topK}
            </span>
          </div>
          <input
            id="topk-slider"
            type="range"
            min={1}
            max={scenario.logits.length}
            step={1}
            value={topK}
            onChange={(e) => setTopK(Number(e.target.value))}
            className="w-full accent-blue-600"
          />
        </div>
      </div>

      <div className="space-y-2">
        {distribution.map((row) => (
          <div
            key={row.token}
            className={`grid grid-cols-[100px_1fr_56px] items-center gap-3 text-xs ${
              row.keptInTopK ? 'opacity-100' : 'opacity-40'
            }`}
          >
            <span className="truncate font-mono text-zinc-800 dark:text-zinc-200">
              {row.token}
            </span>
            <div className="h-2 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
              <div
                className="h-full bg-blue-600 transition-all duration-150 dark:bg-blue-500"
                style={{ width: `${Math.round(row.probability * 100)}%` }}
              />
            </div>
            <span className="text-right font-mono tabular-nums text-zinc-700 dark:text-zinc-300">
              {(row.probability * 100).toFixed(1)}%
            </span>
          </div>
        ))}
      </div>

      <div className="flex items-center gap-2 pt-1">
        <button
          type="button"
          onClick={handleSampleToken}
          className="rounded-lg bg-zinc-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 whitespace-nowrap shrink-0"
        >
          Sample Next Token
        </button>
        <button
          type="button"
          onClick={() => setSampledHistory([])}
          className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 px-3 py-2 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800 whitespace-nowrap shrink-0"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset
        </button>
      </div>
    </div>
  );
}
