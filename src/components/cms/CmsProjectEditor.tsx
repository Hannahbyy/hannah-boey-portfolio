import { useState, type ChangeEvent, type FormEvent } from 'react';
import { ImagePlus, Plus, Trash2, Upload, X } from 'lucide-react';
import {
  DEMO_TYPE_OPTIONS,
  PROJECT_CATEGORIES,
  type PortfolioProject,
  type ProjectDraftInput,
  type ProjectMetric,
} from '../../shared/portfolioTypes.ts';
import { uploadProjectImage } from '../../services/portfolioApi.ts';
import { validateProjectDraft } from '../../utils/portfolioLogic.ts';
import { ResilientImage } from '../ResilientImage.tsx';

interface CmsProjectEditorProps {
  initialProject?: PortfolioProject | null;
  onSave: (draft: ProjectDraftInput, existingId?: string) => Promise<void>;
  onCancel: () => void;
}

const PRESET_COVERS = [
  {
    label: 'Optical Lens',
    url: '/src/assets/images/project_vision_inspector_1797150032359.jpg',
  },
  {
    label: 'Glass Prism',
    url: '/src/assets/images/project_semantic_rag_1797150030481.jpg',
  },
  {
    label: 'Precision Dials',
    url: '/src/assets/images/project_transformer_lab_1797150030989.jpg',
  },
  {
    label: 'Waveform Curve',
    url: '/src/assets/images/project_timeseries_anomaly_1797150031153.jpg',
  },
] as const;

