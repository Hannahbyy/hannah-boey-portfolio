import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig } from 'motion/react';
import { DEFAULT_PORTFOLIO_DATA } from './data/defaultPortfolio.ts';
import type { PortfolioData, PortfolioProject } from './shared/portfolioTypes.ts';
import { fetchAuthSession, fetchPortfolio } from './services/portfolioApi.ts';
import { PortfolioHeader, type AppViewMode } from './components/PortfolioHeader.tsx';
import { HeroSection } from './components/HeroSection.tsx';
import { ProjectShowcaseGrid } from './components/ProjectShowcaseGrid.tsx';
import { CapabilitiesSection } from './components/CapabilitiesSection.tsx';
import { ProjectDetailModal } from './components/ProjectDetailModal.tsx';
import { CmsDashboard } from './components/cms/CmsDashboard.tsx';

type ThemeMode = 'light' | 'dark';

function getInitialTheme(): ThemeMode {
  try {
    const saved = window.localStorage.getItem('ml_portfolio_theme');
    if (saved === 'dark' || saved === 'light') return saved;
  } catch {
    // Ignore storage errors
  }
  return 'light';
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);
  const [activeView, setActiveView] = useState<AppViewMode>(() =>
    window.location.hash === '#/cms' ? 'cms' : 'portfolio'
  );
  const [portfolio, setPortfolio] = useState<PortfolioData>(DEFAULT_PORTFOLIO_DATA);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [authenticated, setAuthenticated] = useState(false);
  const [usingDefaultPasscode, setUsingDefaultPasscode] = useState(true);
  const [selectedProject, setSelectedProject] = useState<PortfolioProject | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem('ml_portfolio_theme', theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  const loadPortfolioAndSession = useCallback(async () => {
    try {
      const [sessionRes, dataRes] = await Promise.all([
        fetchAuthSession(),
        fetchPortfolio(),
      ]);
      setAuthenticated(sessionRes.authenticated);
      setUsingDefaultPasscode(sessionRes.usingDefaultPasscode);
      setPortfolio(dataRes);
      setLoadError(null);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load portfolio.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPortfolioAndSession();
  }, [loadPortfolioAndSession]);

  function handleNavigateView(view: AppViewMode, anchor?: string) {
    setActiveView(view);
    if (view === 'cms') {
      window.location.hash = '#/cms';
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }

    if (window.location.hash === '#/cms') {
      window.history.replaceState(null, '', '/');
    }

    if (!anchor || anchor === 'top') {
      window.requestAnimationFrame(() => {
        window.scrollTo({ top: 0, behavior: 'auto' });
      });
      return;
    }

    window.requestAnimationFrame(() => {
      const el = document.getElementById(anchor);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }

  async function handleAuthChanged(authed: boolean) {
    setAuthenticated(authed);
    await loadPortfolioAndSession();
  }

  const publishedProjects = portfolio.projects.filter((p) => p.status === 'published');
  const liveDemoCount = publishedProjects.filter((p) => p.demoType !== 'none').length;

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#F8F8F6] text-zinc-900 transition-colors duration-200 dark:bg-[#08090B] dark:text-zinc-100">
        <PortfolioHeader
          ownerName={portfolio.profile.ownerName}
          activeView={activeView}
          onNavigateView={handleNavigateView}
          onOpenContact={() => handleNavigateView('portfolio', 'contact')}
        />

        {loadError && (
          <div className="mx-auto mt-4 max-w-6xl px-6">
            <div
              role="alert"
              className="flex items-center justify-between rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-medium text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200"
            >
              <span>{loadError}</span>
              <button
                type="button"
                onClick={() => void loadPortfolioAndSession()}
                className="underline underline-offset-4"
              >
                Retry
              </button>
            </div>
          </div>
        )}

        <main>
          {activeView === 'portfolio' ? (
            <>
              <HeroSection
                profile={portfolio.profile}
                publishedCount={publishedProjects.length}
                liveDemoCount={liveDemoCount}
                theme={theme}
                onToggleTheme={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
                onExploreWork={() => handleNavigateView('portfolio', 'work')}
                onOpenCms={() => handleNavigateView('cms')}
              />
              <ProjectShowcaseGrid
                projects={portfolio.projects}
                loading={loading}
                onSelectProject={setSelectedProject}
              />
              <CapabilitiesSection
                profile={portfolio.profile}
                onOpenCms={() => handleNavigateView('cms')}
              />
            </>
          ) : (
            <CmsDashboard
              portfolio={portfolio}
              authenticated={authenticated}
              usingDefaultPasscode={usingDefaultPasscode}
              onAuthChanged={handleAuthChanged}
              onRefreshPortfolio={loadPortfolioAndSession}
              onPreviewProject={setSelectedProject}
            />
          )}
        </main>

        <AnimatePresence>
          {selectedProject && (
            <ProjectDetailModal
              project={selectedProject}
              onClose={() => setSelectedProject(null)}
            />
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
