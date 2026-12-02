import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { renderCard } from '../src/card.mjs';
import { themes } from '../src/temas.mjs';

const demoData = JSON.parse(readFileSync(new URL('../src/demo.json', import.meta.url), 'utf8'));

test('every theme, layout, and chart format renders valid SVG', () => {
  for (const theme of Object.keys(themes)) {
    for (const layout of ['vertical', 'horizontal']) {
      for (const metricsFormat of ['lista', 'grade', 'oculto']) {
        for (const chartFormat of ['barra', 'barras', 'rosca', 'pizza', 'blocos', 'lista', 'oculto']) {
          const svg = renderCard({ tema: theme, layout, metricas: { formato: metricsFormat }, linguagens: { formato: chartFormat } }, demoData);
          assert.match(svg, /^<svg [\s\S]+<\/svg>\n$/);
          assert.doesNotMatch(svg, /NaN|undefined|Infinity|\[object/);
        }
      }
    }
  }
});

test('block charts always contain 100 blocks', () => {
  const svg = renderCard({ metricas: { formato: 'oculto' }, linguagens: { formato: 'blocos', max: 3 } }, demoData);
  assert.equal(svg.match(/rx="3"/g).length, 100);
});

test('configuration text is escaped before it is written to SVG', () => {
  const svg = renderCard({
    titulo: '<script>"x"&</script>',
    cores: { texto: '"><script>' },
    fonte: { familia: 'x" onload="alert(1)' },
  }, demoData);
  assert.doesNotMatch(svg, /<script>|onload="/);
});

test('ignored languages and repositories are omitted', () => {
  const svg = renderCard({ linguagens: { ignorar: ['C#'], ignorarRepos: ['projeto-web'], agruparOutras: false } }, demoData);
  assert.doesNotMatch(svg, />(C#|TypeScript) /);
  assert.match(svg, />Python /);
});

test('invalid options fail with clear messages', () => {
  assert.throws(() => renderCard({ tema: 'neon' }, demoData), /Invalid tema/);
  assert.throws(() => renderCard({ linguagens: { formato: 'radar' } }, demoData), /Invalid linguagens\.formato/);
  assert.throws(() => renderCard({ metricas: { itens: ['likes'] } }, demoData), /Invalid metricas item/);
  assert.throws(() => renderCard({ fonte: { preset: 'fantasia' } }, demoData), /Invalid fonte\.preset/);
  assert.throws(() => renderCard({ layout: 'horizontal', tamanho: { largura: 400 } }, demoData), /at least/);
});

test('font presets, compact density, and border width affect SVG output', () => {
  const normal = renderCard({ fonte: { preset: 'mono' } }, demoData);
  const compact = renderCard({ fonte: { preset: 'mono' }, tamanho: { densidade: 'compacta' } }, demoData);
  assert.match(normal, /font-family="Cascadia Code, Consolas, Menlo, monospace"/);
  assert.ok(Number(compact.match(/height="([\d.]+)"/)[1]) < Number(normal.match(/height="([\d.]+)"/)[1]));

  const bordered = renderCard({ cores: { borda: '#fff' }, tamanho: { larguraBorda: 3 } }, demoData);
  assert.match(bordered, /stroke-width="3"/);
});

test('numeric configuration limits are validated', () => {
  assert.throws(() => renderCard({ fonte: { tamanho: 0 } }, demoData), /fonte\.tamanho must be/);
  assert.throws(() => renderCard({ tamanho: { escala: 5 } }, demoData), /tamanho\.escala must be/);
  assert.throws(() => renderCard({ tamanho: { larguraBorda: -1 } }, demoData), /tamanho\.larguraBorda must be/);
  assert.throws(() => renderCard({ fundo: { escurecer: 1.1 } }, demoData), /fundo\.escurecer must be/);
  assert.throws(() => renderCard({ fundo: { angulo: NaN } }, demoData), /fundo\.angulo must be/);
  assert.throws(() => renderCard({ linguagens: { max: 2.5 } }, demoData), /linguagens\.max must be/);
});

test('image and font paths require a supported extension and type', () => {
  assert.throws(() => renderCard({ fundo: { imagem: 'fundo.svg' } }, demoData), /Unsupported file format/);
  assert.throws(() => renderCard({ fonte: { arquivo: 42 } }, demoData), /File path/);
});

test('cards still render when there are no repositories', () => {
  const svg = renderCard({}, { ...demoData, repositories: [] });
  assert.doesNotMatch(svg, /Linguagens mais usadas|NaN/);
});

test('repository counts use a neutral label and repository names are never rendered', () => {
  const data = {
    ...demoData,
    repositories: [{ name: 'private-project-secret', fullName: 'org/private-project-secret', stars: 4, languages: [{ name: 'Rust', color: '#dea584', bytes: 1200 }] }],
  };
  const svg = renderCard({}, data);
  assert.match(svg, />Repositórios</);
  assert.doesNotMatch(svg, /private-project-secret/);
  assert.match(svg, />Rust /);
});

test('repository exclusions accept owner/name case-insensitively', () => {
  const dataWithOwners = { ...demoData, repositories: demoData.repositories.map((repo) => ({ ...repo, fullName: `Org/${repo.name}` })) };
  const svg = renderCard({ linguagens: { ignorarRepos: ['org/projeto-api'], agruparOutras: false } }, dataWithOwners);
  assert.doesNotMatch(svg, />C# /);
  assert.match(svg, />Python /);
});
