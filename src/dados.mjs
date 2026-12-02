// privacy: só repositórios públicos entram: nome ou linguagem de repo privado nunca vai para o card
const camposRepo = `
  name
  nameWithOwner
  isPrivate
  stargazerCount
  languages(first: 20, orderBy: { field: SIZE, direction: DESC }) {
    edges { size node { name color } }
  }`;

const consulta = `
query($login: String!, $cursor: String, $afiliacoes: [RepositoryAffiliation]) {
  user(login: $login) {
    followers { totalCount }
    contributionsCollection {
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
      contributionCalendar { totalContributions }
    }
    repositories(first: 100, after: $cursor, ownerAffiliations: $afiliacoes, isFork: false, privacy: PUBLIC) {
      pageInfo { hasNextPage endCursor }
      nodes { ${camposRepo} }
    }
  }
}`;

const consultaExtra = `
query($dono: String!, $nome: String!) {
  repository(owner: $dono, name: $nome) { isFork ${camposRepo} }
}`;

const padraoNome = /^[\w.-]+\/[\w.-]+$/;

async function graphql(token, usuario, query, variables) {
  const resposta = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'User-Agent': usuario },
    body: JSON.stringify({ query, variables }),
  });
  const corpo = await resposta.json();
  // falha o job em vez de commitar um card zerado
  if (!resposta.ok || corpo.errors) {
    throw new Error(`GraphQL ${resposta.status}: ${JSON.stringify(corpo.errors ?? corpo)}`);
  }
  return corpo.data;
}

const converter = (r) => ({
  nome: r.name,
  completo: r.nameWithOwner,
  estrelas: r.stargazerCount,
  linguagens: r.languages.edges.map(({ size, node }) => ({ nome: node.name, cor: node.color, bytes: size })),
});

export async function buscarDados(usuario, token, opcoes = {}) {
  if (!usuario || !token) throw new Error('Defina USUARIO e GITHUB_TOKEN (ou use --demo)');

  const { organizacoes = false, extras = [] } = opcoes;
  if (typeof organizacoes !== 'boolean') throw new Error('repositorios.organizacoes deve ser true ou false');
  if (!Array.isArray(extras)) throw new Error('repositorios.extras deve ser uma lista de "dono/repositorio"');
  for (const nome of extras) {
    if (typeof nome !== 'string' || !padraoNome.test(nome)) {
      throw new Error(`repositorios.extras inválido: "${nome}". Use o formato "dono/repositorio"`);
    }
  }

  // COLLABORATOR cobre repositórios de terceiros em que você foi adicionado
  const afiliacoes = organizacoes ? ['OWNER', 'ORGANIZATION_MEMBER', 'COLLABORATOR'] : ['OWNER'];

  let perfil;
  let cursor = null;
  const repos = [];
  do {
    const dados = await graphql(token, usuario, consulta, { login: usuario, cursor, afiliacoes });
    if (!dados?.user) throw new Error(`Usuário não encontrado: ${usuario}`);
    perfil = dados.user;
    repos.push(...perfil.repositories.nodes.filter((r) => !r.isPrivate).map(converter));
    const { hasNextPage, endCursor } = perfil.repositories.pageInfo;
    cursor = hasNextPage ? endCursor : null;
  } while (cursor);

  // repositórios escolhidos pelo nome: podem ser de organizações ou forks
  const jaIncluidos = new Set(repos.map((r) => r.completo.toLowerCase()));
  for (const completo of extras) {
    if (jaIncluidos.has(completo.toLowerCase())) continue;
    const [dono, nome] = completo.split('/');
    const dados = await graphql(token, usuario, consultaExtra, { dono, nome });
    const repo = dados?.repository;
    if (!repo) throw new Error(`Repositório não encontrado ou sem acesso: ${completo}`);
    if (repo.isPrivate) {
      console.warn(`Aviso: ${completo} é privado e foi ignorado`);
      continue;
    }
    jaIncluidos.add(repo.nameWithOwner.toLowerCase());
    repos.push(converter(repo));
  }

  const c = perfil.contributionsCollection;
  return {
    metricas: {
      contribuicoes: c.contributionCalendar.totalContributions,
      commits: c.totalCommitContributions,
      prs: c.totalPullRequestContributions,
      issues: c.totalIssueContributions,
      repos: repos.length,
      estrelas: repos.reduce((soma, r) => soma + r.estrelas, 0),
      seguidores: perfil.followers.totalCount,
    },
    repos,
  };
}
