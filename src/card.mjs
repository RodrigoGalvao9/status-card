import { readFileSync } from 'node:fs';
import { extname, resolve } from 'node:path';
import { padrao, temas, textos } from './temas.mjs';

const tiposImagem = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp' };
const tiposFonte = { '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.otf': 'font/otf' };
// usadas quando a linguagem não tem cor oficial e na fatia "Outras"
const coresReserva = ['#8b949e', '#6e7681', '#b1bac4', '#484f58'];

const escapar = (valor) => String(valor).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const num = (n) => Number(n.toFixed(2));

// mescla objetos por chave; listas e valores simples são substituídos
function mesclar(base, extra = {}) {
  const resultado = { ...base };
  for (const [chave, valor] of Object.entries(extra)) {
    const ehObjeto = valor && typeof valor === 'object' && !Array.isArray(valor);
    resultado[chave] = ehObjeto ? mesclar(base[chave] ?? {}, valor) : valor;
  }
  return resultado;
}

function validar(nome, valor, opcoes) {
  if (!opcoes.includes(valor)) throw new Error(`${nome} inválido: "${valor}". Opções: ${opcoes.join(', ')}`);
}

function embutir(pastaBase, arquivo, tipos) {
  const tipo = tipos[extname(arquivo).toLowerCase()];
  if (!tipo) throw new Error(`Formato não suportado: ${arquivo}. Use ${Object.keys(tipos).join(', ')}`);
  return `data:${tipo};base64,${readFileSync(resolve(pastaBase, arquivo)).toString('base64')}`;
}

function agruparLinguagens(repos, opcoes, rotuloOutras) {
  const mapa = new Map();
  for (const repo of repos) {
    if (opcoes.ignorarRepos.some((r) => r === repo.nome || r.toLowerCase() === repo.completo?.toLowerCase())) continue;
    for (const { nome, cor, bytes } of repo.linguagens) {
      if (opcoes.ignorar.includes(nome)) continue;
      const atual = mapa.get(nome) ?? { nome, cor, bytes: 0 };
      atual.bytes += bytes;
      mapa.set(nome, atual);
    }
  }
  const ordenadas = [...mapa.values()].sort((a, b) => b.bytes - a.bytes);
  const lista = ordenadas.slice(0, opcoes.max);
  const resto = ordenadas.slice(opcoes.max).reduce((soma, l) => soma + l.bytes, 0);
  if (opcoes.agruparOutras && resto > 0) lista.push({ nome: rotuloOutras, cor: coresReserva[0], bytes: resto });
  const total = lista.reduce((soma, l) => soma + l.bytes, 0);
  return lista.map((l) => ({ ...l, fracao: l.bytes / total }));
}

