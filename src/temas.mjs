export const themes = {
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
  nord: {
    fundo: { cores: ['#2e3440'] },
    cores: { texto: '#d8dee9', titulo: '#88c0d0', destaque: '#81a1c1', borda: '#4c566a' },
  },
  gruvbox: {
    fundo: { cores: ['#282828'] },
    cores: { texto: '#ebdbb2', titulo: '#fabd2f', destaque: '#fe8019', borda: '#504945' },
  },
  'tokyo-night': {
    fundo: { cores: ['#1a1b26'] },
    cores: { texto: '#c0caf5', titulo: '#7aa2f7', destaque: '#bb9af7', borda: '#414868' },
  },
  // The muted text color remains readable against both light and dark GitHub themes.
  transparente: {
    fundo: { transparente: true },
    cores: { texto: '#8b949e', titulo: '#58a6ff', destaque: '#58a6ff', borda: null },
  },
};

export const defaults = {
  tema: 'sunset',
  idioma: 'pt',
  titulo: null,
  layout: 'vertical',
  tamanho: { largura: null, escala: 1, margem: 24, raio: 12, larguraBorda: 1, densidade: 'normal' },
  fonte: { familia: 'Segoe UI, Ubuntu, Helvetica, Arial, sans-serif', tamanho: 14, arquivo: null },
  fundo: { cores: [], angulo: 135, imagem: null, ajuste: 'cobrir', escurecer: 0.45, transparente: false },
  cores: {},
  repositorios: { organizacoes: false, incluirForks: false, incluirPrivados: false, extras: [] },
  metricas: { formato: 'lista', itens: ['contribuicoes', 'commits', 'prs', 'repos'] },
  linguagens: { formato: 'barra', max: 6, agruparOutras: true, ignorar: [], ignorarRepos: [], cores: 'oficiais' },
  mostrarData: true,
  fusoHorario: 'America/Sao_Paulo',
};

export const fontPresets = {
  sans: 'Segoe UI, Ubuntu, Helvetica, Arial, sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  mono: 'Cascadia Code, Consolas, Menlo, monospace',
};

export const translations = {
  pt: {
    title: 'Meu status',
    languages: 'Linguagens mais usadas',
    other: 'Outras',
    updated: 'Atualizado em',
    demo: 'Dados de demonstração',
    locale: 'pt-BR',
    metrics: {
      contribuicoes: ['Contribuições no último ano', 'Contribuições'],
      commits: ['Commits no último ano', 'Commits'],
      prs: ['Pull requests no último ano', 'Pull requests'],
      issues: ['Issues no último ano', 'Issues'],
      repos: ['Repositórios', 'Repositórios'],
      estrelas: ['Estrelas recebidas', 'Estrelas'],
      seguidores: ['Seguidores', 'Seguidores'],
    },
  },
  en: {
    title: 'My stats',
    languages: 'Top languages',
    other: 'Other',
    updated: 'Updated',
    demo: 'Demo data',
    locale: 'en-US',
    metrics: {
      contribuicoes: ['Contributions (last year)', 'Contributions'],
      commits: ['Commits (last year)', 'Commits'],
      prs: ['Pull requests (last year)', 'Pull requests'],
      issues: ['Issues (last year)', 'Issues'],
      repos: ['Repositories', 'Repositories'],
      estrelas: ['Stars received', 'Stars'],
      seguidores: ['Followers', 'Followers'],
    },
  },
};
