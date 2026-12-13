import type {
  PortfolioData,
  PortfolioProject,
  ProfileSettings,
  ProjectDraftInput,
} from '../shared/portfolioTypes.ts';

const TOKEN_STORAGE_KEY = 'ml_portfolio_cms_token';

function getStoredToken(): string | null {
  try {
    return window.sessionStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      window.sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage restriction errors
  }
}

function buildHeaders(includeJson = true): HeadersInit {
  const headers: Record<string, string> = {};
  if (includeJson) {
    headers['Content-Type'] = 'application/json';
  }
  const token = getStoredToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

async function handleJsonResponse<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      data && typeof data.error === 'string'
        ? data.error
        : `Request failed with status ${res.status}`;
    throw new Error(message);
  }
  return data as T;
}

export async function fetchPortfolio(): Promise<PortfolioData> {
  const res = await fetch('/api/portfolio', {
    headers: buildHeaders(false),
    credentials: 'include',
  });
  return handleJsonResponse<PortfolioData>(res);
}

export async function fetchAuthSession(): Promise<{
  authenticated: boolean;
  usingDefaultPasscode: boolean;
}> {
  const res = await fetch('/api/auth/session', {
    headers: buildHeaders(false),
    credentials: 'include',
  });
  return handleJsonResponse<{ authenticated: boolean; usingDefaultPasscode: boolean }>(res);
}

export async function loginCms(passcode: string): Promise<{ authenticated: boolean }> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({ passcode }),
  });
  const data = await handleJsonResponse<{ authenticated: boolean; token?: string }>(res);
  if (data.token) {
    setStoredToken(data.token);
  }
  return { authenticated: data.authenticated };
}

export async function logoutCms(): Promise<void> {
  await fetch('/api/auth/logout', {
    method: 'POST',
    credentials: 'include',
  });
  setStoredToken(null);
}

export async function updateCmsPasscode(newPasscode: string): Promise<void> {
  const res = await fetch('/api/auth/passcode', {
    method: 'POST',
    headers: buildHeaders(true),
    credentials: 'include',
    body: JSON.stringify({ newPasscode }),
  });
  await handleJsonResponse<{ updated: boolean }>(res);
}

export async function uploadProjectImage(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });

  const res = await fetch('/api/upload', {
    method: 'POST',
    headers: buildHeaders(true),
    credentials: 'include',
    body: JSON.stringify({ filename: file.name, dataUrl }),
  });
  const data = await handleJsonResponse<{ url: string }>(res);
  return data.url;
}

export async function createProject(draft: ProjectDraftInput): Promise<PortfolioProject> {
  const res = await fetch('/api/projects', {
    method: 'POST',
    headers: buildHeaders(true),
    credentials: 'include',
    body: JSON.stringify(draft),
  });
  const data = await handleJsonResponse<{ project: PortfolioProject }>(res);
  return data.project;
}

export async function updateProject(
  id: string,
  patch: Partial<ProjectDraftInput>
): Promise<PortfolioProject> {
  const res = await fetch(`/api/projects/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: buildHeaders(true),
    credentials: 'include',
    body: JSON.stringify(patch),
  });
  const data = await handleJsonResponse<{ project: PortfolioProject }>(res);
  return data.project;
}

export async function deleteProject(id: string): Promise<void> {
  const res = await fetch(`/api/projects/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: buildHeaders(false),
    credentials: 'include',
  });
  await handleJsonResponse<{ deleted: boolean }>(res);
}

export async function saveProfileSettings(profile: ProfileSettings): Promise<ProfileSettings> {
  const res = await fetch('/api/profile', {
    method: 'PUT',
    headers: buildHeaders(true),
    credentials: 'include',
    body: JSON.stringify(profile),
  });
  const data = await handleJsonResponse<{ profile: ProfileSettings }>(res);
  return data.profile;
}

export async function importPortfolioBackup(payload: PortfolioData): Promise<PortfolioData> {
  const res = await fetch('/api/import', {
    method: 'POST',
    headers: buildHeaders(true),
    credentials: 'include',
    body: JSON.stringify(payload),
  });
  const result = await handleJsonResponse<{ importedCount: number; data: PortfolioData }>(res);
  return result.data;
}
