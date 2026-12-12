export type Repo = {
  name: string; url: string; description: string; language: string | null;
  commits: number; pullRequests: number; issues: number; reviews: number; activity: number;
  relationship: string; created: string; pushed?: string; stars: number; topics: string[];
  signals: string[]; category: string; basis?: string;
};
export type MonthRepo = {
  name: string; url: string; description: string; language: string | null; stars: number | null;
  category: string | null; signals: string[]; commits: number; pullRequests: number; issues: number; reviews: number;
};
export type KeyCommit = { repo: string; oid: string; message: string; date: string; additions: number; deletions: number; url: string };
export type Monthly = {
  month: number; available: boolean; total: number; activeDays: number; weeks: number[];
  busiest: { date: string; count: number } | null;
  commits: number | null; pullRequests: number | null; issues: number | null; reviews: number | null; repositoryContributions?: number | null;
  repos: MonthRepo[]; keyCommits: KeyCommit[]; repoDetail: boolean; commitDetail: boolean; skills?: Skill[];
};
export type Skill = { name: string; level: string; projects: number; evidence: { repo: string; url: string; signal: string }[] };
export type Report = {
  year: number; asOf: string; sample?: boolean; connected?: boolean;
  user: { login: string; name: string; avatar: string | null; url?: string; bio?: string };
  stats: { total: number; months: number[]; longest: number; active: number; best: { date: string; contributionCount: number } | null };
  counts: { commits: number; pullRequests: number; issues: number; reviews: number; repositoryContributions?: number };
  repos: Repo[]; skills: Skill[]; languages: [string, number][]; categories: [string, number][];
  monthly: Monthly[]; coverage: string;
  ai: null | { archetype: string; story: string; projects: { name: string; category: string; summary: string }[]; chapters: { title: string; text: string }[]; roadmap: string[] };
  aiError?: string; publishError?: string; shareId?: string; aiConsent?: boolean;
  publicSummary?: { repositories: number; skills: number; stars: number };
  visibility?: { projects: boolean; commits: boolean; skills: boolean };
};
export type Chapter = {
  index: number; number: number; name: string; short: string; state: "future" | "empty" | "active";
  mo: Monthly; prev: Monthly | null; delta: number | null; title: string; narrative: string; insight: string;
  repos: MonthRepo[]; skills: Skill[]; stack?: string | null; asOf?: string;
};
export type Screen = "welcome" | "analysis" | "reveal" | "overview" | "map" | "chapter" | "share";
export type StageEvent = { type: "stage"; stage: string; user?: Report["user"]; repos?: { name: string; description: string; language: string | null; stars: number; visibility: string }[]; total?: number };
export type DiscoveredRepo = NonNullable<StageEvent["repos"]>[number];
