import { useState } from 'react';
import { Check, Copy, Mail } from 'lucide-react';
import type { ProfileSettings } from '../shared/portfolioTypes.ts';

interface CapabilitiesSectionProps {
  profile: ProfileSettings;
  onOpenCms: () => void;
}

const CAPABILITIES = [
  {
    index: '01.',
    title: 'Applied Computer Vision',
    description:
      'Quantized edge inference, sub-pixel calibration, and lightweight spatial-attention architectures deployed via ONNX Runtime and TensorRT.',
  },
  {
    index: '02.',
    title: 'Retrieval & Language Systems',
    description:
      'Hybrid lexical-vector search pipelines, logit-level decoding diagnostics, and deterministic citation grounding for high-reliability workflows.',
  },
  {
    index: '03.',
    title: 'Production ML Tooling',
    description:
      'Streaming anomaly detectors, evaluation harnesses, and clean interactive web sandboxes that expose model behavior before shipping.',
  },
] as const;

export function CapabilitiesSection({ profile, onOpenCms }: CapabilitiesSectionProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopyEmail() {
    try {
      await navigator.clipboard.writeText(profile.email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback if clipboard unavailable
    }
  }

  return (
    <>
      <section
        id="capabilities"
        className="scroll-mt-20 border-t border-zinc-200 bg-white dark:border-zinc-800 dark:bg-[#0B0D11]"
      >
        <div className="mx-auto max-w-6xl px-6 py-16">
          <div className="mb-12 grid gap-6 md:grid-cols-[1fr_1.2fr] md:items-end">
            <div className="space-y-2">
              <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
                Engineering Focus
              </p>
              <h2 className="font-display text-balance text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                {profile.aboutHeading}
              </h2>
            </div>
            <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
              {profile.aboutBody}
            </p>
          </div>

          <div className="grid gap-8 border-t border-zinc-200 pt-10 md:grid-cols-3 dark:border-zinc-800">
            {CAPABILITIES.map((cap) => (
              <div key={cap.index} className="space-y-2.5">
                <p className="font-mono text-xs text-zinc-500 dark:text-zinc-400">{cap.index}</p>
                <h3 className="font-display text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                  {cap.title}
                </h3>
                <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                  {cap.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer
        id="contact"
        className="scroll-mt-20 border-t border-zinc-200 bg-[#F8F8F6] dark:border-zinc-800 dark:bg-[#08090B]"
      >
        <div className="mx-auto max-w-6xl px-6 py-12">
          <div className="flex flex-col justify-between gap-8 md:flex-row md:items-center">
            <div className="space-y-2">
              <h2 className="font-display text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
                Open to AI engineering collaborations and advisory.
              </h2>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Reach out directly or inspect source implementations across GitHub.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <a
                href={`mailto:${profile.email}`}
                className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2.5 text-xs font-medium text-white transition-colors hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200 whitespace-nowrap shrink-0"
              >
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                {profile.email}
              </a>
              <button
                type="button"
                onClick={handleCopyEmail}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 whitespace-nowrap shrink-0"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Copy Email
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-zinc-200 pt-6 text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
            <span>
              {profile.ownerName} · {new Date().getFullYear()}
            </span>
            <div className="flex items-center gap-6">
              {profile.githubUrl && (
                <a
                  href={profile.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-zinc-900 dark:hover:text-zinc-100"
                >
                  GitHub
                </a>
              )}
              {profile.linkedinUrl && (
                <a
                  href={profile.linkedinUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-zinc-900 dark:hover:text-zinc-100"
                >
                  LinkedIn
                </a>
              )}
              <button
                type="button"
                onClick={onOpenCms}
                className="hover:text-zinc-900 dark:hover:text-zinc-100"
              >
                CMS Studio
              </button>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
