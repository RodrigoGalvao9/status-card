import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { montarCard } from './card.mjs';
import { buscarDados } from './dados.mjs';

const { values: args } = parseArgs({
  options: { config: { type: 'string' }, saida: { type: 'string' }, demo: { type: 'boolean' } },
});

const caminhoConfig = args.config ?? process.env.CONFIG ?? 'status.config.json';
const saida = args.saida ?? process.env.SAIDA ?? 'data/status.svg';
const demo = args.demo ?? process.env.DEMO === 'true';

if (!existsSync(caminhoConfig)) throw new Error(`Configuração não encontrada: ${caminhoConfig}`);
const config = JSON.parse(readFileSync(caminhoConfig, 'utf8'));

const dados = demo
  ? JSON.parse(readFileSync(new URL('./demo.json', import.meta.url), 'utf8'))
  : await buscarDados(process.env.USUARIO, process.env.GITHUB_TOKEN, config.repositorios);

// imagem e fonte são resolvidas a partir da pasta do arquivo de configuração
const svg = montarCard(config, dados, { pastaBase: dirname(resolve(caminhoConfig)), demo });

mkdirSync(dirname(resolve(saida)), { recursive: true });
writeFileSync(saida, svg);

const tamanhoKb = Math.round(Buffer.byteLength(svg) / 1024);
console.log(`${saida} gerado (${tamanhoKb} KB, ${dados.repos.length} repositórios)`);
if (tamanhoKb > 1024) console.warn('Aviso: card acima de 1 MB. Reduza a imagem de fundo ou a fonte.');
