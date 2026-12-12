// FICTIONAL demo report. Every name, number and commit message below is invented and labelled as a demo in the UI.
import { prepareReport } from './analytics.js';
import { buildMonthly } from './monthly.js';

export const sample = () => {
  const days = [];
  for (let i = 0; i < 345; i++) {
    const date = new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10);
    days.push({ date, contributionCount: i % 7 === 0 ? 0 : (i * 17 + Math.floor(i / 13)) % 12 });
  }
  const repos = [
    { name: 'demo/atlas', url: 'https://github.com/demo/atlas', description: 'A map-first travel planning app (fictional)', language: 'TypeScript', commits: 125, pullRequests: 8, issues: 3, reviews: 2, activity: 138, relationship: 'Created in 2026', stars: 12, topics: ['maps'], signals: ['react', 'typescript', 'pg', '.github/workflows'] },
    { name: 'demo/agent-lab', url: 'https://github.com/demo/agent-lab', description: 'Experiments with AI workflows (fictional)', language: 'Python', commits: 84, pullRequests: 5, issues: 2, reviews: 1, activity: 92, relationship: 'Created in 2026', stars: 6, topics: ['llm'], signals: ['openai', 'pytest'] },
    { name: 'demo/ledger', url: 'https://github.com/demo/ledger', description: 'A payment analytics prototype (fictional)', language: 'TypeScript', commits: 61, pullRequests: 4, issues: 1, reviews: 0, activity: 66, relationship: 'Owned / contributed', stars: 3, topics: [], signals: ['typescript', 'viem', 'dockerfile'] },
  ];
  const report = prepareReport({
    user: { login: 'demo-builder', name: 'Demo Builder', avatar: null, url: 'https://github.com/demo-builder' },
    days, repos,
    counts: { commits: 270, pullRequests: 42, issues: 18, reviews: 12 },
    asOf: '2026-12-11',
    coverage: 'This is a fictional demo report. It uses invented repositories, counts and commit messages and says nothing about any real person.',
  });
  const raw = { complete: true, byMonth: {} };
  const msgs = ['Add trip timeline view', 'Refactor planner state', 'Fix offline sync edge case', 'Introduce shared UI kit', 'Speed up map tiles'];
  const keyCommits = { complete: true, byMonth: {} };
  for (let m = 0; m < 12; m++) {
    const inMonth = days.filter(d => d.date.startsWith(`2026-${String(m + 1).padStart(2, '0')}`));
    const total = inMonth.reduce((a, d) => a + d.contributionCount, 0);
    const active = repos.slice(0, 1 + (m % 3));
    raw.byMonth[m] = {
      commits: Math.round(total * 0.7), pullRequests: Math.round(total * 0.1), issues: Math.round(total * 0.05), reviews: Math.round(total * 0.05),
      repos: active.map((r, j) => ({ name: r.name, commits: Math.max(1, Math.round(total * (0.5 - j * 0.12))), pullRequests: j === 0 ? 1 : 0, issues: 0, reviews: 0 })),
    };
    keyCommits.byMonth[m] = active.map((r, j) => ({ repo: r.name, oid: (m * 7 + j * 3 + 1).toString(16).padStart(7, 'a0b1c2d'), message: msgs[(m + j) % msgs.length], date: `2026-${String(m + 1).padStart(2, '0')}-${String(3 + j * 6).padStart(2, '0')}`, additions: 120 + m * 9 + j * 31, deletions: 14 + j * 5, url: r.url }));
  }
  report.monthly = buildMonthly({ days, raw, keyCommits, repos: report.repos, asOf: report.asOf });
  report.ai = { archetype: 'The Builder', story: 'A fictional demo year: ideas became prototypes, and prototypes became tools. This story is invented sample data.', projects: [], chapters: [], roadmap: ['Pick one prototype to deepen and document.', 'Write down what you learned.', 'Share a project with a friend.'] };
  report.sample = true;
  return report;
};
