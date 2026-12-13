import { useState } from 'react';
import { ExternalLink, Monitor, Smartphone } from 'lucide-react';
import type { PortfolioProject } from '../../shared/portfolioTypes.ts';
import { AnomalyDetectorDemo } from './AnomalyDetectorDemo.tsx';
import { SemanticRagDemo } from './SemanticRagDemo.tsx';
import { TokenSamplingDemo } from './TokenSamplingDemo.tsx';
import { VisionClassifierDemo } from './VisionClassifierDemo.tsx';

interface LiveDemoRendererProps {
  project: PortfolioProject;
}

export function LiveDemoRenderer({ project }: LiveDemoRendererProps) {
  const [viewportMode, setViewportMode] = useState<'desktop' | 'mobile'>('desktop');

  if (project.demoType === 'vision-classifier') {
    return <VisionClassifierDemo />;
  }
  if (project.demoType === 'semantic-rag') {
    return <SemanticRagDemo />;
  }
  if (project.demoType === 'token-sampling') {
    return <TokenSamplingDemo />;
  }
  if (project.demoType === 'anomaly-detector') {
    return <AnomalyDetectorDemo />;
  }
  if (project.demoType === 'iframe-embed' && project.liveDemoUrl) {
    return (
      <div className="space-y-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4 dark:border-zinc-800 dark:bg-zinc-900/60">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 rounded-lg bg-zinc-200/70 p-1 dark:bg-zinc-800">
            <button
              type="button"
              onClick={() => setViewportMode('desktop')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                viewportMode === 'desktop'
                  ? 'bg-white text-zinc-900 shadow-sm dark:bg-zinc-950 dark:text-zinc-100'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400'
              }`}
            >
              <Monitor className="h-3.5 w-3.5" aria-hidden="true" />
              Desktop
            </button>
            <button
              type="button"
              onClick={() => setViewportMode('mobile')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                viewportMode === 'mobile'
                  ? 'bg-white text-zinc-900 shadow-sm dark:bg-zinc-950 dark:text-zinc-100'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400'
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
              Mobile
            </button>
          </div>
          <a
            href={project.liveDemoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
          >
            Open Live Deployment
            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
        <div className="flex justify-center overflow-hidden rounded-lg border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
          <iframe
            src={project.liveDemoUrl}
            title={`${project.title} live demo`}
            className={`h-[380px] border-0 transition-all duration-200 ${
              viewportMode === 'mobile' ? 'w-[375px]' : 'w-full'
            }`}
            sandbox="allow-scripts allow-same-origin allow-forms"
          />
        </div>
      </div>
    );
  }

  return null;
}
