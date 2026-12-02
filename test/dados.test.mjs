import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { buscarDados } from '../src/dados.mjs';

const original = globalThis.fetch;
afterEach(() => { globalThis.fetch = original; });

const repo = (nameWithOwner, extra = {}) => ({
  name: nameWithOwner.split('/')[1], nameWithOwner, isPrivate: false, stargazerCount: 1,
  languages: { edges: [{ size: 100, node: { name: 'C#', color: '#178600' } }] }, ...extra,
});

// responde à consulta do usuário (em páginas) e às consultas de repositório avulso
function simular({ paginas, avulsos = {} }) {
  const chamadas = [];
  let pagina = 0;
  globalThis.fetch = async (_url, { body }) => {
    const { query, variables } = JSON.parse(body);
    chamadas.push(variables);
    const dados = query.includes('repository(owner')
      ? { repository: avulsos[`${variables.dono}/${variables.nome}`] ?? null }
      : { user: {
          followers: { totalCount: 3 },
          contributionsCollection: { totalCommitContributions: 1, totalPullRequestContributions: 1, totalIssueContributions: 1, contributionCalendar: { totalContributions: 3 } },
          repositories: { pageInfo: { hasNextPage: pagina + 1 < paginas.length, endCursor: 'x' }, nodes: paginas[pagina++] },
        } };
    return { ok: true, status: 200, json: async () => ({ data: dados }) };
  };
  return chamadas;
}

test('por padrão pede só repositórios próprios e conta o que veio', async () => {
  const chamadas = simular({ paginas: [[repo('eu/a')], [repo('eu/b')]] });
  const { metricas, repos } = await buscarDados('eu', 't');
  assert.deepEqual(chamadas[0].afiliacoes, ['OWNER']);
  assert.equal(repos.length, 2);
  assert.equal(metricas.repos, 2);
  assert.equal(metricas.estrelas, 2);
});

test('organizacoes: true amplia as afiliações', async () => {
  const chamadas = simular({ paginas: [[repo('org/x')]] });
  await buscarDados('eu', 't', { organizacoes: true });
  assert.deepEqual(chamadas[0].afiliacoes, ['OWNER', 'ORGANIZATION_MEMBER', 'COLLABORATOR']);
});

test('extras entram, ignorando duplicados e privados', async () => {
  const aviso = console.warn; const avisos = [];
  console.warn = (m) => avisos.push(m);
  try {
    simular({
      paginas: [[repo('eu/a')]],
      avulsos: { 'Org/back': repo('Org/back', { isFork: false }), 'Org/priv': repo('Org/priv', { isPrivate: true }), 'eu/a': repo('eu/a') },
    });
    const { repos } = await buscarDados('eu', 't', { extras: ['Org/back', 'org/BACK', 'Org/priv', 'EU/a'] });
    assert.deepEqual(repos.map((r) => r.completo), ['eu/a', 'Org/back']);
    assert.match(avisos[0], /Org\/priv é privado/);
  } finally { console.warn = aviso; }
});

test('repositório avulso inexistente falha com o nome', async () => {
  simular({ paginas: [[]] });
  await assert.rejects(buscarDados('eu', 't', { extras: ['Org/nao-existe'] }), /Org\/nao-existe/);
});

test('opções inválidas falham antes de chamar a API', async () => {
  globalThis.fetch = async () => { throw new Error('não deveria chamar'); };
  await assert.rejects(buscarDados('eu', 't', { extras: ['semBarra'] }), /extras inválido/);
  await assert.rejects(buscarDados('eu', 't', { extras: 'Org/x' }), /lista/);
  await assert.rejects(buscarDados('eu', 't', { organizacoes: 'sim' }), /true ou false/);
});
