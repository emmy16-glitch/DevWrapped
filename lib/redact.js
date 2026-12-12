import { skillSignals } from './analytics.js';

// Apply the owner's explicit public-sharing choices before persisting a report.
// Never rely on the client to hide fields after a report has been fetched.
export function redactReport(report, choices = {}) {
  const visibility = {
    projects: choices.projects !== false,
    commits: choices.commits === true && choices.projects !== false,
    skills: choices.skills !== false,
  };
  const copy = structuredClone(report);
  copy.visibility = visibility;
  copy.publicSummary = {
    repositories: report.repos?.length || 0,
    skills: report.skills?.length || 0,
    stars: (report.repos || []).reduce((sum, repo) => sum + (Number(repo.stars) || 0), 0),
  };
  delete copy.aiConsent;

  if (!visibility.projects) {
    copy.repos = [];
    copy.categories = [];
    copy.monthly = copy.monthly.map((month) => ({
      ...month,
      skills: visibility.skills
        ? skillSignals(month.repos || []).map((skill) => ({ ...skill, evidence: [], projects: 0, level: 'Technology signal detected' }))
        : [],
      repos: [],
      keyCommits: [],
      repoDetail: false,
      commitDetail: false,
    }));
    // Keep technology names only when selected, but remove repository-level evidence.
    if (visibility.skills) copy.skills = copy.skills.map((skill) => ({ ...skill, evidence: [], projects: 0, level: 'Technology signal detected' }));
  }

  if (!visibility.commits) {
    copy.monthly = copy.monthly.map((month) => ({ ...month, keyCommits: [], commitDetail: false }));
  }

  if (!visibility.skills) {
    copy.skills = [];
    copy.languages = [];
    copy.repos = copy.repos.map((repo) => ({ ...repo, language: null, signals: [] }));
    copy.monthly = copy.monthly.map((month) => ({ ...month, skills: [], repos: month.repos.map((repo) => ({ ...repo, language: null, signals: [] })) }));
  }

  // AI narrative can repeat hidden project or technology names, so omit it whenever
  // the owner hides either source category rather than trying to redact generated prose.
  if (!visibility.projects || !visibility.skills) copy.ai = null;
  return copy;
}
