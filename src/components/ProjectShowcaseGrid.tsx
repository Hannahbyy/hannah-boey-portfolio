import { useMemo, useState } from 'react';
import { ArrowUpRight, Play, Search } from 'lucide-react';
import { motion } from 'motion/react';
import {
  PROJECT_CATEGORIES,
  type PortfolioProject,
} from '../shared/portfolioTypes.ts';
import {
  filterAndSortProjects,
  type PortfolioCategoryFilter,
} from '../utils/portfolioLogic.ts';
import { ResilientImage } from './ResilientImage.tsx';

interface ProjectShowcaseGridProps {
  projects: readonly PortfolioProject[];
  loading: boolean;
  onSelectProject: (project: PortfolioProject) => void;
}

export function ProjectShowcaseGrid({
  projects,
  loading,
  onSelectProject,
}: ProjectShowcaseGridProps) {
  const [category, setCategory] = useState<PortfolioCategoryFilter>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredProjects = useMemo(
    () =>
      filterAndSortProjects(projects, {
        category,
        searchQuery,
      }),
    [projects, category, searchQuery]
  );

  const filterOptions: readonly PortfolioCategoryFilter[] = ['All', ...PROJECT_CATEGORIES];

  return (
    <section id="work" className="scroll-mt-20 mx-auto max-w-6xl px-6 py-16">
      <div id="demos" className="scroll-mt-20 mb-8 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="space-y-2">
          <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
            Selected Projects &amp; Sandboxes
          </p>
          <h2 className="font-display text-balance text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            Built to inspect, benchmark, and run live.
          </h2>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search projects"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by model or stack..."
              className="w-full rounded-lg border border-zinc-300 bg-white py-2 pl-9 pr-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-blue-600 focus:outline-none sm:w-56 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            />
          </div>
        </div>
      </div>

      <div
        role="tablist"
        aria-label="Project category filter"
        className="mb-8 flex max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-zinc-200 bg-zinc-100/80 p-1 w-fit dark:border-zinc-800 dark:bg-zinc-900"
      >
        {filterOptions.map((option) => {
          const active = category === option;
          return (
            <button
              key={option}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setCategory(option)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-white text-zinc-900 shadow-sm dark:bg-zinc-950 dark:text-zinc-100'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              {option === 'All' ? 'All Systems' : option}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="grid gap-6 md:grid-cols-2">
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-80 animate-pulse rounded-2xl border border-zinc-200 bg-zinc-200/60 dark:border-zinc-800 dark:bg-zinc-900"
            />
          ))}
        </div>
      ) : filteredProjects.length === 0 ? (
        <div className="rounded-2xl border border-zinc-200 bg-white p-12 text-center dark:border-zinc-800 dark:bg-zinc-900/50">
          <p className="font-display text-lg font-semibold text-zinc-900 dark:text-zinc-100">
            No projects match the active filter.
          </p>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Clear your search query or switch back to all categories.
          </p>
          <button
            type="button"
            onClick={() => {
              setCategory('All');
              setSearchQuery('');
            }}
            className="mt-5 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2" data-testid="portfolio-project-grid">
          {filteredProjects.map((project, idx) => {
            const isWide = project.featured && idx < 2;
            const hasDemo = project.demoType !== 'none';
            return (
              <motion.article
                key={project.id}
                layout
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.35,
                  delay: Math.min(idx * 0.05, 0.2),
                  ease: [0.16, 1, 0.3, 1],
                }}
                className={`group flex flex-col justify-between overflow-hidden rounded-2xl border border-zinc-200 bg-white transition-colors hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-zinc-700 ${
                  isWide ? 'md:col-span-2 md:grid md:grid-cols-[1.15fr_1fr]' : ''
                }`}
              >
                <div className={`relative overflow-hidden bg-zinc-100 dark:bg-zinc-900 ${isWide ? 'md:max-h-[340px]' : ''}`}>
                  <ResilientImage
                    src={project.coverImage}
                    alt={project.title}
                    titleFallback={project.title}
                    className={`w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.03] ${
                      isWide ? 'aspect-[4/3] md:h-full md:aspect-auto' : 'aspect-[4/3]'
                    }`}
                  />
                </div>

                <div className="flex flex-col justify-between gap-6 p-6">
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                      <span className="font-medium text-zinc-700 dark:text-zinc-300">
                        {project.category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{project.year}</span>
                      {project.featured && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-blue-600 dark:text-blue-400">Featured</span>
                        </>
                      )}
                    </div>

                    <h3 className="font-display text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                      {project.title}
                    </h3>

                    <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                      {project.summary}
                    </p>

                    <div className="pt-1 text-xs text-zinc-500 dark:text-zinc-400">
                      {project.techStack.join(' · ')}
                    </div>
                  </div>

                  <div className="space-y-4 border-t border-zinc-100 pt-4 dark:border-zinc-900">
                    {project.metrics.length > 0 && (
                      <div className="grid grid-cols-3 gap-3">
                        {project.metrics.slice(0, 3).map((metric) => (
                          <div key={metric.label}>
                            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                              {metric.label}
                            </p>
                            <p className="font-mono text-sm font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
                              {metric.value}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => onSelectProject(project)}
                        className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-600 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-blue-500 dark:hover:text-white whitespace-nowrap shrink-0"
                      >
                        {hasDemo ? (
                          <>
                            <Play className="h-3.5 w-3.5" aria-hidden="true" />
                            Launch Live Demo
                          </>
                        ) : (
                          <>
                            Inspect Case Study
                            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </>
                        )}
                      </button>

                      {project.repoUrl && (
                        <a
                          href={project.repoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-medium text-zinc-600 transition-colors hover:text-zinc-900 hover:underline underline-offset-4 dark:text-zinc-400 dark:hover:text-zinc-100 whitespace-nowrap shrink-0"
                        >
                          Source Code
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}
    </section>
  );
}