export function montarCard(configUsuario, dados, { pastaBase = '.', demo = false, agora = new Date() } = {}) {
  const nomeTema = configUsuario.tema ?? padrao.tema;
  validar('tema', nomeTema, Object.keys(temas));
  const config = mesclar(mesclar(padrao, temas[nomeTema]), configUsuario);
  const { tamanho, fonte, fundo, cores, metricas, linguagens } = config;

  validar('idioma', config.idioma, Object.keys(textos));
  validar('layout', config.layout, ['vertical', 'horizontal']);
  validar('metricas.formato', metricas.formato, ['lista', 'grade', 'oculto']);
  validar('linguagens.formato', linguagens.formato, ['barra', 'barras', 'rosca', 'pizza', 'blocos', 'lista', 'oculto']);
  validar('fundo.ajuste', fundo.ajuste, ['cobrir', 'conter']);

  const t = textos[config.idioma];
  const fs = fonte.tamanho;
  const m = tamanho.margem;
  const horizontal = config.layout === 'horizontal';
  const minimo = horizontal ? 600 : 300;
  const largura = tamanho.largura ?? (horizontal ? 760 : 480);
  if (largura < minimo) throw new Error(`tamanho.largura mínima no layout ${config.layout}: ${minimo}`);

  // largura aproximada: o SVG não mede texto, então estimamos pelo número de caracteres
  const medir = (texto, px = fs) => String(texto).length * px * 0.58;
  const cortar = (texto, espaco, px = fs) => {
    if (medir(texto, px) <= espaco) return String(texto);
    return `${String(texto).slice(0, Math.max(1, Math.floor(espaco / (px * 0.58)) - 1))}…`;
  };

  const partes = [];
  const texto = (x, y, conteudo, extra = '') => partes.push(`<text x="${num(x)}" y="${num(y)}" ${extra}>${escapar(conteudo)}</text>`);
  const retangulo = (x, y, w, h, cor, extra = '') => partes.push(`<rect x="${num(x)}" y="${num(y)}" width="${num(w)}" height="${num(h)}" fill="${escapar(cor)}" ${extra}/>`);

  function desenharMetricas(x, y, w) {
    const itens = metricas.itens.map((chave) => {
      validar('item de metricas', chave, Object.keys(t.metricas));
      return { rotulo: t.metricas[chave][0], curto: t.metricas[chave][1], valor: dados.metricas[chave].toLocaleString(t.local) };
    });

    if (metricas.formato === 'lista') {
      itens.forEach((item, i) => {
        const base = y + fs + i * fs * 1.85;
        texto(x, base, cortar(item.rotulo, w - medir(item.valor) - 12));
        texto(x + w, base, item.valor, `text-anchor="end" font-weight="700" fill="${escapar(cores.destaque)}"`);
      });
      return y + itens.length * fs * 1.85;
    }

    const colunas = Math.max(1, Math.min(itens.length, Math.floor(w / (fs * 7.5))));
    const celula = w / colunas;
    const alturaLinha = fs * 4;
    itens.forEach((item, i) => {
      const centro = x + (i % colunas) * celula + celula / 2;
      const topo = y + Math.floor(i / colunas) * alturaLinha;
      texto(centro, topo + fs * 1.8, item.valor, `text-anchor="middle" font-weight="700" font-size="${num(fs * 1.8)}" fill="${escapar(cores.destaque)}"`);
      texto(centro, topo + fs * 3.1, cortar(item.curto, celula - 8, fs * 0.85), `text-anchor="middle" font-size="${num(fs * 0.85)}"`);
    });
    return y + Math.ceil(itens.length / colunas) * alturaLinha;
  }

  function desenharLinguagens(x, y, w) {
    const lista = agruparLinguagens(dados.repos, linguagens, t.outras);
    if (!lista.length) return y;

    lista.forEach((l, i) => {
      l.opacidade = 1;
      if (Array.isArray(linguagens.cores)) l.cor = linguagens.cores[i % linguagens.cores.length];
      else if (linguagens.cores === 'tema') {
        l.cor = cores.destaque;
        l.opacidade = num(1 - i * (0.75 / lista.length));
      } else l.cor ??= coresReserva[i % coresReserva.length];
    });
    const pintura = (l) => `fill-opacity="${l.opacidade}"`;
    const percentual = (l) => `${(l.fracao * 100).toLocaleString(t.local, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;

    texto(x, y + fs, cortar(t.linguagens, w), `font-weight="700" fill="${escapar(cores.titulo)}"`);
    y += fs * 2;

    // legenda em quantas colunas couberem; devolve a altura ocupada
    const legenda = (lx, ly, lw) => {
      const necessario = Math.max(...lista.map((l) => medir(`${l.nome} ${percentual(l)}`))) + 28;
      const colunas = Math.max(1, Math.floor(lw / necessario));
      lista.forEach((l, i) => {
        const cx = lx + (i % colunas) * (lw / colunas);
        const base = ly + fs + Math.floor(i / colunas) * fs * 1.7;
        partes.push(`<circle cx="${num(cx + 5)}" cy="${num(base - fs * 0.35)}" r="5" fill="${escapar(l.cor)}" ${pintura(l)}/>`);
        texto(cx + 18, base, cortar(`${l.nome} ${percentual(l)}`, lw / colunas - 18));
      });
      return Math.ceil(lista.length / colunas) * fs * 1.7;
    };

    switch (linguagens.formato) {
      case 'barra': {
        let inicio = x;
        for (const l of lista) {
          retangulo(inicio, y, l.fracao * w, 10, l.cor, pintura(l));
          inicio += l.fracao * w;
        }
        return y + 20 + legenda(x, y + 20, w);
      }
      case 'barras': {
        const colunaNome = Math.min(w * 0.4, Math.max(...lista.map((l) => medir(l.nome))) + 10);
        const espacoBarra = w - colunaNome - fs * 4.5;
        lista.forEach((l, i) => {
          const topo = y + i * fs * 1.8;
          texto(x, topo + fs, cortar(l.nome, colunaNome - 6));
          retangulo(x + colunaNome, topo + fs * 0.25, espacoBarra, fs * 0.75, cores.texto, 'rx="4" fill-opacity="0.15"');
          retangulo(x + colunaNome, topo + fs * 0.25, l.fracao * espacoBarra, fs * 0.75, l.cor, `rx="4" ${pintura(l)}`);
          texto(x + w, topo + fs, percentual(l), 'text-anchor="end"');
        });
        return y + lista.length * fs * 1.8;
      }
      case 'rosca':
      case 'pizza': {
        const diametro = Math.min(150, w * 0.4);
        const espessura = linguagens.formato === 'pizza' ? diametro / 2 : diametro * 0.18;
        const raio = (diametro - espessura) / 2;
        const volta = 2 * Math.PI * raio;
        const alturaLegenda = lista.length * fs * 1.7;
        const altura = Math.max(diametro, alturaLegenda);
        const cx = x + diametro / 2;
        const cy = y + altura / 2;
        let percorrido = 0;
        for (const l of lista) {
          partes.push(`<circle cx="${num(cx)}" cy="${num(cy)}" r="${num(raio)}" fill="none" stroke="${escapar(l.cor)}" stroke-opacity="${l.opacidade}" stroke-width="${num(espessura)}" stroke-dasharray="${num(l.fracao * volta)} ${num(volta)}" stroke-dashoffset="${num(-percorrido * volta)}" transform="rotate(-90 ${num(cx)} ${num(cy)})"/>`);
          percorrido += l.fracao;
        }
        lista.forEach((l, i) => {
          const base = y + (altura - alturaLegenda) / 2 + fs + i * fs * 1.7;
          const lx = x + diametro + 24;
          partes.push(`<circle cx="${num(lx + 5)}" cy="${num(base - fs * 0.35)}" r="5" fill="${escapar(l.cor)}" ${pintura(l)}/>`);
          texto(lx + 18, base, cortar(`${l.nome} ${percentual(l)}`, w - diametro - 42));
        });
        return y + altura;
      }
      case 'blocos': {
        // 100 blocos = 100%; as sobras vão para as maiores frações decimais
        const quantidades = lista.map((l) => Math.floor(l.fracao * 100));
        const porSobra = lista.map((l, i) => [(l.fracao * 100) % 1, i]).sort((a, b) => b[0] - a[0]);
        const faltam = 100 - quantidades.reduce((a, b) => a + b, 0);
        for (let k = 0; k < faltam; k++) quantidades[porSobra[k % lista.length][1]]++;
        const lado = w / 25;
        let posicao = 0;
        lista.forEach((l, i) => {
          for (let k = 0; k < quantidades[i]; k++, posicao++) {
            retangulo(x + (posicao % 25) * lado, y + Math.floor(posicao / 25) * lado, lado - 3, lado - 3, l.cor, `rx="3" ${pintura(l)}`);
          }
        });
        return y + 4 * lado + 8 + legenda(x, y + 4 * lado + 8, w);
      }
      default:
        return y + legenda(x, y, w);
    }
  }

  let y = m;
  const titulo = config.titulo ?? t.titulo;
  if (titulo) {
    texto(m, y + fs * 1.4, cortar(titulo, largura - 2 * m, fs * 1.45), `font-size="${num(fs * 1.45)}" font-weight="700" fill="${escapar(cores.titulo)}"`);
    y += fs * 2.5;
  }

  const temMetricas = metricas.formato !== 'oculto' && metricas.itens.length > 0;
  const temLinguagens = linguagens.formato !== 'oculto';
  const util = largura - 2 * m;
  if (horizontal && temMetricas && temLinguagens) {
    const coluna = (util - 32) / 2;
    y = Math.max(desenharMetricas(m, y, coluna), desenharLinguagens(m + coluna + 32, y, coluna));
  } else {
    if (temMetricas) y = desenharMetricas(m, y, util) + (temLinguagens ? fs : 0);
    if (temLinguagens) y = desenharLinguagens(m, y, util);
  }

  if (config.mostrarData || demo) {
    y += fs * 1.4;
    const data = agora.toLocaleDateString(t.local, { timeZone: config.fusoHorario });
    texto(largura - m, y, demo ? t.demo : `${t.atualizado} ${data}`, `text-anchor="end" font-size="${num(fs * 0.8)}" fill-opacity="0.8"`);
  }
  const altura = Math.ceil(y + m * 0.75);

  // o fundo é montado por último porque a altura depende do conteúdo
  const definicoes = [`<clipPath id="recorte"><rect width="${largura}" height="${altura}" rx="${tamanho.raio}"/></clipPath>`];
  const camadas = [];
  if (!fundo.transparente) {
    let preenchimento = fundo.cores[0] ?? '#000000';
    if (fundo.cores.length > 1) {
      const radianos = ((fundo.angulo - 90) * Math.PI) / 180;
      const dx = Math.cos(radianos) / 2;
      const dy = Math.sin(radianos) / 2;
      const paradas = fundo.cores.map((cor, i) => `<stop offset="${num(i / (fundo.cores.length - 1))}" stop-color="${escapar(cor)}"/>`).join('');
      definicoes.push(`<linearGradient id="fundo" x1="${num(0.5 - dx)}" y1="${num(0.5 - dy)}" x2="${num(0.5 + dx)}" y2="${num(0.5 + dy)}">${paradas}</linearGradient>`);
      preenchimento = 'url(#fundo)';
    }
    camadas.push(`<rect width="${largura}" height="${altura}" fill="${escapar(preenchimento)}"/>`);
  }
  if (fundo.imagem) {
    const modo = fundo.ajuste === 'cobrir' ? 'slice' : 'meet';
    camadas.push(`<image href="${embutir(pastaBase, fundo.imagem, tiposImagem)}" width="${largura}" height="${altura}" preserveAspectRatio="xMidYMid ${modo}"/>`);
    camadas.push(`<rect width="${largura}" height="${altura}" fill="#000000" fill-opacity="${Number(fundo.escurecer)}"/>`);
  }

  let familia = fonte.familia;
  let estilo = '';
  if (fonte.arquivo) {
    estilo = `<style>@font-face { font-family: 'FonteDoCard'; src: url('${embutir(pastaBase, fonte.arquivo, tiposFonte)}'); }</style>\n`;
    familia = `FonteDoCard, ${familia}`;
  }

  const borda = cores.borda
    ? `<rect x="0.5" y="0.5" width="${largura - 1}" height="${altura - 1}" rx="${tamanho.raio}" fill="none" stroke="${escapar(cores.borda)}"/>`
    : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${num(largura * tamanho.escala)}" height="${num(altura * tamanho.escala)}" viewBox="0 0 ${largura} ${altura}" role="img" aria-label="${escapar(titulo || t.titulo)}">
${estilo}<defs>${definicoes.join('')}</defs>
<g clip-path="url(#recorte)">${camadas.join('')}</g>
${borda}
<g fill="${escapar(cores.texto)}" font-family="${escapar(familia)}" font-size="${fs}">
${partes.join('\n')}
</g>
</svg>
`;
}
