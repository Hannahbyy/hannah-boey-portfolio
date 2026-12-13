import { ArrowDownRight, Moon, SlidersHorizontal, Sun } from 'lucide-react';
import { motion } from 'motion/react';
import type { ProfileSettings } from '../shared/portfolioTypes.ts';
import { ResilientImage } from './ResilientImage.tsx';

interface HeroSectionProps {
  profile: ProfileSettings;
  publishedCount: number;
  liveDemoCount: number;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onExploreWork: () => void;
  onOpenCms: () => void;
}

export function HeroSection({
  profile,
  publishedCount,
  liveDemoCount,
  theme,
  onToggleTheme,
  onExploreWork,
  onOpenCms,
}: HeroSectionProps) {
  return (
    <section id="top" className="scroll-mt-20 border-b border-zinc-200 dark:border-zinc-800">
      <div className="mx-auto max-w-6xl px-6 py-10 lg:py-16">
        <div className="grid items-stretch gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col justify-between gap-8"
          >
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-4 text-xs font-medium text-zinc-500 dark:text-zinc-400">
                <span className="min-w-0 leading-snug">
                  {profile.roleTitle}
                  {profile.location ? ` · ${profile.location}` : ''}
                </span>
                <button
                  type="button"
                  onClick={onToggleTheme}
                  aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 whitespace-nowrap shrink-0"
                >
                  {theme === 'dark' ? (
                    <>
                      <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                      Light
                    </>
                  ) : (
                    <>
                      <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                      Dark
                    </>
                  )}
                </button>
              </div>

              <h1 className="font-display text-balance text-4xl font-semibold leading-[1.08] tracking-tight text-zinc-900 sm:text-5xl dark:text-zinc-50">
                {profile.heroHeadline}
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-zinc-600 dark:text-zinc-400">
                {profile.heroSummary}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={onExploreWork}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0"
              >
                Explore Live Demos
                <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onOpenCms}
                className="inline-flex items-center gap-2 rounded-lg border border-zinc-300 bg-white px-5 py-2.5 text-sm font-medium text-zinc-800 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800 whitespace-nowrap shrink-0"
              >
                <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                Manage Projects in CMS
              </button>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
            className="overflow-hidden rounded-2xl border border-zinc-200 bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900"
          >
            <ResilientImage
              src={profile.heroImage}
              alt={`${profile.ownerName} machine learning workstation`}
              titleFallback={profile.ownerName}
              className="aspect-[16/10] w-full object-cover lg:h-full lg:aspect-auto"
            />
          </motion.div>
        </div>

        <div className="mt-10 grid grid-cols-2 gap-6 border-t border-zinc-200 pt-8 sm:grid-cols-4 dark:border-zinc-800">
          <div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Published Systems</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
              {String(publishedCount).padStart(2, '0')}
            </p>
          </div>
          <div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Interactive Live Demos</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
              {String(liveDemoCount).padStart(2, '0')}
            </p>
          </div>
          <div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Primary Domains</p>
            <p className="mt-1 font-display text-lg font-semibold text-zinc-900 dark:text-zinc-100">
              Vision · LLMs · RL
            </p>
          </div>
          <div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Publishing Workflow</p>
            <p className="mt-1 font-display text-lg font-semibold text-zinc-900 dark:text-zinc-100">
              Custom CMS Studio
            </p>
          </div>
        </div>
      </div>

      <div className="overflow-hidden border-t border-zinc-200 bg-white/60 py-3 dark:border-zinc-800 dark:bg-zinc-950/60">
        <div className="flex w-max animate-marquee gap-8 text-xs font-medium tracking-wide text-zinc-500 dark:text-zinc-400">
          <span>selected works · computer vision · retrieval &amp; rag · token calibration · streaming telemetry · live sandboxes</span>
          <span aria-hidden="true">selected works · computer vision · retrieval &amp; rag · token calibration · streaming telemetry · live sandboxes</span>
        </div>
      </div>
    </section>
  );
}
