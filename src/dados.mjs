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
    followers { totalCount }
    contributionsCollection {
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
      contributionCalendar { totalContributions }
    }
    repositories(first: 100, after: $cursor, ownerAffiliations: $affiliations, isFork: $isFork, privacy: $privacy) {
      pageInfo { hasNextPage endCursor }
      nodes { ${repositoryFields} }
    }
  }
}`;

const extraRepositoryQuery = `
query($owner: String!, $name: String!) {
  repository(owner: $owner, name: $name) { isFork ${repositoryFields} }
}`;

const repositoryNamePattern = /^[\w.-]+\/[\w.-]+$/;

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

  const { organizacoes = false, incluirForks = false, incluirPrivados = false, extras = [] } = options;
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

  const contributions = profile.contributionsCollection;
  return {
    metrics: {
      contribuicoes: contributions.contributionCalendar.totalContributions,
      commits: contributions.totalCommitContributions,
      prs: contributions.totalPullRequestContributions,
      issues: contributions.totalIssueContributions,
      repos: repositories.length,
      estrelas: repositories.reduce((sum, repository) => sum + repository.stars, 0),
      seguidores: profile.followers.totalCount,
    },
    repositories,
  };
}
