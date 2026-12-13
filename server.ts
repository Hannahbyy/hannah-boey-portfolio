import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { DEFAULT_PORTFOLIO_DATA } from './src/data/defaultPortfolio.ts';
import type {
  PortfolioData,
  PortfolioProject,
  ProfileSettings,
  ProjectDraftInput,
} from './src/shared/portfolioTypes.ts';
import { slugifyProjectId, validateProjectDraft } from './src/utils/portfolioLogic.ts';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.resolve(__dirname, 'data');
const UPLOADS_DIR = path.join(DATA_DIR, 'uploads');
const PORTFOLIO_FILE = path.join(DATA_DIR, 'portfolio.json');
const AUTH_FILE = path.join(DATA_DIR, 'cms-auth.json');
const PORT = Number(process.env.PORT || 3000);
const COOKIE_NAME = 'ml_portfolio_session';

interface AuthStore {
  passcodeSalt: string;
  passcodeHash: string;
  sessionSecret: string;
}

function ensureDirectories(): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

function hashPasscode(passcode: string, salt: string): string {
  return crypto.scryptSync(passcode, salt, 64).toString('hex');
}

function getOrCreateAuthStore(): AuthStore {
  ensureDirectories();
  if (fs.existsSync(AUTH_FILE)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(AUTH_FILE, 'utf8')) as AuthStore;
      if (parsed.passcodeSalt && parsed.passcodeHash && parsed.sessionSecret) {
        return parsed;
      }
    } catch {
      // Regenerate below if corrupted
    }
  }
  const initialPasscode = process.env.CMS_PASSCODE || 'studio2026';
  const salt = crypto.randomBytes(16).toString('hex');
  const store: AuthStore = {
    passcodeSalt: salt,
    passcodeHash: hashPasscode(initialPasscode, salt),
    sessionSecret: crypto.randomBytes(32).toString('hex'),
  };
  fs.writeFileSync(AUTH_FILE, JSON.stringify(store, null, 2), 'utf8');
  return store;
}

function readPortfolio(): PortfolioData {
  ensureDirectories();
  if (!fs.existsSync(PORTFOLIO_FILE)) {
    fs.writeFileSync(PORTFOLIO_FILE, JSON.stringify(DEFAULT_PORTFOLIO_DATA, null, 2), 'utf8');
    return structuredClone(DEFAULT_PORTFOLIO_DATA);
  }
  try {
    const raw = fs.readFileSync(PORTFOLIO_FILE, 'utf8');
    const parsed = JSON.parse(raw) as PortfolioData;
    if (!parsed || !parsed.profile || !Array.isArray(parsed.projects)) {
      throw new Error('Invalid portfolio store');
    }
    return parsed;
  } catch {
    fs.writeFileSync(PORTFOLIO_FILE, JSON.stringify(DEFAULT_PORTFOLIO_DATA, null, 2), 'utf8');
    return structuredClone(DEFAULT_PORTFOLIO_DATA);
  }
}

