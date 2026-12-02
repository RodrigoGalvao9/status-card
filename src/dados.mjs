// Repository details are aggregated; repository names are never rendered in the card.
const repositoryFields = `
  name
  nameWithOwner
  isPrivate
  stargazerCount
  languages(first: 20, orderBy: { field: SIZE, direction: DESC }) {
    edges { size node { name color } }
  }`;

const profileQuery = `
query($login: String!, $cursor: String, $affiliations: [RepositoryAffiliation], $isFork: Boolean, $privacy: RepositoryPrivacy) {
  user(login: $login) {
    createdAt
    followers { totalCount }
    repositoriesContributedTo(first: 1) { totalCount }
    contributionsCollection {
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
      totalPullRequestReviewContributions
      contributionCalendar {
        totalContributions
        weeks { contributionDays { date contributionCount } }
      }
    }
    repositories(first: 100, after: $cursor, ownerAffiliations: $affiliations, isFork: $isFork, privacy: $privacy) {
      pageInfo { hasNextPage endCursor }
      nodes { ${repositoryFields} }
    }
  }
}`;

const contributionsQuery = `
query($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    contributionsCollection(from: $from, to: $to) {
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
      totalPullRequestReviewContributions
      contributionCalendar { totalContributions }
    }
  }
}`;

const extraRepositoryQuery = `
query($owner: String!, $name: String!) {
  repository(owner: $owner, name: $name) { isFork ${repositoryFields} }
}`;

const repositoryNamePattern = /^[\w.-]+\/[\w.-]+$/;
const datePattern = /^\d{4}-\d{2}-\d{2}$/;
const maxContributionWindowMs = 364 * 24 * 60 * 60 * 1000;

function parsePeriodDate(value, field, now) {
  if (field === 'inicio' && value === 'criacao') return 'criacao';
  if (field === 'fim' && value === 'agora') return now;
  if (typeof value !== 'string' || !datePattern.test(value)) {
    throw new Error(`periodoContribuicoes.${field} must be a YYYY-MM-DD date${field === 'inicio' ? ' or "criacao"' : ' or "agora"'}`);
  }

  const date = new Date(`${value}T${field === 'inicio' ? '00:00:00.000' : '23:59:59.999'}Z`);
  if (date.toISOString().slice(0, 10) !== value) {
    throw new Error(`Invalid periodoContribuicoes.${field} date: ${value}`);
  }
  return date;
}

function parseContributionPeriod(period, now = new Date()) {
  if (period === undefined) return null;
  if (!period || typeof period !== 'object' || Array.isArray(period)) {
    throw new Error('periodoContribuicoes must be an object with inicio and optional fim');
  }
  if (!Object.hasOwn(period, 'inicio')) {
    throw new Error('periodoContribuicoes.inicio is required');
  }

  const from = parsePeriodDate(period.inicio, 'inicio', now);
  const to = parsePeriodDate(period.fim ?? 'agora', 'fim', now);
  if (from instanceof Date && from > to) {
    throw new Error('periodoContribuicoes.inicio must not be after fim');
  }
  return { from, to };
}

function getContributionTotals(contributions) {
  const totals = {
    contribuicoes: contributions?.contributionCalendar?.totalContributions,
    commits: contributions?.totalCommitContributions,
    prs: contributions?.totalPullRequestContributions,
    issues: contributions?.totalIssueContributions,
    reviews: contributions?.totalPullRequestReviewContributions,
  };
  if (Object.values(totals).some((value) => !Number.isInteger(value) || value < 0)) {
    throw new Error('Invalid GraphQL response: contribution totals are missing or invalid');
  }
  return totals;
}

function getContributionDays(calendar) {
  if (!Array.isArray(calendar?.weeks)) {
    throw new Error('Invalid GraphQL response: contribution calendar days are missing');
  }
  return calendar.weeks.flatMap(({ contributionDays }) => {
    if (!Array.isArray(contributionDays)) {
      throw new Error('Invalid GraphQL response: contribution calendar week is invalid');
    }
    return contributionDays.map(({ date, contributionCount }) => {
      if (typeof date !== 'string' || !datePattern.test(date) || !Number.isInteger(contributionCount) || contributionCount < 0) {
        throw new Error('Invalid GraphQL response: contribution calendar day is invalid');
      }
      return { date, count: contributionCount };
    });
  });
}

