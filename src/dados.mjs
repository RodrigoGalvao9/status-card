// privacy: PUBLIC fica fixo: nome ou linguagem de repo privado nunca entra no card
const consulta = `
query($login: String!, $cursor: String) {
  user(login: $login) {
    followers { totalCount }
    contributionsCollection {
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
      contributionCalendar { totalContributions }
    }
    repositories(first: 100, after: $cursor, ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC) {
      totalCount
      pageInfo { hasNextPage endCursor }
      nodes {
        name
        stargazerCount
        languages(first: 20, orderBy: { field: SIZE, direction: DESC }) {
          edges { size node { name color } }
        }
      }
    }
  }
}`;

export async function buscarDados(usuario, token) {
  if (!usuario || !token) throw new Error('Defina USUARIO e GITHUB_TOKEN (ou use --demo)');

  let perfil;
  let cursor = null;
  const repos = [];
  do {
    const resposta = await fetch('https://api.github.com/graphql', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'User-Agent': usuario },
      body: JSON.stringify({ query: consulta, variables: { login: usuario, cursor } }),
    });
    const corpo = await resposta.json();
    // falha o job em vez de commitar um card zerado
    if (!resposta.ok || corpo.errors || !corpo.data?.user) {
      throw new Error(`GraphQL ${resposta.status}: ${JSON.stringify(corpo.errors ?? corpo)}`);
    }
    perfil = corpo.data.user;
    repos.push(...perfil.repositories.nodes.map((r) => ({
      nome: r.name,
      estrelas: r.stargazerCount,
      linguagens: r.languages.edges.map(({ size, node }) => ({ nome: node.name, cor: node.color, bytes: size })),
    })));
    const { hasNextPage, endCursor } = perfil.repositories.pageInfo;
    cursor = hasNextPage ? endCursor : null;
  } while (cursor);

  const c = perfil.contributionsCollection;
  return {
    metricas: {
      contribuicoes: c.contributionCalendar.totalContributions,
      commits: c.totalCommitContributions,
      prs: c.totalPullRequestContributions,
      issues: c.totalIssueContributions,
      repos: perfil.repositories.totalCount,
      estrelas: repos.reduce((soma, r) => soma + r.estrelas, 0),
      seguidores: perfil.followers.totalCount,
    },
    repos,
  };
}
