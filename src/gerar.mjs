import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { renderCard } from './card.mjs';
import { fetchProfileData } from './dados.mjs';
import { fetchSteamData } from './steam.mjs';

const { values: args } = parseArgs({
  options: { config: { type: 'string' }, saida: { type: 'string' }, demo: { type: 'boolean' } },
});

const configPath = args.config ?? process.env.CONFIG ?? 'status.config.json';
const outputPath = args.saida ?? process.env.SAIDA ?? 'data/status.svg';
const demo = args.demo ?? process.env.DEMO === 'true';

if (!existsSync(configPath)) throw new Error(`Configuration file not found: ${configPath}`);
const config = JSON.parse(readFileSync(configPath, 'utf8'));

const data = demo
  ? JSON.parse(readFileSync(new URL('./demo.json', import.meta.url), 'utf8'))
  : await fetchProfileData(process.env.USUARIO, process.env.GITHUB_TOKEN, {
      ...config.repositorios,
      periodoContribuicoes: config.periodoContribuicoes,
    });

// The Steam block is optional; the card renders without it unless steam.ativo is true.
if (config.steam?.ativo === true && !demo) {
  const steam = await fetchSteamData(process.env.STEAM_ID, process.env.STEAM_API_KEY, config.steam);
  data.metrics = { ...data.metrics, ...steam.metrics };
  data.steam = { games: steam.games };
}

// Resolve image and font paths relative to the configuration file.
const svg = renderCard(config, data, { baseDirectory: dirname(resolve(configPath)), demo });

mkdirSync(dirname(resolve(outputPath)), { recursive: true });
writeFileSync(outputPath, svg);

const sizeKb = Math.round(Buffer.byteLength(svg) / 1024);
console.log(`${outputPath} generated (${sizeKb} KB, ${data.repositories.length} repositories)`);
if (sizeKb > 1024) console.warn('Warning: card exceeds 1 MB. Reduce the background image or font size.');
