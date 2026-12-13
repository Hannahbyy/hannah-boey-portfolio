export type ProjectCategory =
  | 'Computer Vision'
  | 'NLP & LLMs'
  | 'Time Series & RL'
  | 'Systems & Tooling';

export type ProjectStatus = 'published' | 'draft';

export type DemoType =
  | 'vision-classifier'
  | 'semantic-rag'
  | 'token-sampling'
  | 'anomaly-detector'
  | 'iframe-embed'
  | 'none';

export interface ProjectMetric {
  label: string;
  value: string;
}

export interface PortfolioProject {
  id: string;
  title: string;
  subtitle: string;
  category: ProjectCategory;
  year: string;
  featured: boolean;
  status: ProjectStatus;
  coverImage: string;
  summary: string;
  architectureNotes: string;
  techStack: string[];
  metrics: ProjectMetric[];
  demoType: DemoType;
  liveDemoUrl: string;
  repoUrl: string;
  paperUrl: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProfileSettings {
  ownerName: string;
  roleTitle: string;
  location: string;
  heroHeadline: string;
  heroSummary: string;
  aboutHeading: string;
  aboutBody: string;
  email: string;
  githubUrl: string;
  linkedinUrl: string;
  heroImage: string;
}

export interface PortfolioData {
  profile: ProfileSettings;
  projects: PortfolioProject[];
}

export interface ProjectDraftInput {
  title: string;
  subtitle: string;
  category: ProjectCategory;
  year: string;
  featured: boolean;
  status: ProjectStatus;
  coverImage: string;
  summary: string;
  architectureNotes: string;
  techStack: string[];
  metrics: ProjectMetric[];
  demoType: DemoType;
  liveDemoUrl: string;
  repoUrl: string;
  paperUrl: string;
}

export const PROJECT_CATEGORIES: readonly ProjectCategory[] = [
  'Computer Vision',
  'NLP & LLMs',
  'Time Series & RL',
  'Systems & Tooling',
] as const;

export const DEMO_TYPE_OPTIONS: readonly { value: DemoType; label: string; description: string }[] = [
  {
    value: 'vision-classifier',
    label: 'Vision Edge & Attention Lab',
    description: 'Interactive client-side Sobel edge convolution and spatial region confidence inspector.',
  },
  {
    value: 'semantic-rag',
    label: 'Semantic Vector Search Lab',
    description: 'Live TF-IDF cosine retrieval playground with ranked passage scoring.',
  },
  {
    value: 'token-sampling',
    label: 'Token Probability & Temperature Lab',
    description: 'Interactive softmax temperature scaling and Top-K autoregressive sampler.',
  },
  {
    value: 'anomaly-detector',
    label: 'Streaming Z-Score Anomaly Lab',
    description: 'Real-time signal threshold monitor with synthetic spike and drift injection.',
  },
  {
    value: 'iframe-embed',
    label: 'External Live Demo URL (Embed)',
    description: 'Embed an external Hugging Face Space, Gradio, Streamlit, or web deployment.',
  },
  {
    value: 'none',
    label: 'Case Study Only',
    description: 'Present architecture notes, metrics, and repository links without an interactive sandbox.',
  },
] as const;