export function CmsProjectEditor({
  initialProject,
  onSave,
  onCancel,
}: CmsProjectEditorProps) {
  const [title, setTitle] = useState(initialProject?.title ?? '');
  const [subtitle, setSubtitle] = useState(initialProject?.subtitle ?? '');
  const [category, setCategory] = useState(initialProject?.category ?? 'Computer Vision');
  const [year, setYear] = useState(initialProject?.year ?? String(new Date().getFullYear()));
  const [status, setStatus] = useState(initialProject?.status ?? 'published');
  const [featured, setFeatured] = useState(initialProject?.featured ?? false);
  const [coverImage, setCoverImage] = useState(initialProject?.coverImage ?? '');
  const [summary, setSummary] = useState(initialProject?.summary ?? '');
  const [architectureNotes, setArchitectureNotes] = useState(
    initialProject?.architectureNotes ?? ''
  );
  const [techInput, setTechInput] = useState(
    initialProject ? initialProject.techStack.join(', ') : ''
  );
  const [metrics, setMetrics] = useState<ProjectMetric[]>(
    initialProject?.metrics.length ? initialProject.metrics : [{ label: '', value: '' }]
  );
  const [demoType, setDemoType] = useState(initialProject?.demoType ?? 'none');
  const [liveDemoUrl, setLiveDemoUrl] = useState(initialProject?.liveDemoUrl ?? '');
  const [repoUrl, setRepoUrl] = useState(initialProject?.repoUrl ?? '');
  const [paperUrl, setPaperUrl] = useState(initialProject?.paperUrl ?? '');

  const [errors, setErrors] = useState<Partial<Record<keyof ProjectDraftInput, string>>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setSubmitError(null);
    try {
      const url = await uploadProjectImage(file);
      setCoverImage(url);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploading(false);
    }
  }

  function handleMetricChange(index: number, field: 'label' | 'value', val: string) {
    setMetrics((prev) =>
      prev.map((m, i) => (i === index ? { ...m, [field]: val } : m))
    );
  }

  function addMetricRow() {
    if (metrics.length >= 6) return;
    setMetrics((prev) => [...prev, { label: '', value: '' }]);
  }

  function removeMetricRow(index: number) {
    setMetrics((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitError(null);

    const parsedTech = techInput
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    const cleanedMetrics = metrics.filter(
      (m) => m.label.trim().length > 0 && m.value.trim().length > 0
    );

    const draft: ProjectDraftInput = {
      title: title.trim(),
      subtitle: subtitle.trim(),
      category,
      year: year.trim(),
      featured,
      status,
      coverImage: coverImage.trim(),
      summary: summary.trim(),
      architectureNotes: architectureNotes.trim(),
      techStack: parsedTech,
      metrics: cleanedMetrics,
      demoType,
      liveDemoUrl: liveDemoUrl.trim(),
      repoUrl: repoUrl.trim(),
      paperUrl: paperUrl.trim(),
    };

    const validation = validateProjectDraft(draft);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setSaving(true);
    try {
      await onSave(draft, initialProject?.id);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Failed to save project.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cms-editor-heading"
    >
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-[#0C0E12]">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-zinc-200 bg-white/95 px-6 py-4 backdrop-blur-md dark:border-zinc-800 dark:bg-[#0C0E12]/95">
          <h2
            id="cms-editor-heading"
            className="font-display text-lg font-semibold text-zinc-900 dark:text-zinc-100"
          >
            {initialProject ? `Edit Project: ${initialProject.title}` : 'Upload New Project'}
          </h2>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close project editor"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-800"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 p-6" noValidate>
          {submitError && (
            <div
              role="alert"
              className="rounded-lg border border-rose-300 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200"
            >
              {submitError}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="proj-title"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                Project Title *
              </label>
              <input
                id="proj-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Sparse Depth Estimation"
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              />
              {errors.title && (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.title}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="proj-subtitle"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                One-Line Subtitle *
              </label>
              <input
                id="proj-subtitle"
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="e.g., Real-time monocular depth at 60 FPS"
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              />
              {errors.subtitle && (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.subtitle}</p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="proj-category"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                Category
              </label>
              <select
                id="proj-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as ProjectDraftInput['category'])}
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              >
                {PROJECT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="proj-year"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                Year *
              </label>
              <input
                id="proj-year"
                type="text"
                value={year}
                onChange={(e) => setYear(e.target.value)}
                placeholder="2026"
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-sm text-zinc-900 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              />
              {errors.year && (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.year}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="proj-status"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                Visibility
              </label>
              <select
                id="proj-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as 'published' | 'draft')}
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              >
                <option value="published">Published (Live on Portfolio)</option>
                <option value="draft">Draft (Hidden in Studio)</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <input
              id="proj-featured"
              type="checkbox"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
              className="h-4 w-4 rounded border-zinc-300 accent-blue-600"
            />
            <label
              htmlFor="proj-featured"
              className="text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              Feature prominently at the top of the portfolio grid
            </label>
          </div>

          <div className="space-y-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-900/40">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300">
                <ImagePlus className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                Cover Visual
              </span>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-800">
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                {uploading ? 'Uploading...' : 'Upload Image File'}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-[160px_1fr] sm:items-center">
              <div className="overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-800">
                <ResilientImage
                  src={coverImage}
                  alt={title || 'Cover preview'}
                  titleFallback="No cover selected"
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>

              <div className="space-y-2.5">
                <input
                  type="text"
                  aria-label="Cover image URL"
                  value={coverImage}
                  onChange={(e) => setCoverImage(e.target.value)}
                  placeholder="Paste an image URL or upload a file above"
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
                {errors.coverImage && (
                  <p className="text-xs text-rose-600 dark:text-rose-400">{errors.coverImage}</p>
                )}
                <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                  <span>Presets:</span>
                  {PRESET_COVERS.map((preset) => (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() => setCoverImage(preset.url)}
                      className="underline decoration-zinc-300 underline-offset-4 hover:text-blue-600 dark:decoration-zinc-700 dark:hover:text-blue-400"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="proj-summary"
              className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              Project Summary *
            </label>
            <textarea
              id="proj-summary"
              rows={3}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Summarize what the model or system solves, its dataset/architecture, and key results..."
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            />
            {errors.summary && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.summary}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="proj-notes"
              className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              Architecture &amp; Technical Notes
            </label>
            <textarea
              id="proj-notes"
              rows={3}
              value={architectureNotes}
              onChange={(e) => setArchitectureNotes(e.target.value)}
              placeholder="Describe training setup, quantization, inference pipeline, or evaluation trade-offs..."
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            />
          </div>

          <div>
            <label
              htmlFor="proj-tech"
              className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              Tech Stack (comma-separated) *
            </label>
            <input
              id="proj-tech"
              type="text"
              value={techInput}
              onChange={(e) => setTechInput(e.target.value)}
              placeholder="PyTorch, ONNX Runtime, FastAPI, React"
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
            />
            {errors.techStack && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.techStack}</p>
            )}
          </div>

          <div className="space-y-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-900/40">
            <div>
              <label
                htmlFor="proj-demo-type"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                Interactive Live Demo Mode
              </label>
              <select
                id="proj-demo-type"
                value={demoType}
                onChange={(e) => setDemoType(e.target.value as ProjectDraftInput['demoType'])}
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              >
                {DEMO_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                {DEMO_TYPE_OPTIONS.find((o) => o.value === demoType)?.description}
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="proj-live-url"
                  className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Live Demo URL
                </label>
                <input
                  id="proj-live-url"
                  type="url"
                  value={liveDemoUrl}
                  onChange={(e) => setLiveDemoUrl(e.target.value)}
                  placeholder="https://huggingface.co/spaces/..."
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
                {errors.liveDemoUrl && (
                  <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                    {errors.liveDemoUrl}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="proj-repo-url"
                  className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  GitHub Repository URL
                </label>
                <input
                  id="proj-repo-url"
                  type="url"
                  value={repoUrl}
                  onChange={(e) => setRepoUrl(e.target.value)}
                  placeholder="https://github.com/..."
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
                {errors.repoUrl && (
                  <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.repoUrl}</p>
                )}
              </div>

              <div>
                <label
                  htmlFor="proj-paper-url"
                  className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Paper / Writeup URL
                </label>
                <input
                  id="proj-paper-url"
                  type="url"
                  value={paperUrl}
                  onChange={(e) => setPaperUrl(e.target.value)}
                  placeholder="https://arxiv.org/abs/..."
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                />
                {errors.paperUrl && (
                  <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{errors.paperUrl}</p>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                Benchmark Metrics (optional, up to 6)
              </span>
              {metrics.length < 6 && (
                <button
                  type="button"
                  onClick={addMetricRow}
                  className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add Metric
                </button>
              )}
            </div>

            <div className="space-y-2">
              {metrics.map((metric, idx) => (
                <div key={idx} className="grid grid-cols-[1fr_1fr_auto] gap-2">
                  <input
                    type="text"
                    aria-label={`Metric ${idx + 1} label`}
                    value={metric.label}
                    onChange={(e) => handleMetricChange(idx, 'label', e.target.value)}
                    placeholder="Metric label (e.g., Latency)"
                    className="rounded-lg border border-zinc-300 bg-white px-3 py-2 text-xs text-zinc-900 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                  />
                  <input
                    type="text"
                    aria-label={`Metric ${idx + 1} value`}
                    value={metric.value}
                    onChange={(e) => handleMetricChange(idx, 'value', e.target.value)}
                    placeholder="Value (e.g., 12.4 ms)"
                    className="rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-xs text-zinc-900 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
                  />
                  <button
                    type="button"
                    onClick={() => removeMetricRow(idx)}
                    aria-label={`Remove metric ${idx + 1}`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 text-zinc-500 hover:bg-zinc-100 hover:text-rose-600 dark:border-zinc-800 dark:hover:bg-zinc-800"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-zinc-200 pt-4 dark:border-zinc-800">
            <button
              type="button"
              onClick={onCancel}
              className="rounded-lg border border-zinc-300 px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800 whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || uploading}
              className="rounded-lg bg-blue-600 px-5 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {saving ? 'Saving...' : initialProject ? 'Save Changes' : 'Publish Project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
