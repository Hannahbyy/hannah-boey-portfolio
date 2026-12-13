export interface TokenLogit {
  token: string;
  logit: number;
}

export interface SampledTokenProbability {
  token: string;
  logit: number;
  probability: number;
  keptInTopK: boolean;
}

export function computeSoftmaxProbabilities(
  logits: readonly TokenLogit[],
  temperature: number,
  topK: number
): SampledTokenProbability[] {
  if (logits.length === 0) return [];
  const safeTemp = Math.max(0.05, Math.min(5.0, temperature));
  const safeK = Math.max(1, Math.min(logits.length, Math.floor(topK)));

  const sorted = [...logits].sort((a, b) => b.logit - a.logit);
  const topSubset = sorted.slice(0, safeK);
  const maxLogit = topSubset[0].logit;

  const exps = topSubset.map((item) => Math.exp((item.logit - maxLogit) / safeTemp));
  const sumExps = exps.reduce((acc, v) => acc + v, 0);

  return sorted.map((item, idx) => {
    if (idx >= safeK) {
      return {
        token: item.token,
        logit: item.logit,
        probability: 0,
        keptInTopK: false,
      };
    }
    return {
      token: item.token,
      logit: item.logit,
      probability: sumExps > 0 ? exps[idx] / sumExps : 0,
      keptInTopK: true,
    };
  });
}

export interface CorpusChunk {
  id: string;
  title: string;
  source: string;
  text: string;
}

export interface RetrievalMatch {
  chunk: CorpusChunk;
  score: number;
  matchedTerms: string[];
}

export function tokenizeText(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((token) => token.length > 1);
}

export function rankSemanticChunks(
  query: string,
  chunks: readonly CorpusChunk[]
): RetrievalMatch[] {
  const queryTokens = tokenizeText(query);
  if (queryTokens.length === 0) {
    return chunks.map((chunk) => ({ chunk, score: 0, matchedTerms: [] }));
  }

  const docCount = chunks.length;
  const docTokenLists = chunks.map((c) => tokenizeText(`${c.title} ${c.text}`));

  const df = new Map<string, number>();
  for (const tokens of docTokenLists) {
    const unique = new Set(tokens);
    for (const tok of unique) {
      df.set(tok, (df.get(tok) ?? 0) + 1);
    }
  }

  const idf = (term: string) => Math.log((docCount + 1) / ((df.get(term) ?? 0) + 1)) + 1;

  const queryVec = new Map<string, number>();
  for (const tok of queryTokens) {
    queryVec.set(tok, (queryVec.get(tok) ?? 0) + idf(tok));
  }
  const queryNorm = Math.sqrt(
    Array.from(queryVec.values()).reduce((sum, val) => sum + val * val, 0)
  );

  const results: RetrievalMatch[] = chunks.map((chunk, idx) => {
    const docTokens = docTokenLists[idx];
    const tf = new Map<string, number>();
    for (const tok of docTokens) {
      tf.set(tok, (tf.get(tok) ?? 0) + 1);
    }

    let dot = 0;
    let docNormSq = 0;
    const matchedTerms: string[] = [];

    for (const [term, count] of tf.entries()) {
      const weight = (1 + Math.log(count)) * idf(term);
      docNormSq += weight * weight;
      const qWeight = queryVec.get(term);
      if (qWeight !== undefined) {
        dot += weight * qWeight;
        matchedTerms.push(term);
      }
    }

    const docNorm = Math.sqrt(docNormSq);
    const score = queryNorm > 0 && docNorm > 0 ? dot / (queryNorm * docNorm) : 0;

    return {
      chunk,
      score: Math.min(1, Math.max(0, score)),
      matchedTerms: matchedTerms.sort(),
    };
  });

  return results.sort((a, b) => b.score - a.score);
}

export interface AnomalyPoint {
  index: number;
  value: number;
  rollingMean: number;
  zScore: number;
  isAnomaly: boolean;
}

export function detectRollingZScoreAnomalies(
  series: readonly number[],
  windowSize: number,
  thresholdSigma: number
): AnomalyPoint[] {
  const safeWindow = Math.max(3, Math.min(30, Math.floor(windowSize)));
  const safeThreshold = Math.max(0.5, thresholdSigma);

  return series.map((value, idx) => {
    const start = Math.max(0, idx - safeWindow);
    const windowSlice = series.slice(start, idx);

    if (windowSlice.length < 3) {
      return {
        index: idx,
        value,
        rollingMean: value,
        zScore: 0,
        isAnomaly: false,
      };
    }

    const mean = windowSlice.reduce((s, v) => s + v, 0) / windowSlice.length;
    const variance =
      windowSlice.reduce((s, v) => s + (v - mean) * (v - mean), 0) / windowSlice.length;
    const stdDev = Math.max(0.001, Math.sqrt(variance));
    const zScore = Math.abs(value - mean) / stdDev;

    return {
      index: idx,
      value,
      rollingMean: mean,
      zScore,
      isAnomaly: zScore >= safeThreshold,
    };
  });
}
