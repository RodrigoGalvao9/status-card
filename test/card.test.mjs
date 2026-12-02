import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { montarCard } from '../src/card.mjs';
import { temas } from '../src/temas.mjs';

const dados = JSON.parse(readFileSync(new URL('../src/demo.json', import.meta.url), 'utf8'));

test('toda combinação de tema, layout e formato gera um SVG sem valores quebrados', () => {
  for (const tema of Object.keys(temas)) {
    for (const layout of ['vertical', 'horizontal']) {
      for (const formatoMetricas of ['lista', 'grade', 'oculto']) {
        for (const formato of ['barra', 'barras', 'rosca', 'pizza', 'blocos', 'lista', 'oculto']) {
          const svg = montarCard({ tema, layout, metricas: { formato: formatoMetricas }, linguagens: { formato } }, dados);
          assert.match(svg, /^<svg [\s\S]+<\/svg>\n$/);
          assert.doesNotMatch(svg, /NaN|undefined|Infinity|\[object/);
        }
      }
    }
  }
});

test('blocos sempre somam 100', () => {
  const svg = montarCard({ metricas: { formato: 'oculto' }, linguagens: { formato: 'blocos', max: 3 } }, dados);
  assert.equal(svg.match(/rx="3"/g).length, 100);
});

test('texto vindo da configuração é escapado', () => {
  const svg = montarCard({ titulo: '<script>"x"&</script>', cores: { texto: '"><script>' } }, dados);
  assert.doesNotMatch(svg, /<script>/);
});

test('linguagens e repositórios ignorados não aparecem', () => {
  const svg = montarCard({ linguagens: { ignorar: ['C#'], ignorarRepos: ['projeto-web'], agruparOutras: false } }, dados);
  assert.doesNotMatch(svg, />(C#|TypeScript) /);
  assert.match(svg, />Python /);
});

test('opção inválida falha com mensagem clara', () => {
  assert.throws(() => montarCard({ tema: 'neon' }, dados), /tema inválido/);
  assert.throws(() => montarCard({ linguagens: { formato: 'radar' } }, dados), /linguagens\.formato inválido/);
  assert.throws(() => montarCard({ metricas: { itens: ['likes'] } }, dados), /item de metricas inválido/);
  assert.throws(() => montarCard({ layout: 'horizontal', tamanho: { largura: 400 } }, dados), /largura mínima/);
});

test('sem linguagens o card ainda é gerado', () => {
  const svg = montarCard({}, { ...dados, repos: [] });
  assert.doesNotMatch(svg, /Linguagens mais usadas|NaN/);
});

test('ignorarRepos aceita "dono/nome" sem diferenciar maiúsculas', () => {
  const comDono = { ...dados, repos: dados.repos.map((r) => ({ ...r, completo: `Org/${r.nome}` })) };
  const svg = montarCard({ linguagens: { ignorarRepos: ['org/projeto-api'], agruparOutras: false } }, comDono);
  assert.doesNotMatch(svg, />C# /);
  assert.match(svg, />Python /);
});