function calculateStreaks(days, now = new Date()) {
  const counts = new Map(days.map(({ date, count }) => [date, count]));
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const formatDate = (time) => new Date(time).toISOString().slice(0, 10);
  let currentEnd = counts.get(formatDate(today)) > 0 ? today : today - 24 * 60 * 60 * 1000;
  let current = 0;
  while (counts.get(formatDate(currentEnd)) > 0) {
    current += 1;
    currentEnd -= 24 * 60 * 60 * 1000;
  }

  const sortedDays = [...days].sort((a, b) => a.date.localeCompare(b.date));
  let longest = 0;
  let streak = 0;
  let previousDate = null;
  for (const { date, count } of sortedDays) {
    const time = Date.parse(`${date}T00:00:00Z`);
    streak = count > 0
      ? (previousDate === time - 24 * 60 * 60 * 1000 ? streak + 1 : 1)
      : 0;
    longest = Math.max(longest, streak);
    previousDate = time;
  }
  return { sequenciaAtual: current, maiorSequencia: longest };
}

function getAccountYears(createdAt, now = new Date()) {
  const created = new Date(createdAt);
  if (Number.isNaN(created.getTime()) || created > now) {
    throw new Error('Invalid GraphQL response: user creation date is missing or invalid');
  }
  let years = now.getUTCFullYear() - created.getUTCFullYear();
  if (
    now.getUTCMonth() < created.getUTCMonth()
    || (now.getUTCMonth() === created.getUTCMonth() && now.getUTCDate() < created.getUTCDate())
  ) years -= 1;
  return years;
}

async function fetchContributionTotals(username, token, from, to) {
  const totals = { contribuicoes: 0, commits: 0, prs: 0, issues: 0, reviews: 0 };
  let chunkStart = from.getTime();
  while (chunkStart <= to.getTime()) {
    const chunkEnd = Math.min(chunkStart + maxContributionWindowMs, to.getTime());
    const data = await requestGraphQL(token, username, contributionsQuery, {
      login: username,
      from: new Date(chunkStart).toISOString(),
      to: new Date(chunkEnd).toISOString(),
    });
    const contributionTotals = getContributionTotals(data?.user?.contributionsCollection);
    for (const key of Object.keys(totals)) totals[key] += contributionTotals[key];
    chunkStart = chunkEnd + 1;
  }
  return totals;
}

async function requestGraphQL(token, username, queryText, variables) {
  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'User-Agent': username },
    body: JSON.stringify({ query: queryText, variables }),
  });
  const body = await response.json();
  // Fail the job instead of committing an empty card.
  const errors = body?.errors;
  if (!response.ok || errors) {
    throw new Error(`GraphQL ${response.status}: ${JSON.stringify(errors ?? body)}`);
  }
  if (!body || typeof body !== 'object' || !body.data || typeof body.data !== 'object') {
    throw new Error(`GraphQL ${response.status}: response does not contain valid data`);
  }
  return body.data;
}

const convertRepository = (repository) => ({
  name: repository.name,
  fullName: repository.nameWithOwner,
  stars: repository.stargazerCount,
  languages: repository.languages.edges.map(({ size, node }) => ({ name: node.name, color: node.color, bytes: size })),
});