function writePortfolio(data: PortfolioData): void {
  ensureDirectories();
  const tempPath = `${PORTFOLIO_FILE}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tempPath, PORTFOLIO_FILE);
}

function signSessionToken(secret: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      role: 'admin',
      exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(token: string | undefined, secret: string): boolean {
  if (!token || !token.includes('.')) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length) return false;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return false;

  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
    };
    return decoded.role === 'admin' && typeof decoded.exp === 'number' && decoded.exp > Date.now();
  } catch {
    return false;
  }
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = decodeURIComponent(part.slice(idx + 1).trim());
    out[key] = val;
  }
  return out;
}

function extractToken(req: Request): string | undefined {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  const cookies = parseCookies(req.headers.cookie);
  return cookies[COOKIE_NAME];
}

function isAuthenticated(req: Request): boolean {
  const store = getOrCreateAuthStore();
  return verifySessionToken(extractToken(req), store.sessionSecret);
}

function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (!isAuthenticated(req)) {
    res.status(401).json({ error: 'CMS authentication required.' });
    return;
  }
  next();
}

function sanitizeDraftInput(body: unknown): ProjectDraftInput | null {
  if (!body || typeof body !== 'object') return null;
  const b = body as Record<string, unknown>;
  return {
    title: typeof b.title === 'string' ? b.title.trim() : '',
    subtitle: typeof b.subtitle === 'string' ? b.subtitle.trim() : '',
    category:
      b.category === 'Computer Vision' ||
      b.category === 'NLP & LLMs' ||
      b.category === 'Time Series & RL' ||
      b.category === 'Systems & Tooling'
        ? b.category
        : 'Systems & Tooling',
    year: typeof b.year === 'string' ? b.year.trim() : '',
    featured: Boolean(b.featured),
    status: b.status === 'draft' ? 'draft' : 'published',
    coverImage: typeof b.coverImage === 'string' ? b.coverImage.trim() : '',
    summary: typeof b.summary === 'string' ? b.summary.trim() : '',
    architectureNotes: typeof b.architectureNotes === 'string' ? b.architectureNotes.trim() : '',
    techStack: Array.isArray(b.techStack)
      ? b.techStack
          .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
          .map((item) => item.trim().slice(0, 40))
          .slice(0, 12)
      : [],
    metrics: Array.isArray(b.metrics)
      ? b.metrics
          .filter(
            (m): m is { label: string; value: string } =>
              Boolean(m) &&
              typeof m === 'object' &&
              typeof (m as Record<string, unknown>).label === 'string' &&
              typeof (m as Record<string, unknown>).value === 'string' &&
              String((m as Record<string, unknown>).label).trim().length > 0 &&
              String((m as Record<string, unknown>).value).trim().length > 0
          )
          .map((m) => ({
            label: m.label.trim().slice(0, 40),
            value: m.value.trim().slice(0, 32),
          }))
          .slice(0, 6)
      : [],
    demoType:
      b.demoType === 'vision-classifier' ||
      b.demoType === 'semantic-rag' ||
      b.demoType === 'token-sampling' ||
      b.demoType === 'anomaly-detector' ||
      b.demoType === 'iframe-embed' ||
      b.demoType === 'none'
        ? b.demoType
        : 'none',
    liveDemoUrl: typeof b.liveDemoUrl === 'string' ? b.liveDemoUrl.trim() : '',
    repoUrl: typeof b.repoUrl === 'string' ? b.repoUrl.trim() : '',
    paperUrl: typeof b.paperUrl === 'string' ? b.paperUrl.trim() : '',
  };
}

async function startServer(): Promise<void> {
  ensureDirectories();
  getOrCreateAuthStore();
  readPortfolio();

  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '6mb' }));
  app.use('/uploads', express.static(UPLOADS_DIR));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.get('/api/portfolio', (req, res) => {
    const data = readPortfolio();
    const authed = isAuthenticated(req);
    const projects = authed
      ? data.projects
      : data.projects.filter((project) => project.status === 'published');

    res.json({
      profile: data.profile,
      projects,
    });
  });

  app.get('/api/auth/session', (req, res) => {
    const authed = isAuthenticated(req);
    res.json({
      authenticated: authed,
      usingDefaultPasscode: !process.env.CMS_PASSCODE,
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const passcode =
      req.body && typeof req.body.passcode === 'string' ? req.body.passcode : '';
    if (!passcode) {
      res.status(400).json({ error: 'Passcode is required.' });
      return;
    }

    const store = getOrCreateAuthStore();
    const candidateHash = hashPasscode(passcode, store.passcodeSalt);
    const a = Buffer.from(candidateHash, 'hex');
    const b = Buffer.from(store.passcodeHash, 'hex');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      res.status(401).json({ error: 'Invalid studio passcode.' });
      return;
    }

    const token = signSessionToken(store.sessionSecret);
    res.cookie(COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 1000 * 60 * 60 * 24 * 7,
    });
    res.json({ authenticated: true, token });
  });

  app.post('/api/auth/logout', (_req, res) => {
    res.clearCookie(COOKIE_NAME, { path: '/' });
    res.json({ authenticated: false });
  });

  app.post('/api/auth/passcode', requireAuth, (req, res) => {
    const nextPasscode =
      req.body && typeof req.body.newPasscode === 'string' ? req.body.newPasscode.trim() : '';
    if (nextPasscode.length < 6 || nextPasscode.length > 64) {
      res.status(400).json({ error: 'New passcode must be between 6 and 64 characters.' });
      return;
    }

    const store = getOrCreateAuthStore();
    const newSalt = crypto.randomBytes(16).toString('hex');
    const updated: AuthStore = {
      passcodeSalt: newSalt,
      passcodeHash: hashPasscode(nextPasscode, newSalt),
      sessionSecret: store.sessionSecret,
    };
    fs.writeFileSync(AUTH_FILE, JSON.stringify(updated, null, 2), 'utf8');
    res.json({ updated: true });
  });

  app.post('/api/upload', requireAuth, (req, res) => {
    const dataUrl = req.body && typeof req.body.dataUrl === 'string' ? req.body.dataUrl : '';
    const match = /^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,([A-Za-z0-9+/=]+)$/.exec(
      dataUrl
    );
    if (!match) {
      res.status(400).json({ error: 'Unsupported image format. Upload PNG, JPG, WEBP, or GIF.' });
      return;
    }

    const mime = match[1];
    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length > 4 * 1024 * 1024) {
      res.status(400).json({ error: 'Image size cannot exceed 4 MB.' });
      return;
    }

    const ext = mime === 'image/jpeg' || mime === 'image/jpg' ? 'jpg' : mime.split('/')[1];
    const filename = `${crypto.randomUUID()}.${ext}`;
    fs.writeFileSync(path.join(UPLOADS_DIR, filename), buffer);
    res.status(201).json({ url: `/uploads/${filename}` });
  });

  app.post('/api/projects', requireAuth, (req, res) => {
    const draft = sanitizeDraftInput(req.body);
    if (!draft) {
      res.status(400).json({ error: 'Invalid project payload.' });
      return;
    }
    const validation = validateProjectDraft(draft);
    if (!validation.valid) {
      res.status(400).json({ error: 'Validation failed.', errors: validation.errors });
      return;
    }

    const data = readPortfolio();
    const baseId = slugifyProjectId(draft.title);
    let candidateId = baseId;
    let counter = 2;
    while (data.projects.some((p) => p.id === candidateId)) {
      candidateId = `${baseId}-${counter}`;
      counter += 1;
    }

    const now = new Date().toISOString();
    const newProject: PortfolioProject = {
      id: candidateId,
      ...draft,
      createdAt: now,
      updatedAt: now,
    };

    data.projects.unshift(newProject);
    writePortfolio(data);
    res.status(201).json({ project: newProject });
  });

  app.patch('/api/projects/:id', requireAuth, (req, res) => {
    const projectId = String(req.params.id || '');
    const data = readPortfolio();
    const idx = data.projects.findIndex((p) => p.id === projectId);
    if (idx === -1) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }

    const existing = data.projects[idx];
    const merged: ProjectDraftInput = {
      title: typeof req.body?.title === 'string' ? req.body.title.trim() : existing.title,
      subtitle:
        typeof req.body?.subtitle === 'string' ? req.body.subtitle.trim() : existing.subtitle,
      category: req.body?.category ?? existing.category,
      year: typeof req.body?.year === 'string' ? req.body.year.trim() : existing.year,
      featured:
        typeof req.body?.featured === 'boolean' ? req.body.featured : existing.featured,
      status: req.body?.status === 'draft' || req.body?.status === 'published'
        ? req.body.status
        : existing.status,
      coverImage:
        typeof req.body?.coverImage === 'string'
          ? req.body.coverImage.trim()
          : existing.coverImage,
      summary: typeof req.body?.summary === 'string' ? req.body.summary.trim() : existing.summary,
      architectureNotes:
        typeof req.body?.architectureNotes === 'string'
          ? req.body.architectureNotes.trim()
          : existing.architectureNotes,
      techStack: Array.isArray(req.body?.techStack)
        ? sanitizeDraftInput({ ...existing, ...req.body })?.techStack ?? existing.techStack
        : existing.techStack,
      metrics: Array.isArray(req.body?.metrics)
        ? sanitizeDraftInput({ ...existing, ...req.body })?.metrics ?? existing.metrics
        : existing.metrics,
      demoType: req.body?.demoType ?? existing.demoType,
      liveDemoUrl:
        typeof req.body?.liveDemoUrl === 'string'
          ? req.body.liveDemoUrl.trim()
          : existing.liveDemoUrl,
      repoUrl: typeof req.body?.repoUrl === 'string' ? req.body.repoUrl.trim() : existing.repoUrl,
      paperUrl:
        typeof req.body?.paperUrl === 'string' ? req.body.paperUrl.trim() : existing.paperUrl,
    };

    const sanitized = sanitizeDraftInput(merged);
    if (!sanitized) {
      res.status(400).json({ error: 'Invalid update payload.' });
      return;
    }
    const validation = validateProjectDraft(sanitized);
    if (!validation.valid) {
      res.status(400).json({ error: 'Validation failed.', errors: validation.errors });
      return;
    }

    const updated: PortfolioProject = {
      ...existing,
      ...sanitized,
      updatedAt: new Date().toISOString(),
    };
    data.projects[idx] = updated;
    writePortfolio(data);
    res.json({ project: updated });
  });

  app.delete('/api/projects/:id', requireAuth, (req, res) => {
    const projectId = String(req.params.id || '');
    const data = readPortfolio();
    const nextProjects = data.projects.filter((p) => p.id !== projectId);
    if (nextProjects.length === data.projects.length) {
      res.status(404).json({ error: 'Project not found.' });
      return;
    }
    data.projects = nextProjects;
    writePortfolio(data);
    res.json({ deleted: true, id: projectId });
  });

  app.put('/api/profile', requireAuth, (req, res) => {
    const b = (req.body || {}) as Partial<ProfileSettings>;
    if (!b.ownerName || b.ownerName.trim().length < 2 || !b.heroHeadline || b.heroHeadline.trim().length < 8) {
      res.status(400).json({ error: 'Owner name and hero headline are required.' });
      return;
    }
    const data = readPortfolio();
    const updatedProfile: ProfileSettings = {
      ownerName: b.ownerName.trim().slice(0, 80),
      roleTitle: (b.roleTitle || data.profile.roleTitle).trim().slice(0, 120),
      location: (b.location || data.profile.location).trim().slice(0, 80),
      heroHeadline: b.heroHeadline.trim().slice(0, 220),
      heroSummary: (b.heroSummary || data.profile.heroSummary).trim().slice(0, 600),
      aboutHeading: (b.aboutHeading || data.profile.aboutHeading).trim().slice(0, 200),
      aboutBody: (b.aboutBody || data.profile.aboutBody).trim().slice(0, 800),
      email: (b.email || data.profile.email).trim().slice(0, 120),
      githubUrl: (b.githubUrl ?? data.profile.githubUrl).trim().slice(0, 300),
      linkedinUrl: (b.linkedinUrl ?? data.profile.linkedinUrl).trim().slice(0, 300),
      heroImage: (b.heroImage || data.profile.heroImage).trim().slice(0, 400),
    };
    data.profile = updatedProfile;
    writePortfolio(data);
    res.json({ profile: updatedProfile });
  });

  app.post('/api/import', requireAuth, (req, res) => {
    const payload = req.body as Partial<PortfolioData>;
    if (!payload || !payload.profile || !Array.isArray(payload.projects)) {
      res.status(400).json({ error: 'Invalid backup JSON structure.' });
      return;
    }
    const cleanedProjects: PortfolioProject[] = [];
    for (const raw of payload.projects.slice(0, 50)) {
      const sanitized = sanitizeDraftInput(raw);
      if (!sanitized) continue;
      const validation = validateProjectDraft(sanitized);
      if (!validation.valid) continue;
      cleanedProjects.push({
        id: typeof raw.id === 'string' && raw.id ? slugifyProjectId(raw.id) : slugifyProjectId(sanitized.title),
        ...sanitized,
        createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }
    if (cleanedProjects.length === 0) {
      res.status(400).json({ error: 'No valid projects found in backup file.' });
      return;
    }

    const current = readPortfolio();
    const nextData: PortfolioData = {
      profile: {
        ...current.profile,
        ...payload.profile,
      },
      projects: cleanedProjects,
    };
    writePortfolio(nextData);
    res.json({ importedCount: cleanedProjects.length, data: nextData });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Portfolio server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
