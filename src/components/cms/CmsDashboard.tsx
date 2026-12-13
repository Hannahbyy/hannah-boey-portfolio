import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Download,
  Eye,
  KeyRound,
  Lock,
  LogOut,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  PortfolioData,
  PortfolioProject,
  ProfileSettings,
  ProjectDraftInput,
} from '../../shared/portfolioTypes.ts';
import {
  createProject,
  deleteProject,
  importPortfolioBackup,
  loginCms,
  logoutCms,
  saveProfileSettings,
  updateCmsPasscode,
  updateProject,
  uploadProjectImage,
} from '../../services/portfolioApi.ts';
import { filterAndSortProjects } from '../../utils/portfolioLogic.ts';
import { ResilientImage } from '../ResilientImage.tsx';
import { CmsProjectEditor } from './CmsProjectEditor.tsx';

interface CmsDashboardProps {
  portfolio: PortfolioData;
  authenticated: boolean;
  usingDefaultPasscode: boolean;
  onAuthChanged: (authed: boolean) => Promise<void>;
  onRefreshPortfolio: () => Promise<void>;
  onPreviewProject: (project: PortfolioProject) => void;
}

type CmsTab = 'projects' | 'profile' | 'backup';

export function CmsDashboard({
  portfolio,
  authenticated,
  usingDefaultPasscode,
  onAuthChanged,
  onRefreshPortfolio,
  onPreviewProject,
}: CmsDashboardProps) {
  const [passcodeInput, setPasscodeInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState<CmsTab>('projects');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<PortfolioProject | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  const [profileForm, setProfileForm] = useState<ProfileSettings>(portfolio.profile);
  const [profileSaving, setProfileSaving] = useState(false);
  const [newPasscode, setNewPasscode] = useState('');
  const [passcodeMessage, setPasscodeMessage] = useState<string | null>(null);

  const filteredProjects = useMemo(() => {
    const base = filterAndSortProjects(portfolio.projects, {
      category: 'All',
      searchQuery,
      includeDrafts: true,
    });
    if (statusFilter === 'all') return base;
    return base.filter((p) => p.status === statusFilter);
  }, [portfolio.projects, searchQuery, statusFilter]);

  const publishedCount = portfolio.projects.filter((p) => p.status === 'published').length;
  const draftCount = portfolio.projects.filter((p) => p.status === 'draft').length;
  const liveDemoCount = portfolio.projects.filter((p) => p.demoType !== 'none').length;

  async function handleLogin(e: FormEvent) {
    e.preventDefault();
    setAuthError(null);
    setLoggingIn(true);
    try {
      await loginCms(passcodeInput);
      setPasscodeInput('');
      await onAuthChanged(true);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleLogout() {
    await logoutCms();
    await onAuthChanged(false);
  }

  async function handleSaveProject(draft: ProjectDraftInput, existingId?: string) {
    if (existingId) {
      await updateProject(existingId, draft);
      setBannerMessage(`Updated "${draft.title}".`);
    } else {
      await createProject(draft);
      setBannerMessage(`Uploaded "${draft.title}" to your portfolio.`);
    }
    setEditorOpen(false);
    setEditingProject(null);
    await onRefreshPortfolio();
  }

  async function handleToggleFeatured(project: PortfolioProject) {
    await updateProject(project.id, { featured: !project.featured });
    await onRefreshPortfolio();
  }

  async function handleToggleStatus(project: PortfolioProject) {
    const nextStatus = project.status === 'published' ? 'draft' : 'published';
    await updateProject(project.id, { status: nextStatus });
    await onRefreshPortfolio();
  }

  async function handleDeleteProject(projectId: string) {
    await deleteProject(projectId);
    setConfirmDeleteId(null);
    setBannerMessage('Project deleted.');
    await onRefreshPortfolio();
  }

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    setProfileSaving(true);
    setBannerMessage(null);
    try {
      await saveProfileSettings(profileForm);
      await onRefreshPortfolio();
      setBannerMessage('Portfolio profile updated.');
    } catch (err) {
      setBannerMessage(err instanceof Error ? err.message : 'Failed to save profile.');
    } finally {
      setProfileSaving(false);
    }
  }

  async function handleHeroImageUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await uploadProjectImage(file);
      setProfileForm((prev) => ({ ...prev, heroImage: url }));
    } catch (err) {
      setBannerMessage(err instanceof Error ? err.message : 'Hero image upload failed.');
    }
  }

  async function handleUpdatePasscode(e: FormEvent) {
    e.preventDefault();
    setPasscodeMessage(null);
    try {
      await updateCmsPasscode(newPasscode);
      setNewPasscode('');
      setPasscodeMessage('Studio passcode updated.');
    } catch (err) {
      setPasscodeMessage(err instanceof Error ? err.message : 'Could not update passcode.');
    }
  }

  function handleExportJson() {
    const blob = new Blob([JSON.stringify(portfolio, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `portfolio-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleImportJson(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as PortfolioData;
      await importPortfolioBackup(parsed);
      await onRefreshPortfolio();
      setBannerMessage('Portfolio backup imported.');
    } catch (err) {
      setBannerMessage(err instanceof Error ? err.message : 'Invalid backup JSON file.');
    }
  }

  if (!authenticated) {
    return (
      <section className="mx-auto flex min-h-[70vh] max-w-md items-center px-6 py-16">
        <div className="w-full rounded-2xl border border-zinc-200 bg-white p-8 shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
          <div className="mb-6 space-y-2">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-zinc-100 text-zinc-800 dark:bg-zinc-900 dark:text-zinc-200">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </div>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
              CMS Studio Sign In
            </h1>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Enter your studio passcode to upload projects, configure live demos, and edit portfolio details.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label
                htmlFor="cms-passcode-input"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                Studio Passcode
              </label>
              <input
                id="cms-passcode-input"
                type="password"
                value={passcodeInput}
                onChange={(e) => setPasscodeInput(e.target.value)}
                placeholder="Enter studio passcode"
                autoFocus
                className="w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              />
              {usingDefaultPasscode && (
                <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
                  Initial default passcode: <span className="font-mono text-zinc-800 dark:text-zinc-200">studio2026</span> (changeable inside Studio Settings).
                </p>
              )}
            </div>

            {authError && (
              <p role="alert" className="text-xs font-medium text-rose-600 dark:text-rose-400">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
            >
              {loggingIn ? 'Unlocking...' : 'Unlock Studio'}
            </button>
          </form>
        </div>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-6xl px-6 py-10">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200 pb-6 dark:border-zinc-800">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            Portfolio Content Studio
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Upload AI/ML projects, configure interactive demos, and publish updates directly.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setEditingProject(null);
              setEditorOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Upload Project
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800 whitespace-nowrap shrink-0"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Lock Studio
          </button>
        </div>
      </div>

      {bannerMessage && (
        <div className="mb-6 flex items-center justify-between rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs font-medium text-blue-800 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-200">
          <span>{bannerMessage}</span>
          <button
            type="button"
            onClick={() => setBannerMessage(null)}
            className="underline underline-offset-4"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="mb-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Total Projects</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
            {portfolio.projects.length}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Published</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
            {publishedCount}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Drafts</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
            {draftCount}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Live Demos</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-zinc-900 dark:text-zinc-100">
            {liveDemoCount}
          </p>
        </div>
      </div>

      <div
        role="tablist"
        aria-label="Studio sections"
        className="mb-6 flex w-fit items-center gap-1 rounded-xl border border-zinc-200 bg-zinc-100 p-1 dark:border-zinc-800 dark:bg-zinc-900"
      >
        {(
          [
            { id: 'projects', label: 'Projects' },
            { id: 'profile', label: 'Profile & Bio' },
            { id: 'backup', label: 'Security & Backup' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => {
              if (tab.id === 'profile') {
                setProfileForm(portfolio.profile);
              }
              setActiveTab(tab.id);
            }}
            className={`rounded-lg px-4 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              activeTab === tab.id
                ? 'bg-white text-zinc-900 shadow-sm dark:bg-zinc-950 dark:text-zinc-100'
                : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'projects' && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Search CMS projects"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search projects..."
                className="w-full rounded-lg border border-zinc-300 bg-white py-2 pl-9 pr-3 text-sm text-zinc-900 focus:border-blue-600 focus:outline-none sm:w-64 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
              />
            </div>

            <div className="flex items-center gap-1 rounded-lg border border-zinc-200 bg-zinc-100 p-1 w-fit dark:border-zinc-800 dark:bg-zinc-900">
              {(['all', 'published', 'draft'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-md px-3 py-1 text-xs font-medium capitalize transition-colors ${
                    statusFilter === st
                      ? 'bg-white text-zinc-900 shadow-sm dark:bg-zinc-950 dark:text-zinc-100'
                      : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3" data-testid="cms-projects-list">
            {filteredProjects.map((project) => (
              <div
                key={project.id}
                className="flex flex-col justify-between gap-4 rounded-xl border border-zinc-200 bg-white p-4 sm:flex-row sm:items-center dark:border-zinc-800 dark:bg-zinc-950"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="h-16 w-24 shrink-0 overflow-hidden rounded-lg border border-zinc-200 dark:border-zinc-800">
                    <ResilientImage
                      src={project.coverImage}
                      alt={project.title}
                      titleFallback={project.title}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                      <span>{project.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{project.year}</span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          project.status === 'published'
                            ? 'font-medium text-emerald-700 dark:text-emerald-400'
                            : 'font-medium text-amber-700 dark:text-amber-400'
                        }
                      >
                        {project.status === 'published' ? 'Published' : 'Draft'}
                      </span>
                    </div>
                    <h3 className="truncate font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
                      {project.title}
                    </h3>
                    <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                      {project.subtitle}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleFeatured(project)}
                    aria-label={
                      project.featured
                        ? `Remove "${project.title}" from featured`
                        : `Feature "${project.title}"`
                    }
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      project.featured
                        ? 'border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300'
                        : 'border-zinc-200 text-zinc-600 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-400 dark:hover:bg-zinc-900'
                    }`}
                  >
                    <Star className="h-3.5 w-3.5" aria-hidden="true" />
                    {project.featured ? 'Featured' : 'Feature'}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleToggleStatus(project)}
                    className="rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900 whitespace-nowrap shrink-0"
                  >
                    {project.status === 'published' ? 'Move to Draft' : 'Publish'}
                  </button>

                  <button
                    type="button"
                    onClick={() => onPreviewProject(project)}
                    aria-label={`Preview "${project.title}"`}
                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900 whitespace-nowrap shrink-0"
                  >
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    Preview
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setEditingProject(project);
                      setEditorOpen(true);
                    }}
                    aria-label={`Edit "${project.title}"`}
                    className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900 whitespace-nowrap shrink-0"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </button>

                  {confirmDeleteId === project.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleDeleteProject(project.id)}
                        className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-rose-700 whitespace-nowrap shrink-0"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-medium text-zinc-600 dark:border-zinc-800 dark:text-zinc-400 whitespace-nowrap shrink-0"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(project.id)}
                      aria-label={`Delete "${project.title}"`}
                      className="inline-flex items-center gap-1 rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:border-zinc-800 dark:text-rose-400 dark:hover:bg-rose-950/30 whitespace-nowrap shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete
                    </button>
                  )}
                </div>
              </div>
            ))}

            {filteredProjects.length === 0 && (
              <div className="rounded-xl border border-zinc-200 bg-white p-10 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-400">
                No projects match this filter. Click &ldquo;Upload Project&rdquo; to add one.
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'profile' && (
        <form
          onSubmit={handleSaveProfile}
          className="space-y-5 rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950"
        >
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="prof-name"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                Display Name
              </label>
              <input
                id="prof-name"
                type="text"
                value={profileForm.ownerName}
                onChange={(e) =>
                  setProfileForm((p) => ({ ...p, ownerName: e.target.value }))
                }
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              />
            </div>

            <div>
              <label
                htmlFor="prof-role"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                Role Title
              </label>
              <input
                id="prof-role"
                type="text"
                value={profileForm.roleTitle}
                onChange={(e) =>
                  setProfileForm((p) => ({ ...p, roleTitle: e.target.value }))
                }
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              />
            </div>

            <div>
              <label
                htmlFor="prof-loc"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                Location
              </label>
              <input
                id="prof-loc"
                type="text"
                value={profileForm.location}
                onChange={(e) =>
                  setProfileForm((p) => ({ ...p, location: e.target.value }))
                }
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="prof-headline"
              className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              Hero Headline
            </label>
            <input
              id="prof-headline"
              type="text"
              value={profileForm.heroHeadline}
              onChange={(e) =>
                setProfileForm((p) => ({ ...p, heroHeadline: e.target.value }))
              }
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            />
          </div>

          <div>
            <label
              htmlFor="prof-summary"
              className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
            >
              Hero Summary
            </label>
            <textarea
              id="prof-summary"
              rows={2}
              value={profileForm.heroSummary}
              onChange={(e) =>
                setProfileForm((p) => ({ ...p, heroSummary: e.target.value }))
              }
              className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="prof-email"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                Contact Email
              </label>
              <input
                id="prof-email"
                type="email"
                value={profileForm.email}
                onChange={(e) => setProfileForm((p) => ({ ...p, email: e.target.value }))}
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              />
            </div>

            <div>
              <label
                htmlFor="prof-github"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                GitHub URL
              </label>
              <input
                id="prof-github"
                type="url"
                value={profileForm.githubUrl}
                onChange={(e) =>
                  setProfileForm((p) => ({ ...p, githubUrl: e.target.value }))
                }
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              />
            </div>

            <div>
              <label
                htmlFor="prof-linkedin"
                className="mb-1.5 block text-xs font-medium text-zinc-700 dark:text-zinc-300"
              >
                LinkedIn URL
              </label>
              <input
                id="prof-linkedin"
                type="url"
                value={profileForm.linkedinUrl}
                onChange={(e) =>
                  setProfileForm((p) => ({ ...p, linkedinUrl: e.target.value }))
                }
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-zinc-200 pt-4 dark:border-zinc-800">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-zinc-300 px-3.5 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-900">
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              Replace Hero Image
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleHeroImageUpload}
                className="sr-only"
              />
            </label>

            <button
              type="submit"
              disabled={profileSaving}
              className="rounded-lg bg-blue-600 px-5 py-2 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {profileSaving ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        </form>
      )}

      {activeTab === 'backup' && (
        <div className="grid gap-6 md:grid-cols-2">
          <form
            onSubmit={handleUpdatePasscode}
            className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950"
          >
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              <h2 className="font-display text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                Change Studio Passcode
              </h2>
            </div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Set a custom passcode (minimum 6 characters) to protect your CMS uploads and edits.
            </p>
            <input
              type="password"
              aria-label="New studio passcode"
              value={newPasscode}
              onChange={(e) => setNewPasscode(e.target.value)}
              placeholder="New passcode (min 6 chars)"
              className="w-full rounded-lg border border-zinc-300 bg-white px-3.5 py-2 text-sm text-zinc-900 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
            />
            {passcodeMessage && (
              <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
                {passcodeMessage}
              </p>
            )}
            <button
              type="submit"
              className="rounded-lg bg-zinc-900 px-4 py-2 text-xs font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900"
            >
              Update Passcode
            </button>
          </form>

          <div className="space-y-4 rounded-2xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-950">
            <h2 className="font-display text-lg font-semibold text-zinc-900 dark:text-zinc-100">
              JSON Backup &amp; Restore
            </h2>
            <p className="text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
              Export your complete portfolio catalog and profile settings as portable JSON, or restore from a previous snapshot.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleExportJson}
                className="inline-flex items-center gap-2 rounded-lg border border-zinc-300 px-4 py-2 text-xs font-medium text-zinc-800 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-900"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Export JSON
              </button>

              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700">
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                Import JSON
                <input
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportJson}
                  className="sr-only"
                />
              </label>
            </div>
          </div>
        </div>
      )}

      {editorOpen && (
        <CmsProjectEditor
          initialProject={editingProject}
          onSave={handleSaveProject}
          onCancel={() => {
            setEditorOpen(false);
            setEditingProject(null);
          }}
        />
      )}
    </section>
  );
}
