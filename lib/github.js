import { prepareReport } from './analytics.js';
import { fetchMonthlyContributions, fetchKeyCommits, buildMonthly } from './monthly.js';

const API = 'https://api.github.com';

export async function github(path, token, body) {
  const response = await fetch(API + path, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'DevWrapped-2026',
      'X-GitHub-Api-Version': '2022-11-28',
      'Content-Type': 'application/json',
    },
    ...(body ? { method: 'POST', body: JSON.stringify(body) } : {}),
    signal: AbortSignal.timeout(12000),
  });

  if (!response.ok) {
    if (response.status === 403 || response.status === 429) throw Error('GitHub quota reached. Try again later.');
    if (response.status === 404) throw Error('GitHub user or repository not found.');
    throw Error(`GitHub returned ${response.status}.`);
  }

  const data = await response.json();
  if (data.errors) throw Error('GitHub could not return the requested contribution data.');
  return data;
}

const REPO = `nameWithOwner url description primaryLanguage{name} createdAt pushedAt stargazerCount isFork isPrivate owner{login} repositoryTopics(first:8){nodes{topic{name}}}`;
const CONTRIBUTION_TYPES = [
  ['commitContributionsByRepository', 'commits'],
  ['pullRequestContributionsByRepository', 'pullRequests'],
  ['issueContributionsByRepository', 'issues'],
  ['pullRequestReviewContributionsByRepository', 'reviews'],
];

