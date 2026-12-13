import { useEffect } from 'react';
import { ExternalLink, FileText, GitBranch, X } from 'lucide-react';
import { motion } from 'motion/react';
import type { PortfolioProject } from '../shared/portfolioTypes.ts';
import { LiveDemoRenderer } from './demos/LiveDemoRenderer.tsx';
import { ResilientImage } from './ResilientImage.tsx';

interface ProjectDetailModalProps {
  project: PortfolioProject | null;
  onClose: () => void;
}

export function ProjectDetailModal({ project, onClose }: ProjectDetailModalProps) {
  useEffect(() => {
    if (!project) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [project, onClose]);

  if (!project) return null;

  const hasInteractiveDemo = project.demoType !== 'none';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/75 p-4 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-project-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.98, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.98, y: 10 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-zinc-200 bg-white shadow-2xl dark:border-zinc-800 dark:bg-[#0C0E12]"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-zinc-200 bg-white/95 px-6 py-4 backdrop-blur-md dark:border-zinc-800 dark:bg-[#0C0E12]/95">
          <div className="min-w-0">
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {project.category} · {project.year}
            </p>
            <h2
              id="modal-project-title"
              className="truncate font-display text-lg font-semibold text-zinc-900 dark:text-zinc-100"
            >
              {project.title}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${project.title}`}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-200 text-zinc-600 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 shrink-0"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-6 p-6">
          <div>
            <p className="text-base font-medium text-zinc-800 dark:text-zinc-200">
              {project.subtitle}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
              {project.summary}
            </p>
          </div>

          {hasInteractiveDemo ? (
            <LiveDemoRenderer project={project} />
          ) : (
            <div className="overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800">
              <ResilientImage
                src={project.coverImage}
                alt={project.title}
                titleFallback={project.title}
                className="aspect-[16/9] w-full object-cover"
              />
            </div>
          )}

          {project.metrics.length > 0 && (
            <div className="grid grid-cols-2 gap-4 rounded-xl border border-zinc-200 bg-zinc-50 p-4 sm:grid-cols-3 dark:border-zinc-800 dark:bg-zinc-900/50">
              {project.metrics.map((m) => (
                <div key={m.label}>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">{m.label}</p>
                  <p className="mt-0.5 font-mono text-lg font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                    {m.value}
                  </p>
                </div>
              ))}
            </div>
          )}

          {project.architectureNotes && (
            <div className="space-y-2 border-t border-zinc-200 pt-5 dark:border-zinc-800">
              <h3 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
                Architecture &amp; Engineering Notes
              </h3>
              <p className="whitespace-pre-line text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                {project.architectureNotes}
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-zinc-200 pt-5 dark:border-zinc-800">
            <div className="text-xs text-zinc-500 dark:text-zinc-400">
              Stack: <span className="text-zinc-800 dark:text-zinc-200">{project.techStack.join(' · ')}</span>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {project.liveDemoUrl && (
                <a
                  href={project.liveDemoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-700 whitespace-nowrap shrink-0"
                >
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  External Demo
                </a>
              )}
              {project.repoUrl && (
                <a
                  href={project.repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 px-3.5 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800 whitespace-nowrap shrink-0"
                >
                  <GitBranch className="h-3.5 w-3.5" aria-hidden="true" />
                  Repository
                </a>
              )}
              {project.paperUrl && (
                <a
                  href={project.paperUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 px-3.5 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800 whitespace-nowrap shrink-0"
                >
                  <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                  Writeup
                </a>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
