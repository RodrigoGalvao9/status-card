import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { fetchProfileData } from '../src/dados.mjs';

const original = globalThis.fetch;
afterEach(() => { globalThis.fetch = original; });

const repository = (nameWithOwner, extra = {}) => ({
  name: nameWithOwner.split('/')[1], nameWithOwner, isPrivate: false, isFork: false, stargazerCount: 1,
  languages: { edges: [{ size: 100, node: { name: 'C#', color: '#178600' } }] }, ...extra,
});

// Simulate paginated profile queries and individual repository lookups.
function mockGraphQL({ pages, repositories = {}, contributionDays = [] }) {
  const calls = [];
  let pageIndex = 0;
  globalThis.fetch = async (_url, { body }) => {
    const { query, variables } = JSON.parse(body);
    calls.push(variables);
    const data = query.includes('repository(owner')
      ? { repository: repositories[`${variables.owner}/${variables.name}`] ?? null }
      : query.includes('contributionsCollection(from:')
        ? { user: { contributionsCollection: {
            totalCommitContributions: 2,
            totalPullRequestContributions: 3,
            totalIssueContributions: 4,
            totalPullRequestReviewContributions: 5,
            contributionCalendar: { totalContributions: 9 },
          } } }
        : { user: {
          createdAt: '2020-01-01T00:00:00Z',
          followers: { totalCount: 3 },
          repositoriesContributedTo: { totalCount: 7 },
          contributionsCollection: {
            totalCommitContributions: 1,
            totalPullRequestContributions: 1,
            totalIssueContributions: 1,
            totalPullRequestReviewContributions: 2,
            contributionCalendar: {
              totalContributions: 3,
              weeks: [{ contributionDays }],
            },
          },
          repositories: { pageInfo: { hasNextPage: pageIndex + 1 < pages.length, endCursor: 'x' }, nodes: pages[pageIndex++] },
        } };
    return { ok: true, status: 200, json: async () => ({ data }) };
  };
  return calls;
}

test('defaults to owned repositories and counts the returned data', async () => {
  const calls = mockGraphQL({ pages: [[repository('me/a')], [repository('me/b')]] });
  const { metrics, repositories } = await fetchProfileData('me', 'token');
  assert.deepEqual(calls[0].affiliations, ['OWNER']);
  assert.equal(calls[0].isFork, false);
  assert.equal(calls[0].privacy, 'PUBLIC');
  assert.equal(repositories.length, 2);
  assert.equal(metrics.repos, 2);
  assert.equal(metrics.estrelas, 2);
  assert.equal(metrics.reviews, 2);
  assert.equal(metrics.reposContribuidos, 7);
  assert.ok(metrics.anosGithub >= 5);
});

test('streak metrics use the most recent contribution calendar days', async () => {
  const today = new Date();
  const dateAtOffset = (offset) => {
    const date = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + offset));
    return date.toISOString().slice(0, 10);
  };
  const days = [
    { date: dateAtOffset(-6), contributionCount: 1 },
    { date: dateAtOffset(-5), contributionCount: 1 },
    { date: dateAtOffset(-4), contributionCount: 1 },
    { date: dateAtOffset(-3), contributionCount: 0 },
    { date: dateAtOffset(-2), contributionCount: 1 },
    { date: dateAtOffset(-1), contributionCount: 1 },
    { date: dateAtOffset(0), contributionCount: 0 },
  ];
  mockGraphQL({ pages: [[]], contributionDays: days });
  const { metrics, contributionDays } = await fetchProfileData('me', 'token');
  assert.equal(metrics.sequenciaAtual, 2);
  assert.equal(metrics.maiorSequencia, 3);
  assert.equal(contributionDays.length, 7);
});

test('custom contribution periods also sum pull request reviews', async () => {
  const calls = mockGraphQL({ pages: [[]] });
  const { metrics } = await fetchProfileData('me', 'token', {
    periodoContribuicoes: { inicio: '2020-01-01', fim: '2020-01-02' },
  });
  assert.equal(calls[1].from, '2020-01-01T00:00:00.000Z');
  assert.equal(metrics.reviews, 5);
});

test('a configured multi-year period is queried in bounded chunks and summed', async () => {
  const calls = mockGraphQL({ pages: [[]] });
  const { metrics } = await fetchProfileData('me', 'token', {
    periodoContribuicoes: { inicio: '2020-01-01', fim: '2022-01-01' },
  });
  const contributionCalls = calls.slice(1);
  assert.equal(contributionCalls.length, 3);
  assert.equal(contributionCalls[0].from, '2020-01-01T00:00:00.000Z');
  assert.equal(contributionCalls[2].to, '2022-01-01T23:59:59.999Z');
  for (let index = 0; index < contributionCalls.length; index += 1) {
    const from = Date.parse(contributionCalls[index].from);
    const to = Date.parse(contributionCalls[index].to);
    assert.ok(to - from <= 364 * 24 * 60 * 60 * 1000);
    if (index > 0) assert.equal(from, Date.parse(contributionCalls[index - 1].to) + 1);
  }
  assert.equal(metrics.contribuicoes, 27);
  assert.equal(metrics.commits, 6);
  assert.equal(metrics.prs, 9);
  assert.equal(metrics.issues, 12);
});

