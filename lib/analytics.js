export const YEAR = 2026;

const CATEGORY_RULES = [
  { category: 'AI & Agents', terms: ['openai', 'anthropic', 'langchain', 'llama', 'transformers', 'tensorflow', 'pytorch', 'genai', 'llm', 'ai-agent', 'agentic'] },
  { category: 'Web3 & Blockchain', terms: ['solana', 'sui', 'ethers', 'viem', 'web3', 'hardhat', 'foundry', 'anchor', 'solidity', 'blockchain', 'defi', 'nft'] },
  { category: 'Cybersecurity', terms: ['security', 'pentest', 'penetration', 'vulnerability', 'owasp', 'burp', 'nmap', 'cryptography', 'threat', 'siem'] },
  { category: 'Games & Interactive', terms: ['game', 'three.js', 'threejs', 'phaser', 'babylon', 'unity', 'unreal', 'playcanvas', 'godot'] },
  { category: 'Mobile', terms: ['react-native', 'expo', 'flutter', 'swift', 'kotlin', 'android', 'ios', 'mobile'] },
  { category: 'Data & Analytics', terms: ['pandas', 'numpy', 'spark', 'dbt', 'airflow', 'analytics', 'data pipeline', 'jupyter', 'scikit'] },
  { category: 'Developer Tools', terms: ['cli', 'developer tool', 'sdk', 'compiler', 'linter', 'formatter', 'monorepo', 'playwright', 'vite', 'eslint', 'webpack', 'testing'] },
  { category: 'Web Applications', terms: ['react', 'next.js', 'nextjs', 'vue', 'svelte', 'angular', 'tailwind', 'frontend', 'website', 'web app', 'dashboard', 'express'] },
];

const SKILL_GROUPS = {
  React: ['react', 'next', 'react-dom', 'react-native'],
  Vue: ['vue', 'nuxt'],
  Svelte: ['svelte', '@sveltejs/kit'],
  TypeScript: ['typescript'],
  'Node.js': ['express', 'fastify', 'koa', 'nestjs', '@nestjs/core'],
  PostgreSQL: ['pg', 'postgres', '@netlify/database'],
  Testing: ['vitest', 'jest', 'playwright', '@playwright/test', 'pytest', 'cypress'],
  'AI integration': ['openai', '@anthropic-ai/sdk', 'langchain', 'ai', '@google/genai', 'transformers'],
  Blockchain: ['ethers', 'viem', 'web3', '@solana/web3.js', '@mysten/sui', 'hardhat', 'anchor'],
  Python: ['python', 'fastapi', 'django', 'flask'],
  Docker: ['dockerfile'],
  'CI/CD': ['.github/workflows'],
  'Tailwind CSS': ['tailwindcss'],
  'Database ORM': ['prisma', '@prisma/client', 'drizzle-orm', 'sequelize', 'typeorm'],
  'Cloud & Infrastructure': ['aws-sdk', '@aws-sdk', 'cloudflare', 'wrangler', 'terraform', 'pulumi', 'vercel', 'netlify'],
  'API development': ['graphql', '@apollo/server', 'trpc', 'axios', 'openapi', 'swagger'],
  'Mobile development': ['react-native', 'expo', 'flutter'],
  'Observability': ['sentry', '@opentelemetry', 'datadog', 'prom-client'],
  Cybersecurity: ['helmet', 'jose', 'jsonwebtoken', 'bcrypt', 'argon2', 'passport', 'otplib', 'speakeasy', 'express-rate-limit', 'tweetnacl', 'libsodium-wrappers'],
  'Game development': ['three', 'three.js', 'phaser', 'pixi.js', '@babylonjs/core', 'playcanvas', 'godot'],
  'DevOps & deployment': ['docker', 'dockerode', '@pulumi/pulumi', 'aws-cdk', 'serverless', 'wrangler'],
};

function repoText(repo) {
  return [repo.name, repo.description, repo.language, ...(repo.topics || []), ...(repo.signals || [])]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

export function categorizeProject(repo) {
  const text = repoText(repo);
  for (const rule of CATEGORY_RULES) {
    const matched = rule.terms.find(term => text.includes(term));
    if (matched) return { category: rule.category, basis: matched };
  }
  return { category: 'Other', basis: 'Insufficient public metadata for a narrower category' };
}

export function summarize(days = []) {
  const valid = days.filter(day => typeof day?.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day.date) && day.date.startsWith(`${YEAR}-`));
  const sorted = [...new Map(valid.map(day => [day.date, day])).values()].sort((a, b) => a.date.localeCompare(b.date));
  const months = Array(12).fill(0);
  let streak = 0;
  let longest = 0;
  let previous = null;
  let active = 0;
  let best = null;

  for (const day of sorted) {
    const count = Math.max(0, Number(day.contributionCount) || 0);
    const month = Number(day.date.slice(5, 7)) - 1;
    if (month >= 0 && month < 12) months[month] += count;
    const consecutive = previous && Date.parse(`${day.date}T00:00:00Z`) - Date.parse(`${previous}T00:00:00Z`) === 86400000;
    streak = count > 0 ? (consecutive ? streak + 1 : 1) : 0;
    if (count > 0) active++;
    longest = Math.max(longest, streak);
    if (count > 0 && (!best || count > best.contributionCount)) best = { ...day, contributionCount: count };
    previous = day.date;
  }

  return { total: months.reduce((sum, value) => sum + value, 0), months, longest, active, best, days: sorted };
}

export function skillSignals(repos = []) {
  const result = new Map();
  const add = (name, repo, signal) => {
    const evidence = result.get(name) || [];
    if (!evidence.some(item => item.repo === repo.name && item.signal === signal)) {
      evidence.push({ repo: repo.name, url: repo.url, signal });
    }
    result.set(name, evidence);
  };

  for (const repo of repos) {
    if (repo.language) add(repo.language, repo, 'Primary repository language');
    const signals = new Set((repo.signals || []).map(value => String(value).toLowerCase()));
    for (const [skill, keys] of Object.entries(SKILL_GROUPS)) {
      for (const key of keys) {
        if ([...signals].some(signal => signal === key || signal.startsWith(`${key}/`) || signal.startsWith(`${key}-`))) add(skill, repo, `Detected ${key}`);
      }
    }
  }

  return [...result.entries()]
    .map(([name, evidence]) => {
      // One repository can produce several evidence rows; count distinct repositories.
      const projects = new Set(evidence.map(item => item.repo)).size;
      return {
        name,
        evidence,
        projects,
        level: projects >= 3 ? 'Seen across 3+ projects' : projects === 2 ? 'Seen across 2 projects' : 'Seen in 1 project',
      };
    })
    .sort((a, b) => b.evidence.length - a.evidence.length || a.name.localeCompare(b.name));
}

export function prepareReport({ user, days = [], repos = [], counts = {}, asOf, coverage }) {
  const stats = summarize(days);
  const projects = repos.map(repo => ({ ...repo, ...categorizeProject(repo) }));
  const skills = skillSignals(projects);
  const languages = {};
  for (const repo of projects) {
    if (repo.language) languages[repo.language] = (languages[repo.language] || 0) + 1;
  }

  return {
    year: YEAR,
    user,
    asOf,
    stats,
    counts,
    repos: projects,
    skills,
    languages: Object.entries(languages).sort((a, b) => b[1] - a[1]),
    categories: Object.entries(projects.reduce((acc, repo) => {
      acc[repo.category] = (acc[repo.category] || 0) + 1;
      return acc;
    }, {})).sort((a, b) => b[1] - a[1]),
    coverage,
    ai: null,
  };
}
