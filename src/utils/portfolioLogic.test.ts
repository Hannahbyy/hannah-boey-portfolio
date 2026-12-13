import test from 'node:test';
import assert from 'node:assert/strict';
import {
  filterAndSortProjects,
  slugifyProjectId,
  validateProjectDraft,
} from './portfolioLogic.ts';
import type { PortfolioProject, ProjectDraftInput } from '../shared/portfolioTypes.ts';

const sampleProjects: PortfolioProject[] = [
  {
    id: 'p1',
    title: 'Edge Vision Inspector',
    subtitle: 'Real-time spatial inspection',
    category: 'Computer Vision',
    year: '2025',
    featured: false,
    status: 'published',
    coverImage: '/src/assets/images/test.jpg',
    summary: 'Lightweight edge vision pipeline for industrial metrology.',
    architectureNotes: 'Notes',
    techStack: ['PyTorch', 'ONNX'],
    metrics: [{ label: 'Latency', value: '11ms' }],
    demoType: 'vision-classifier',
    liveDemoUrl: '',
    repoUrl: '',
    paperUrl: '',
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-02-01T00:00:00Z',
  },
  {
    id: 'p2',
    title: 'Hybrid RAG Engine',
    subtitle: 'Dense + lexical retrieval',
    category: 'NLP & LLMs',
    year: '2026',
    featured: true,
    status: 'published',
    coverImage: '/src/assets/images/test2.jpg',
    summary: 'Sub-20ms semantic retrieval pipeline for technical corpora.',
    architectureNotes: 'Notes',
    techStack: ['Python', 'FAISS', 'Rust'],
    metrics: [{ label: 'Recall@10', value: '96.4%' }],
    demoType: 'semantic-rag',
    liveDemoUrl: '',
    repoUrl: '',
    paperUrl: '',
    createdAt: '2026-01-01T00:00:00Z',
    updatedAt: '2026-03-01T00:00:00Z',
  },
  {
    id: 'p3',
    title: 'Unpublished Draft',
    subtitle: 'Work in progress',
    category: 'NLP & LLMs',
    year: '2026',
    featured: false,
    status: 'draft',
    coverImage: '',
    summary: 'Draft summary with enough characters for testing.',
    architectureNotes: '',
    techStack: ['JAX'],
    metrics: [],
    demoType: 'none',
    liveDemoUrl: '',
    repoUrl: '',
    paperUrl: '',
    createdAt: '2026-02-01T00:00:00Z',
    updatedAt: '2026-02-01T00:00:00Z',
  },
];

test('filterAndSortProjects excludes drafts by default and orders featured first', () => {
  const result = filterAndSortProjects(sampleProjects, {
    category: 'All',
    searchQuery: '',
  });
  assert.equal(result.length, 2);
  assert.equal(result[0].id, 'p2');
  assert.equal(result[1].id, 'p1');
});

test('filterAndSortProjects includes drafts when requested and filters by search', () => {
  const result = filterAndSortProjects(sampleProjects, {
    category: 'NLP & LLMs',
    searchQuery: 'draft',
    includeDrafts: true,
  });
  assert.equal(result.length, 1);
  assert.equal(result[0].id, 'p3');
});

test('validateProjectDraft rejects invalid fields and accepts valid draft', () => {
  const invalidDraft: ProjectDraftInput = {
    title: 'A',
    subtitle: 'No',
    category: 'Computer Vision',
    year: '26',
    featured: false,
    status: 'published',
    coverImage: 'not-a-url',
    summary: 'Too short',
    architectureNotes: '',
    techStack: [],
    metrics: [],
    demoType: 'iframe-embed',
    liveDemoUrl: '',
    repoUrl: '',
    paperUrl: '',
  };

  const invalidRes = validateProjectDraft(invalidDraft);
  assert.equal(invalidRes.valid, false);
  assert.ok(invalidRes.errors.title);
  assert.ok(invalidRes.errors.year);
  assert.ok(invalidRes.errors.techStack);
  assert.ok(invalidRes.errors.liveDemoUrl);

  const validDraft: ProjectDraftInput = {
    ...invalidDraft,
    title: 'Neural Optical Metrology',
    subtitle: 'High-precision surface defect segmentation',
    year: '2026',
    coverImage: '/src/assets/images/demo.jpg',
    summary: 'End-to-end segmentation model trained on synthetic optical illumination.',
    techStack: ['PyTorch', 'TensorRT'],
    demoType: 'vision-classifier',
    liveDemoUrl: 'https://example.com/demo',
  };

  const validRes = validateProjectDraft(validDraft);
  assert.equal(validRes.valid, true);
  assert.deepEqual(validRes.errors, {});
});

test('slugifyProjectId generates clean URL-safe identifiers', () => {
  assert.equal(slugifyProjectId('Vision Transformer v2 (Edge)'), 'vision-transformer-v2-edge');
});