function dependencyNames(text, kind) {
  if (!text) return [];
  if (kind === 'json') {
    try {
      const pkg = JSON.parse(text);
      return Object.keys({ ...pkg.dependencies, ...pkg.devDependencies, ...pkg.peerDependencies });
    } catch { return []; }
  }
  if (kind === 'requirements') {
    return text.split('\n').map(line => line.match(/^\s*([A-Za-z0-9_.-]+)/)?.[1]).filter(Boolean);
  }
  if (kind === 'pyproject') {
    const block = text.match(/dependencies\s*=\s*\[([\s\S]*?)\]/)?.[1] || '';
    return [...block.matchAll(/[\"']([A-Za-z0-9_.-]+)(?:\[[^\]]+\])?\s*(?:[<>=!~]|[\"'])/g)].map(match => match[1]);
  }
  if (kind === 'cargo') {
    const section = text.split(/\r?\n/);
    let inDependencies = false;
    const names = [];
    for (const line of section) {
      const heading = line.match(/^\s*\[([^\]]+)\]/)?.[1];
      if (heading) inDependencies = heading === 'dependencies' || heading.endsWith('.dependencies');
      if (inDependencies) {
        const name = line.match(/^\s*([A-Za-z0-9_-]+)\s*=/)?.[1];
        if (name) names.push(name);
      }
    }
    return names;
  }
  if (kind === 'go') {
    return text.split('\n').map(line => line.match(/^\s*([A-Za-z0-9._/-]+)\s+v[0-9]/)?.[1]).filter(Boolean);
  }
  if (kind === 'pom') {
    return [...text.matchAll(/<artifactId>\s*([^<]+)\s*<\/artifactId>/g)].map(match => match[1]);
  }
  if (kind === 'pubspec') {
    const section = text.split(/\r?\n/);
    let inDependencies = false;
    const names = [];
    for (const line of section) {
      if (/^(dependencies|dev_dependencies):\s*$/.test(line.trim())) { inDependencies = true; continue; }
      if (/^[^\s#][^:]*:\s*$/.test(line) && !/^\s/.test(line)) inDependencies = false;
      if (inDependencies) {
        const name = line.match(/^\s{2}([A-Za-z0-9_]+):/)?.[1];
        if (name) names.push(name);
      }
    }
    return names;
  }
  if (kind === 'composer') {
    try {
      const composer = JSON.parse(text);
      return Object.keys({ ...composer.require, ...composer['require-dev'] });
    } catch { return []; }
  }
  return [];
}

function mergeContribution(map, item, field, login) {
  const repo = item?.repository;
  if (!repo || repo.isPrivate) return;
  const current = map.get(repo.nameWithOwner) || {
    repo,
    commits: 0,
    pullRequests: 0,
    issues: 0,
    reviews: 0,
    relationship: repo.owner.login.toLowerCase() === login.toLowerCase() ? 'Owned by you' : 'Contributed to',
  };
  current[field] += Number(item.contributions?.totalCount) || 0;
  current.relationship = repo.owner.login.toLowerCase() === login.toLowerCase() ? 'Owned by you' : 'Contributed to';
  map.set(repo.nameWithOwner, current);
}

export async function getReport(login, token, onProgress = () => {}) {
  const from = '2026-01-01T00:00:00Z';
  const to = new Date(Math.min(Date.now(), Date.parse('2026-12-31T23:59:59Z'))).toISOString();
  const query = `query($login:String!,$from:DateTime!,$to:DateTime!){
    user(login:$login){
      id login name avatarUrl url bio
      contributionsCollection(from:$from,to:$to){
        totalCommitContributions totalPullRequestContributions totalIssueContributions totalPullRequestReviewContributions
        contributionCalendar{weeks{contributionDays{date contributionCount}}}
        commitContributionsByRepository(maxRepositories:100){repository{${REPO}} contributions(first:1){totalCount}}
        pullRequestContributionsByRepository(maxRepositories:100){repository{${REPO}} contributions(first:1){totalCount}}
        issueContributionsByRepository(maxRepositories:100){repository{${REPO}} contributions(first:1){totalCount}}
        pullRequestReviewContributionsByRepository(maxRepositories:100){repository{${REPO}} contributions(first:1){totalCount}}
      }
      repositories(first:100,ownerAffiliations:OWNER,privacy:PUBLIC,orderBy:{field:PUSHED_AT,direction:DESC}){
        pageInfo{hasNextPage}
        nodes{${REPO}}
      }
    }
  }`;

  const { data } = await github('/graphql', token, { query, variables: { login, from, to } });
  const user = data.user;
  if (!user) throw Error('GitHub user not found.');
  onProgress('connect', { user: { login: user.login, name: user.name || user.login, avatar: user.avatarUrl } });
  const collection = user.contributionsCollection;
  const repositoryMap = new Map();

  for (const repo of user.repositories.nodes) {
    if (!repo.isPrivate && !repo.isFork && repo.createdAt.slice(0, 4) === '2026' && repo.createdAt <= to) {
      repositoryMap.set(repo.nameWithOwner, {
        repo,
        commits: 0,
        pullRequests: 0,
        issues: 0,
        reviews: 0,
        relationship: 'Created in 2026',
      });
    }
  }

  for (const [source, target] of CONTRIBUTION_TYPES) {
    for (const item of collection[source] || []) mergeContribution(repositoryMap, item, target, user.login);
  }

  const all = [...repositoryMap.values()]
    .map(item => ({ ...item, activity: item.commits + item.pullRequests + item.issues + item.reviews }))
    .sort((a, b) => b.activity - a.activity || a.repo.nameWithOwner.localeCompare(b.repo.nameWithOwner));
  const sampled = all.slice(0, 24);
  onProgress('discover', { repos: all.slice(0, 40).map(item => ({ name: item.repo.nameWithOwner, description: (item.repo.description || '').slice(0, 140), language: item.repo.primaryLanguage?.name || null, stars: item.repo.stargazerCount, visibility: 'public' })), total: all.length });
  // Inspect only public dependency/config manifests from a bounded set of public repositories.
  const details = sampled.map(({ repo }, index) => {
    const [owner, name] = repo.nameWithOwner.split('/');
    return `r${index}:repository(owner:${JSON.stringify(owner)},name:${JSON.stringify(name)}){
      isPrivate
      pkg:object(expression:"HEAD:package.json"){... on Blob{text}}
      requirements:object(expression:"HEAD:requirements.txt"){... on Blob{text}}
      pyproject:object(expression:"HEAD:pyproject.toml"){... on Blob{text}}
      cargo:object(expression:"HEAD:Cargo.toml"){... on Blob{text}}
      go:object(expression:"HEAD:go.mod"){... on Blob{text}}
      pom:object(expression:"HEAD:pom.xml"){... on Blob{text}}
      pubspec:object(expression:"HEAD:pubspec.yaml"){... on Blob{text}}
      composer:object(expression:"HEAD:composer.json"){... on Blob{text}}
      docker:object(expression:"HEAD:Dockerfile"){oid}
      workflows:object(expression:"HEAD:.github/workflows"){oid}
    }`;
  }).join('\n');

  // Monthly activity and current public manifests are independent after discovery;
  // fetch them together to keep the serverless request comfortably inside its limit.
  const [monthlyRaw, metadata] = await Promise.all([
    fetchMonthlyContributions(github, login, token, to),
    details
      ? github('/graphql', token, { query: `{${details}}` }).then((result) => ({ data: result.data, complete: true })).catch(() => ({ data: {}, complete: false }))
      : Promise.resolve({ data: {}, complete: true }),
  ]);
  onProgress('activity', {});
  const extra = metadata.data;
  const metadataComplete = metadata.complete;
  onProgress('signals', {});
  const repos = all.map(({ repo, commits, pullRequests, issues, reviews, relationship, activity }, index) => {
    const detail = extra?.[`r${index}`];
    const signals = [];
    if (index < 24 && detail && !detail.isPrivate) {
      signals.push(
        ...dependencyNames(detail.pkg?.text, 'json'),
        ...dependencyNames(detail.requirements?.text, 'requirements'),
        ...dependencyNames(detail.pyproject?.text, 'pyproject'),
        ...dependencyNames(detail.cargo?.text, 'cargo'),
        ...dependencyNames(detail.go?.text, 'go'),
        ...dependencyNames(detail.pom?.text, 'pom'),
        ...dependencyNames(detail.pubspec?.text, 'pubspec'),
        ...dependencyNames(detail.composer?.text, 'composer'),
      );
      if (detail.docker) signals.push('dockerfile');
      if (detail.workflows) signals.push('.github/workflows');
    }
    return {
      name: repo.nameWithOwner,
      url: repo.url,
      description: (repo.description || '').slice(0, 260),
      language: repo.primaryLanguage?.name || null,
      commits,
      pullRequests,
      issues,
      reviews,
      activity,
      relationship,
      created: repo.createdAt.slice(0, 10),
      pushed: repo.pushedAt?.slice(0, 10),
      stars: repo.stargazerCount,
      topics: repo.repositoryTopics.nodes.map(node => node.topic.name),
      signals: [...new Set(signals.map(signal => String(signal).toLowerCase()))].slice(0, 120),
    };
  });

  const contributionDays = collection.contributionCalendar.weeks
    .flatMap(week => week.contributionDays)
    .filter(day => day.date >= from.slice(0, 10) && day.date <= to.slice(0, 10));

  const keyCommitsRaw = await fetchKeyCommits(github, token, user.id, monthlyRaw, to);
  onProgress('journey', {});
  const report = prepareReport({
    user: { login: user.login, name: user.name || user.login, avatar: user.avatarUrl, url: user.url, bio: user.bio || '' },
    days: contributionDays,
    repos,
    counts: {
      commits: collection.totalCommitContributions,
      pullRequests: collection.totalPullRequestContributions,
      issues: collection.totalIssueContributions,
      reviews: collection.totalPullRequestReviewContributions,
      repositoryContributions: collection.totalRepositoryContributions,
    },
    asOf: to.slice(0, 10),
    coverage: `Public repository activity: up to 100 repositories per contribution type and up to 100 owned public repositories created in 2026. ${metadataComplete ? Math.min(24, repos.length) : 0} repositories sampled for current dependency/config evidence. ${user.repositories.pageInfo.hasNextPage ? 'The owned repository list is truncated. ' : ''}Contribution totals and the calendar may include aggregate private/internal activity when GitHub exposes it; private repository details are never collected. Current dependency and config files are snapshots, not historical proof of when a skill was learned.`,
  });
  report.monthly = buildMonthly({ days: contributionDays, raw: monthlyRaw, keyCommits: keyCommitsRaw, repos: report.repos, asOf: to.slice(0, 10) });
  report.coverage += ' Monthly repository activity covers up to 25 public repositories per contribution type per month; key commits are sampled from the 3 most active public repositories each month (up to 20 recent commits per repository, authored by you).';
  onProgress('prepare', {});
  return report;
}
