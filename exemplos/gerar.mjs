// regenera a galeria: node exemplos/gerar.mjs
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const pasta = fileURLToPath(new URL('.', import.meta.url));
const gerador = fileURLToPath(new URL('../src/gerar.mjs', import.meta.url));

for (const arquivo of readdirSync(pasta, { recursive: true }).filter((a) => a.endsWith('.json'))) {
  const config = pasta + arquivo;
  execFileSync('node', [gerador, '--demo', '--config', config, '--saida', config.replace(/\.json$/, '.svg')], { stdio: 'inherit' });
}
