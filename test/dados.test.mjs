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
function mockGraphQL({ pages, repositories = {} }) {
  const calls = [];
  let pageIndex = 0;
  globalThis.fetch = async (_url, { body }) => {
    const { query, variables } = JSON.parse(body);
    calls.push(variables);
    const data = query.includes('repository(owner')
      ? { repository: repositories[`${variables.owner}/${variables.name}`] ?? null }
      : { user: {
          followers: { totalCount: 3 },
          contributionsCollection: { totalCommitContributions: 1, totalPullRequestContributions: 1, totalIssueContributions: 1, contributionCalendar: { totalContributions: 3 } },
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
