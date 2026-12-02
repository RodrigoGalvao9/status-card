export const temas = {
  sunset: {
    fundo: { cores: ['#ff6a00', '#f720db'] },
    cores: { texto: '#ffffff', titulo: '#ffffff', destaque: '#ffffff', borda: null },
    linguagens: { cores: 'tema' },
  },
  escuro: {
    fundo: { cores: ['#0d1117'] },
    cores: { texto: '#c9d1d9', titulo: '#58a6ff', destaque: '#58a6ff', borda: '#30363d' },
  },
  claro: {
    fundo: { cores: ['#ffffff'] },
    cores: { texto: '#24292f', titulo: '#0969da', destaque: '#0969da', borda: '#d0d7de' },
  },
  dracula: {
    fundo: { cores: ['#282a36'] },
    cores: { texto: '#f8f8f2', titulo: '#ff79c6', destaque: '#bd93f9', borda: '#44475a' },
  },
  // sem fundo: o cinza continua legível no tema claro e no escuro do GitHub
  transparente: {
    fundo: { transparente: true },
    cores: { texto: '#8b949e', titulo: '#58a6ff', destaque: '#58a6ff', borda: null },
  },
};

export const padrao = {
  tema: 'sunset',
  idioma: 'pt',
  titulo: null,
  layout: 'vertical',
  tamanho: { largura: null, escala: 1, margem: 24, raio: 12 },
  fonte: { familia: 'Segoe UI, Ubuntu, Helvetica, Arial, sans-serif', tamanho: 14, arquivo: null },
  fundo: { cores: [], angulo: 135, imagem: null, ajuste: 'cobrir', escurecer: 0.45, transparente: false },
  cores: {},
  repositorios: { organizacoes: false, extras: [] },
  metricas: { formato: 'lista', itens: ['contribuicoes', 'commits', 'prs', 'repos'] },
  linguagens: { formato: 'barra', max: 6, agruparOutras: true, ignorar: [], ignorarRepos: [], cores: 'oficiais' },
  mostrarData: true,
  fusoHorario: 'America/Sao_Paulo',
};

export const textos = {
  pt: {
    titulo: 'Meu status',
    linguagens: 'Linguagens mais usadas',
    outras: 'Outras',
    atualizado: 'Atualizado em',
    demo: 'Dados de demonstração',
    local: 'pt-BR',
    metricas: {
      contribuicoes: ['Contribuições no último ano', 'Contribuições'],
      commits: ['Commits no último ano', 'Commits'],
      prs: ['Pull requests no último ano', 'Pull requests'],
      issues: ['Issues no último ano', 'Issues'],
      repos: ['Repositórios públicos', 'Repositórios'],
      estrelas: ['Estrelas recebidas', 'Estrelas'],
      seguidores: ['Seguidores', 'Seguidores'],
    },
  },
  en: {
    titulo: 'My stats',
    linguagens: 'Top languages',
    outras: 'Other',
    atualizado: 'Updated',
    demo: 'Demo data',
    local: 'en-US',
    metricas: {
      contribuicoes: ['Contributions (last year)', 'Contributions'],
      commits: ['Commits (last year)', 'Commits'],
      prs: ['Pull requests (last year)', 'Pull requests'],
      issues: ['Issues (last year)', 'Issues'],
      repos: ['Public repositories', 'Repositories'],
      estrelas: ['Stars received', 'Stars'],
      seguidores: ['Followers', 'Followers'],
    },
  },
};