export async function fetchProfileData(username, token, options = {}) {
  if (!username || !token) throw new Error('Set USUARIO and GITHUB_TOKEN (or use --demo)');

  const {
    organizacoes = false,
    incluirForks = false,
    incluirPrivados = false,
    extras = [],
    periodoContribuicoes,
  } = options;
  const contributionPeriod = parseContributionPeriod(periodoContribuicoes);
  if (typeof organizacoes !== 'boolean') throw new Error('repositorios.organizacoes must be true or false');
  if (typeof incluirForks !== 'boolean') throw new Error('repositorios.incluirForks must be true or false');
  if (typeof incluirPrivados !== 'boolean') throw new Error('repositorios.incluirPrivados must be true or false');
  if (!Array.isArray(extras)) throw new Error('repositorios.extras must be a list of "owner/repository" values');
  for (const repositoryName of extras) {
    if (typeof repositoryName !== 'string' || !repositoryNamePattern.test(repositoryName)) {
      throw new Error(`Invalid repositorios.extras value "${repositoryName}". Use "owner/repository" format`);
    }
  }

  // COLLABORATOR includes repositories owned by others where the user was added.
  const affiliations = organizacoes ? ['OWNER', 'ORGANIZATION_MEMBER', 'COLLABORATOR'] : ['OWNER'];

  let profile;
  let cursor = null;
  const repositories = [];
  do {
    const data = await requestGraphQL(token, username, profileQuery, {
      login: username,
      cursor,
      affiliations,
      isFork: incluirForks ? null : false,
      privacy: incluirPrivados ? null : 'PUBLIC',
    });
    if (!data?.user) throw new Error(`GitHub user not found: ${username}`);
    profile = data.user;
    if (!Array.isArray(profile.repositories?.nodes) || typeof profile.repositories?.pageInfo?.hasNextPage !== 'boolean') {
      throw new Error('Invalid GraphQL response: repository list is missing');
    }
    repositories.push(...profile.repositories.nodes.map(convertRepository));
    const { hasNextPage, endCursor } = profile.repositories.pageInfo;
    if (hasNextPage && (typeof endCursor !== 'string' || !endCursor)) {
      throw new Error('Invalid GraphQL response: pagination cursor is missing');
    }
    cursor = hasNextPage ? endCursor : null;
  } while (cursor);

  // Explicit repositories can belong to organizations or be forks.
  const includedRepositories = new Set(repositories.map((repository) => repository.fullName.toLowerCase()));
  for (const fullName of extras) {
    if (includedRepositories.has(fullName.toLowerCase())) continue;
    const [owner, name] = fullName.split('/');
    const data = await requestGraphQL(token, username, extraRepositoryQuery, { owner, name });
    const repository = data?.repository;
    if (!repository) throw new Error(`Repository not found or inaccessible: ${fullName}`);
    if (repository.isPrivate && !incluirPrivados) {
      console.warn(`Warning: ${fullName} is private and was skipped`);
      continue;
    }
    includedRepositories.add(repository.nameWithOwner.toLowerCase());
    repositories.push(convertRepository(repository));
  }

  let contributionTotals;
  if (contributionPeriod) {
    const from = contributionPeriod.from === 'criacao'
      ? new Date(profile.createdAt)
      : contributionPeriod.from;
    if (Number.isNaN(from.getTime())) throw new Error('Invalid GraphQL response: user creation date is missing or invalid');
    if (from > contributionPeriod.to) throw new Error('periodoContribuicoes.inicio must not be after fim');
    contributionTotals = await fetchContributionTotals(username, token, from, contributionPeriod.to);
  } else {
    contributionTotals = getContributionTotals(profile.contributionsCollection);
  }
  const contributionDays = getContributionDays(profile.contributionsCollection?.contributionCalendar);
  const streaks = calculateStreaks(contributionDays);
  const repositoriesContributedTo = profile.repositoriesContributedTo?.totalCount;
  if (!Number.isInteger(repositoriesContributedTo) || repositoriesContributedTo < 0) {
    throw new Error('Invalid GraphQL response: repository contribution count is missing or invalid');
  }
  return {
    metrics: {
      ...contributionTotals,
      ...streaks,
      reposContribuidos: repositoriesContributedTo,
      anosGithub: getAccountYears(profile.createdAt),
      repos: repositories.length,
      estrelas: repositories.reduce((sum, repository) => sum + repository.stars, 0),
      seguidores: profile.followers.totalCount,
    },
    repositories,
    contributionDays,
  };
}