test('the profile creation date can be used as the contribution period start', async () => {
  const calls = mockGraphQL({ pages: [[]] });
  await fetchProfileData('me', 'token', { periodoContribuicoes: { inicio: 'criacao' } });
  assert.equal(calls[1].from, '2020-01-01T00:00:00.000Z');
});

test('enabling organization repositories expands repository affiliations', async () => {
  const calls = mockGraphQL({ pages: [[repository('org/x')]] });
  await fetchProfileData('me', 'token', { organizacoes: true });
  assert.deepEqual(calls[0].affiliations, ['OWNER', 'ORGANIZATION_MEMBER', 'COLLABORATOR']);
});

test('extra repositories are added without duplicates and private repositories stay excluded by default', async () => {
  const originalWarn = console.warn; const warnings = [];
  console.warn = (message) => warnings.push(message);
  try {
    mockGraphQL({
      pages: [[repository('me/a')]],
      repositories: { 'Org/back': repository('Org/back', { isFork: false }), 'Org/private': repository('Org/private', { isPrivate: true }), 'me/a': repository('me/a') },
    });
    const { repositories: result } = await fetchProfileData('me', 'token', { extras: ['Org/back', 'org/BACK', 'Org/private', 'ME/a'] });
    assert.deepEqual(result.map((item) => item.fullName), ['me/a', 'Org/back']);
    assert.match(warnings[0], /Org\/private is private/);
  } finally { console.warn = originalWarn; }
});

test('private repositories and forks can be included in the aggregate metrics', async () => {
  const calls = mockGraphQL({
    pages: [[
      repository('me/public'),
      repository('me/private', { isPrivate: true }),
      repository('org/fork', { isFork: true }),
      repository('org/private-fork', { isPrivate: true, isFork: true }),
    ]],
  });
  const { metrics, repositories } = await fetchProfileData('me', 'token', {
    organizacoes: true,
    incluirForks: true,
    incluirPrivados: true,
  });
  assert.equal(calls[0].isFork, null);
  assert.equal(calls[0].privacy, null);
  assert.equal(repositories.length, 4);
  assert.equal(metrics.repos, 4);
  assert.equal(metrics.estrelas, 4);
});

test('explicit private repositories are included only when enabled', async () => {
  mockGraphQL({
    pages: [[]],
    repositories: { 'Org/private': repository('Org/private', { isPrivate: true }) },
  });
  const { repositories } = await fetchProfileData('me', 'token', {
    incluirPrivados: true,
    extras: ['Org/private'],
  });
  assert.deepEqual(repositories.map((item) => item.fullName), ['Org/private']);
});

test('missing extra repositories fail with their name', async () => {
  mockGraphQL({ pages: [[]] });
  await assert.rejects(fetchProfileData('me', 'token', { extras: ['Org/missing'] }), /Org\/missing/);
});

test('invalid options fail before calling the API', async () => {
  globalThis.fetch = async () => { throw new Error('unexpected API request'); };
  await assert.rejects(fetchProfileData('me', 'token', { extras: ['missingSlash'] }), /Invalid repositorios\.extras/);
  await assert.rejects(fetchProfileData('me', 'token', { extras: 'Org/repo' }), /must be a list/);
  await assert.rejects(fetchProfileData('me', 'token', { organizacoes: 'yes' }), /must be true or false/);
  await assert.rejects(fetchProfileData('me', 'token', { incluirForks: 'yes' }), /repositorios\.incluirForks/);
  await assert.rejects(fetchProfileData('me', 'token', { incluirPrivados: 'yes' }), /repositorios\.incluirPrivados/);
  await assert.rejects(fetchProfileData('me', 'token', { periodoContribuicoes: { inicio: '2024-02-30' } }), /Invalid periodoContribuicoes\.inicio/);
  await assert.rejects(fetchProfileData('me', 'token', {
    periodoContribuicoes: { inicio: '2024-02-02', fim: '2024-02-01' },
  }), /inicio must not be after fim/);
});

test('HTTP and GraphQL errors fail explicitly', async () => {
  globalThis.fetch = async () => ({ ok: false, status: 401, json: async () => ({ message: 'Unauthorized' }) });
  await assert.rejects(fetchProfileData('me', 'token'), /GraphQL 401/);

  globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => ({ errors: [{ message: 'Bad query' }] }) });
  await assert.rejects(fetchProfileData('me', 'token'), /Bad query/);
});

test('GraphQL responses without data or repositories fail clearly', async () => {
  globalThis.fetch = async () => ({ ok: true, status: 200, json: async () => ({}) });
  await assert.rejects(fetchProfileData('me', 'token'), /response does not contain valid data/);

  globalThis.fetch = async () => ({
    ok: true,
    status: 200,
    json: async () => ({ data: { user: { repositories: { nodes: null, pageInfo: {} } } } }),
  });
  await assert.rejects(fetchProfileData('me', 'token'), /repository list is missing/);
});

test('a missing next-page cursor fails instead of silently stopping pagination', async () => {
  globalThis.fetch = async () => ({
    ok: true,
    status: 200,
    json: async () => ({
      data: {
        user: {
          repositories: { nodes: [], pageInfo: { hasNextPage: true, endCursor: null } },
        },
      },
    }),
  });
  await assert.rejects(fetchProfileData('me', 'token'), /pagination cursor is missing/);
});
