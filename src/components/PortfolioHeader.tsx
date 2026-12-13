import { useState } from 'react';
import { Menu, X } from 'lucide-react';

export type AppViewMode = 'portfolio' | 'cms';

interface PortfolioHeaderProps {
  ownerName: string;
  activeView: AppViewMode;
  onNavigateView: (view: AppViewMode, anchor?: string) => void;
  onOpenContact: () => void;
}

export function PortfolioHeader({
  ownerName,
  activeView,
  onNavigateView,
  onOpenContact,
}: PortfolioHeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  function handleNavClick(view: AppViewMode, anchor?: string) {
    setMobileMenuOpen(false);
    onNavigateView(view, anchor);
  }

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200/80 bg-[#F8F8F6]/90 backdrop-blur-md dark:border-zinc-800/80 dark:bg-[#08090B]/90">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-4">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            handleNavClick('portfolio', 'top');
          }}
          className="font-display text-lg font-semibold tracking-tight text-zinc-900 whitespace-nowrap shrink-0 dark:text-zinc-100"
        >
          {ownerName}
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-7 text-sm font-medium text-zinc-600 md:flex dark:text-zinc-400"
        >
          <a
            href="#work"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('portfolio', 'work');
            }}
            className={`transition-colors hover:text-zinc-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0 dark:hover:text-zinc-100 ${
              activeView === 'portfolio' ? 'text-zinc-900 dark:text-zinc-100' : ''
            }`}
          >
            Work
          </a>
          <a
            href="#demos"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('portfolio', 'demos');
            }}
            className="transition-colors hover:text-zinc-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0 dark:hover:text-zinc-100"
          >
            Live Demos
          </a>
          <a
            href="#capabilities"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick('portfolio', 'capabilities');
            }}
            className="transition-colors hover:text-zinc-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0 dark:hover:text-zinc-100"
          >
            Capabilities
          </a>
          <button
            type="button"
            onClick={() => handleNavClick('cms')}
            className={`transition-colors hover:text-zinc-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0 dark:hover:text-zinc-100 ${
              activeView === 'cms'
                ? 'font-semibold text-blue-600 underline dark:text-blue-400'
                : ''
            }`}
          >
            CMS Studio
          </button>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          {activeView === 'cms' ? (
            <button
              type="button"
              onClick={() => handleNavClick('portfolio', 'top')}
              className="hidden rounded-lg bg-zinc-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-zinc-800 md:inline-flex whitespace-nowrap shrink-0 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
            >
              View Portfolio
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenContact}
              className="hidden rounded-lg bg-zinc-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-zinc-800 md:inline-flex whitespace-nowrap shrink-0 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
            >
              Get in Touch
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-300 text-zinc-700 md:hidden dark:border-zinc-700 dark:text-zinc-300"
          >
            {mobileMenuOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="border-t border-zinc-200 bg-[#F8F8F6] px-6 py-4 md:hidden dark:border-zinc-800 dark:bg-[#08090B]">
          <div className="flex flex-col gap-3 text-sm font-medium text-zinc-700 dark:text-zinc-300">
            <button
              type="button"
              onClick={() => handleNavClick('portfolio', 'work')}
              className="py-1.5 text-left hover:text-zinc-900 dark:hover:text-zinc-100"
            >
              Work
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('portfolio', 'demos')}
              className="py-1.5 text-left hover:text-zinc-900 dark:hover:text-zinc-100"
            >
              Live Demos
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('portfolio', 'capabilities')}
              className="py-1.5 text-left hover:text-zinc-900 dark:hover:text-zinc-100"
            >
              Capabilities
            </button>
            <button
              type="button"
              onClick={() => handleNavClick('cms')}
              className="py-1.5 text-left text-blue-600 dark:text-blue-400"
            >
              CMS Studio
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenContact();
              }}
              className="mt-2 rounded-lg bg-zinc-900 px-4 py-2.5 text-center text-xs font-medium text-white dark:bg-zinc-100 dark:text-zinc-900"
            >
              Get in Touch
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
