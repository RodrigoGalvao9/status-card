// Regenerate the example gallery with: node exemplos/gerar.mjs
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const examplesDirectory = fileURLToPath(new URL('.', import.meta.url));
const generatorPath = fileURLToPath(new URL('../src/gerar.mjs', import.meta.url));

for (const file of readdirSync(examplesDirectory, { recursive: true }).filter((entry) => entry.endsWith('.json'))) {
  const configPath = examplesDirectory + file;
  execFileSync('node', [generatorPath, '--demo', '--config', configPath, '--saida', configPath.replace(/\.json$/, '.svg')], { stdio: 'inherit' });
}
