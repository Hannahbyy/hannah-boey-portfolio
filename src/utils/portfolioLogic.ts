import type {
  PortfolioProject,
  ProjectCategory,
  ProjectDraftInput,
} from '../shared/portfolioTypes.ts';

export type PortfolioCategoryFilter = 'All' | ProjectCategory;

export function filterAndSortProjects(
  projects: readonly PortfolioProject[],
  options: {
    category: PortfolioCategoryFilter;
    searchQuery: string;
    includeDrafts?: boolean;
  }
): PortfolioProject[] {
  const normalizedQuery = options.searchQuery.trim().toLowerCase();

  return projects
    .filter((project) => {
      if (!options.includeDrafts && project.status !== 'published') {
        return false;
      }
      if (options.category !== 'All' && project.category !== options.category) {
        return false;
      }
      if (normalizedQuery.length > 0) {
        const haystack = [
          project.title,
          project.subtitle,
          project.summary,
          project.category,
          ...project.techStack,
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(normalizedQuery);
      }
      return true;
    })
    .sort((a, b) => {
      if (a.featured !== b.featured) {
        return a.featured ? -1 : 1;
      }
      const yearDiff = Number(b.year) - Number(a.year);
      if (!Number.isNaN(yearDiff) && yearDiff !== 0) {
        return yearDiff;
      }
      return b.updatedAt.localeCompare(a.updatedAt);
    });
}

export interface ProjectValidationResult {
  valid: boolean;
  errors: Partial<Record<keyof ProjectDraftInput, string>>;
}

export function isValidHttpOrAssetUrl(value: string): boolean {
  const trimmed = value.trim();
  if (trimmed === '') return true;
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function validateProjectDraft(draft: ProjectDraftInput): ProjectValidationResult {
  const errors: Partial<Record<keyof ProjectDraftInput, string>> = {};

  if (draft.title.trim().length < 2) {
    errors.title = 'Title must be at least 2 characters.';
  } else if (draft.title.trim().length > 100) {
    errors.title = 'Title cannot exceed 100 characters.';
  }

  if (draft.subtitle.trim().length < 4) {
    errors.subtitle = 'Subtitle must be at least 4 characters.';
  }

  if (draft.summary.trim().length < 16) {
    errors.summary = 'Provide a concise summary (at least 16 characters).';
  }

  if (!/^\d{4}$/.test(draft.year.trim())) {
    errors.year = 'Enter a 4-digit year (e.g., 2026).';
  }

  if (draft.techStack.length === 0) {
    errors.techStack = 'Add at least one technology or model framework.';
  }

  if (draft.demoType === 'iframe-embed' && draft.liveDemoUrl.trim() === '') {
    errors.liveDemoUrl = 'An External Live Demo URL is required when using iframe embed mode.';
  } else if (!isValidHttpOrAssetUrl(draft.liveDemoUrl)) {
    errors.liveDemoUrl = 'Enter a valid http(s) URL.';
  }

  if (!isValidHttpOrAssetUrl(draft.repoUrl)) {
    errors.repoUrl = 'Enter a valid http(s) repository URL.';
  }

  if (!isValidHttpOrAssetUrl(draft.paperUrl)) {
    errors.paperUrl = 'Enter a valid http(s) paper or documentation URL.';
  }

  if (!isValidHttpOrAssetUrl(draft.coverImage)) {
    errors.coverImage = 'Enter a valid image URL or upload an image file.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function slugifyProjectId(title: string): string {
  const cleaned = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return cleaned || 'ml-project';
}
