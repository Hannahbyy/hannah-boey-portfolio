import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { rankSemanticChunks, type CorpusChunk } from '../../utils/mlMath.ts';

const KNOWLEDGE_BASE: readonly CorpusChunk[] = [
  {
    id: 'rrf-fusion',
    title: 'Reciprocal Rank Fusion for Hybrid Search',
    source: 'Retrieval Architecture · Sec 2.1',
    text: 'Combining BM25 lexical matching with normalized dense cosine embeddings stabilizes recall on out-of-domain acronyms and product identifiers.',
  },
  {
    id: 'int8-quant',
    title: 'Quantization-Aware Vision Encoders',
    source: 'Edge Metrology · Sec 3.4',
    text: 'INT8 symmetric channel quantization reduces memory bandwidth by 3.8x on edge NPUs while preserving sub-pixel defect localization accuracy.',
  },
  {
    id: 'citation-grounding',
    title: 'Deterministic Citation Verification',
    source: 'Grounding Protocol · Sec 4.2',
    text: 'Every generated claim is mapped back to exact chunk spans using cosine overlap thresholds before surfacing citations to the end user.',
  },
  {
    id: 'welford-drift',
    title: 'Online Welford Variance for Drift Detection',
    source: 'Telemetry Streams · Sec 1.8',
    text: 'Maintaining sliding window variance in O(1) per sample allows streaming anomaly detection without retaining unbounded sensor buffers.',
  },
];

const QUICK_QUERIES = [
  'hybrid lexical embeddings recall',
  'INT8 quantization edge memory',
  'streaming variance anomaly drift',
] as const;

export function SemanticRagDemo() {
  const [query, setQuery] = useState('hybrid lexical embeddings recall');

  const ranked = useMemo(() => rankSemanticChunks(query, KNOWLEDGE_BASE), [query]);

  return (
    <div className="space-y-4 rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-900/60">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor="rag-demo-query"
          className="flex items-center gap-2 text-xs font-medium text-zinc-600 dark:text-zinc-300"
        >
          <Search className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
          <span>Live Hybrid Vector &amp; Lexical Retrieval</span>
        </label>
        <span className="font-mono tabular-nums text-xs text-zinc-500 dark:text-zinc-400">
          {KNOWLEDGE_BASE.length} indexed chunks
        </span>
      </div>

      <div className="space-y-2">
        <input
          id="rag-demo-query"
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search technical corpus..."
          className="w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
        />
        <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
          <span>Sample queries:</span>
          {QUICK_QUERIES.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => setQuery(sample)}
              className="underline decoration-zinc-300 underline-offset-4 transition-colors hover:text-blue-600 dark:decoration-zinc-700 dark:hover:text-blue-400"
            >
              {sample}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2.5" data-testid="rag-results-list">
        {ranked.map((item) => {
          const pct = Math.round(item.score * 100);
          return (
            <div
              key={item.chunk.id}
              className="rounded-lg border border-zinc-200 bg-white p-3.5 dark:border-zinc-800 dark:bg-zinc-950"
            >
              <div className="mb-1 flex items-center justify-between gap-3">
                <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  {item.chunk.title}
                </h4>
                <span className="font-mono tabular-nums text-xs font-medium text-blue-600 dark:text-blue-400">
                  {item.score.toFixed(3)} sim
                </span>
              </div>
              <p className="mb-2 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
                {item.chunk.text}
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                <span>
                  {item.chunk.source}
                  {item.matchedTerms.length > 0
                    ? ` · Matched: ${item.matchedTerms.join(', ')}`
                    : ''}
                </span>
                <div className="h-1.5 w-24 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                  <div
                    className="h-full bg-blue-600 transition-all duration-150 dark:bg-blue-500"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
