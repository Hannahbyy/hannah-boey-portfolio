import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeSoftmaxProbabilities,
  detectRollingZScoreAnomalies,
  rankSemanticChunks,
  type CorpusChunk,
} from './mlMath.ts';

test('computeSoftmaxProbabilities normalizes probabilities to 1.0 and respects topK', () => {
  const logits = [
    { token: 'attention', logit: 5.2 },
    { token: 'matrix', logit: 4.1 },
    { token: 'vector', logit: 3.3 },
    { token: 'noise', logit: 0.4 },
  ];

  const probs = computeSoftmaxProbabilities(logits, 1.0, 2);
  assert.equal(probs.length, 4);
  assert.equal(probs[0].keptInTopK, true);
  assert.equal(probs[1].keptInTopK, true);
  assert.equal(probs[2].keptInTopK, false);
  assert.equal(probs[2].probability, 0);

  const total = probs.reduce((sum, p) => sum + p.probability, 0);
  assert.ok(Math.abs(total - 1.0) < 1e-6);
});

test('computeSoftmaxProbabilities sharpens distribution at low temperature', () => {
  const logits = [
    { token: 'a', logit: 3.0 },
    { token: 'b', logit: 2.0 },
  ];

  const cool = computeSoftmaxProbabilities(logits, 0.2, 2);
  const warm = computeSoftmaxProbabilities(logits, 1.8, 2);
  assert.ok(cool[0].probability > warm[0].probability);
});

test('rankSemanticChunks scores relevant retrieval chunks highest', () => {
  const chunks: CorpusChunk[] = [
    {
      id: 'c1',
      title: 'Sparse Vector Quantization',
      source: 'Paper Sec 2',
      text: 'Quantized embeddings reduce memory footprint during hybrid retrieval.',
    },
    {
      id: 'c2',
      title: 'Convolutional Edge Kernels',
      source: 'Paper Sec 4',
      text: 'Sobel horizontal and vertical gradient kernels highlight spatial edges.',
    },
  ];

  const ranked = rankSemanticChunks('hybrid quantized embeddings retrieval', chunks);
  assert.equal(ranked[0].chunk.id, 'c1');
  assert.ok(ranked[0].score > ranked[1].score);
  assert.ok(ranked[0].matchedTerms.includes('retrieval'));
});

test('detectRollingZScoreAnomalies flags sudden spike over threshold', () => {
  const baseline = [10, 10.2, 9.9, 10.1, 10.0, 9.8, 10.1, 24.5, 10.0];
  const points = detectRollingZScoreAnomalies(baseline, 5, 2.5);

  assert.equal(points[7].isAnomaly, true);
  assert.ok(points[7].zScore > 2.5);
  assert.equal(points[5].isAnomaly, false);
});
