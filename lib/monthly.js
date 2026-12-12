// Monthly evidence for the twelve-month journey.
// Everything here is derived from dated GitHub data: the contribution calendar (daily counts),
// per-month contributionsCollection queries (repository-level counts) and dated commit history.
// Nothing is inferred from annual totals.
import { YEAR } from './analytics.js';

const pad = n => String(n).padStart(2, '0');
const TYPES = [
  ['commitContributionsByRepository', 'commits'],
  ['pullRequestContributionsByRepository', 'pullRequests'],
  ['issueContributionsByRepository', 'issues'],
  ['pullRequestReviewContributionsByRepository', 'reviews'],
];

export function monthRange(m, to) {
  const start = Date.UTC(YEAR, m, 1);
  const limit = Date.parse(to);
  if (start > limit) return null;
  const end = Math.min(Date.UTC(YEAR, m + 1, 1) - 1000, limit);
  return { from: new Date(start).toISOString(), to: new Date(end).toISOString() };
}

export async function fetchMonthlyContributions(github, login, token, to) {
  const parts = [];
  for (let m = 0; m < 12; m++) {
    const r = monthRange(m, to);
    if (!r) continue;
    const by = TYPES.map(([field]) => `${field}(maxRepositories:25){repository{nameWithOwner isPrivate} contributions(first:1){totalCount}}`).join(' ');
    parts.push(`m${m}:contributionsCollection(from:"${r.from}",to:"${r.to}"){totalCommitContributions totalPullRequestContributions totalIssueContributions totalPullRequestReviewContributions totalRepositoryContributions ${by}}`);
  }
  const byMonth = {};
  try {
    const { data } = await github('/graphql', token, { query: `query($login:String!){user(login:$login){${parts.join('\n')}}}`, variables: { login } });
    for (let m = 0; m < 12; m++) {
      const c = data.user?.[`m${m}`];
      if (!c) continue;
      const repos = new Map();
      for (const [field, key] of TYPES) {
        for (const item of c[field] || []) {
          if (!item.repository || item.repository.isPrivate) continue;
          const entry = repos.get(item.repository.nameWithOwner) || { name: item.repository.nameWithOwner, commits: 0, pullRequests: 0, issues: 0, reviews: 0 };
          entry[key] += Number(item.contributions?.totalCount) || 0;
          repos.set(entry.name, entry);
        }
      }
      byMonth[m] = {
        commits: c.totalCommitContributions, pullRequests: c.totalPullRequestContributions,
        issues: c.totalIssueContributions, reviews: c.totalPullRequestReviewContributions,
        repositoryContributions: c.totalRepositoryContributions,
        repos: [...repos.values()].sort((a, b) => (b.commits + b.pullRequests + b.issues + b.reviews) - (a.commits + a.pullRequests + a.issues + a.reviews)),
      };
    }
    return { complete: true, byMonth };
  } catch {
    return { complete: false, byMonth: {} };
  }
}

export async function fetchKeyCommits(github, token, userId, raw, to) {
  const aliases = [];
  const meta = {};
  for (const [key, month] of Object.entries(raw.byMonth)) {
    const m = Number(key);
    const r = monthRange(m, to);
    if (!r) continue;
    month.repos.filter(repo => repo.commits > 0).slice(0, 3).forEach((repo, j) => {
      const [owner, name] = repo.name.split('/');
      const alias = `k${m}_${j}`;
      meta[alias] = { month: m, repo: repo.name };
      aliases.push(`${alias}:repository(owner:${JSON.stringify(owner)},name:${JSON.stringify(name)}){isPrivate defaultBranchRef{target{... on Commit{history(first:20,since:${JSON.stringify(r.from)},until:${JSON.stringify(r.to)},author:{id:${JSON.stringify(userId)}}){nodes{oid messageHeadline committedDate additions deletions url}}}}}}`);
    });
  }
  const byMonth = {};
  if (!aliases.length || !userId) return { complete: Boolean(userId) && Boolean(raw.complete), byMonth };
  try {
    const { data } = await github('/graphql', token, { query: `{${aliases.join('\n')}}` });
    for (const [alias, info] of Object.entries(meta)) {
      const repo = data[alias];
      if (!repo || repo.isPrivate) continue;
      for (const n of repo.defaultBranchRef?.target?.history?.nodes || []) {
        (byMonth[info.month] ||= []).push({ repo: info.repo, oid: n.oid, message: String(n.messageHeadline || '').slice(0, 140), date: String(n.committedDate || '').slice(0, 10), additions: n.additions, deletions: n.deletions, url: n.url });
      }
    }
    return { complete: true, byMonth };
  } catch {
    return { complete: false, byMonth: {} };
  }
}

export function buildMonthly({ days = [], raw = { byMonth: {}, complete: false }, keyCommits = { byMonth: {}, complete: false }, repos = [], asOf }) {
  const byName = new Map(repos.map(r => [r.name, r]));
  return Array.from({ length: 12 }, (_, m) => {
    const prefix = `${YEAR}-${pad(m + 1)}`;
    const available = `${prefix}-01` <= asOf;
    const monthDays = days.filter(d => d.date.startsWith(prefix));
    const weeks = [0, 0, 0, 0];
    let total = 0, activeDays = 0, busiest = null;
    for (const d of monthDays) {
      const count = Math.max(0, Number(d.contributionCount) || 0);
      total += count;
      if (count > 0) activeDays++;
      weeks[Math.min(3, Math.floor((Number(d.date.slice(8, 10)) - 1) / 7))] += count;
      if (count > 0 && (!busiest || count > busiest.count)) busiest = { date: d.date, count };
    }
    const entry = raw.byMonth[m];
    const monthRepos = (entry?.repos || []).map(item => {
      const base = byName.get(item.name);
      return {
        ...item,
        url: base?.url || `https://github.com/${item.name}`,
        description: base?.description || '',
        language: base?.language || null,
        stars: base?.stars ?? null,
        category: base?.category || null,
        signals: base?.signals || [],
      };
    });
    const commits = (keyCommits.byMonth[m] || [])
      .filter(c => (Number(c.additions) || 0) + (Number(c.deletions) || 0) <= 5000)
      .sort((a, b) => (b.additions + b.deletions) - (a.additions + a.deletions) || b.date.localeCompare(a.date))
      .slice(0, 3);
    return {
      month: m, available, total, activeDays, weeks, busiest,
      commits: entry?.commits ?? null, pullRequests: entry?.pullRequests ?? null,
      issues: entry?.issues ?? null, reviews: entry?.reviews ?? null,
      repositoryContributions: entry?.repositoryContributions ?? null,
      repos: monthRepos, keyCommits: commits,
      repoDetail: Boolean(entry), commitDetail: keyCommits.complete,
    };
  });
}
