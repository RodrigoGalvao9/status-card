import { steamDefaults } from './steam.mjs';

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
  'catppuccin-mocha': {
    fundo: { cores: ['#1e1e2e'] },
    cores: { texto: '#cdd6f4', titulo: '#cba6f7', destaque: '#89b4fa', borda: '#45475a' },
  },
  'catppuccin-latte': {
    fundo: { cores: ['#eff1f5'] },
    cores: { texto: '#4c4f69', titulo: '#8839ef', destaque: '#1e66f5', borda: '#bcc0cc' },
  },
  'rose-pine': {
    fundo: { cores: ['#191724'] },
    cores: { texto: '#e0def4', titulo: '#ebbcba', destaque: '#c4a7e7', borda: '#403d52' },
  },
  'one-dark': {
    fundo: { cores: ['#282c34'] },
    cores: { texto: '#abb2bf', titulo: '#61afef', destaque: '#c678dd', borda: '#3e4451' },
  },
  synthwave: {
    fundo: { cores: ['#262335'] },
    cores: { texto: '#f8f8f2', titulo: '#ff7edb', destaque: '#36f9f6', borda: '#4a4666' },
  },
  'alto-contraste': {
    fundo: { cores: ['#000000'] },
    cores: { texto: '#ffffff', titulo: '#ffff00', destaque: '#00ffff', borda: '#ffffff' },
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
  steam: steamDefaults,
  calendarioContribuicoes: false,
  animacoes: true,
  mostrarData: true,
  fusoHorario: 'America/Sao_Paulo',
};

export const fontPresets = {
  sans: 'Segoe UI, Ubuntu, Helvetica, Arial, sans-serif',
  sistema: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  serifa: 'Georgia, "Times New Roman", serif',
  mono: 'Cascadia Code, Consolas, Menlo, monospace',
};

export const translations = {
  pt: {
    title: 'Meu status',
    languages: 'Linguagens mais usadas',
    other: 'Outras',
    updated: 'Atualizado em',
    demo: 'Dados de demonstração',
    contributionCalendar: 'Contribuições no último ano',
    contributionWord: 'contribuições',
    steamTotal: 'Jogos mais jogados na Steam',
    steamRecent: 'Jogados nas últimas 2 semanas',
    locale: 'pt-BR',
    metrics: {
      contribuicoes: ['Contribuições no último ano', 'Contribuições'],
      commits: ['Commits no último ano', 'Commits'],
      prs: ['Pull requests no último ano', 'Pull requests'],
      issues: ['Issues no último ano', 'Issues'],
      reviews: ['Reviews de PR no último ano', 'Reviews'],
      reposContribuidos: ['Repositórios em que contribuiu', 'Repos contribuídos'],
      anosGithub: ['Anos no GitHub', 'Anos no GitHub'],
      sequenciaAtual: ['Sequência atual de contribuições (dias)', 'Sequência atual'],
      maiorSequencia: ['Maior sequência de contribuições (dias)', 'Maior sequência'],
      repos: ['Repositórios', 'Repositórios'],
      estrelas: ['Estrelas recebidas', 'Estrelas'],
      seguidores: ['Seguidores', 'Seguidores'],
      steamJogos: ['Jogos na Steam', 'Jogos Steam'],
      steamHoras: ['Horas jogadas na Steam', 'Horas Steam'],
      steamHorasRecentes: ['Horas na Steam (2 semanas)', 'Steam 2 sem.'],
    },
  },
  en: {
    title: 'My stats',
    languages: 'Top languages',
    other: 'Other',
    updated: 'Updated',
    demo: 'Demo data',
    contributionCalendar: 'Contributions in the last year',
    contributionWord: 'contributions',
    steamTotal: 'Most played on Steam',
    steamRecent: 'Played in the last 2 weeks',
    locale: 'en-US',
    metrics: {
      contribuicoes: ['Contributions (last year)', 'Contributions'],
      commits: ['Commits (last year)', 'Commits'],
      prs: ['Pull requests (last year)', 'Pull requests'],
      issues: ['Issues (last year)', 'Issues'],
      reviews: ['PR reviews (last year)', 'PR reviews'],
      reposContribuidos: ['Repositories contributed to', 'Repositories contributed'],
      anosGithub: ['Years on GitHub', 'Years on GitHub'],
      sequenciaAtual: ['Current contribution streak (days)', 'Current streak'],
      maiorSequencia: ['Longest contribution streak (days)', 'Longest streak'],
      repos: ['Repositories', 'Repositories'],
      estrelas: ['Stars received', 'Stars'],
      seguidores: ['Followers', 'Followers'],
      steamJogos: ['Steam games', 'Steam games'],
      steamHoras: ['Hours played on Steam', 'Steam hours'],
      steamHorasRecentes: ['Steam hours (2 weeks)', 'Steam 2 wks'],
    },
  },
};
