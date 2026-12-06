import { readFileSync } from 'node:fs';
import { extname, resolve } from 'node:path';
import { validateSteamOptions } from './steam.mjs';
import { defaults, fontPresets, themes, translations } from './temas.mjs';

const imageMimeTypes = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp' };
const fontMimeTypes = { '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf', '.otf': 'font/otf' };
// Used when a language has no official color and for the "Other" segment.
const fallbackColors = ['#8b949e', '#6e7681', '#b1bac4', '#484f58'];

const escapeXml = (value) => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const formatNumber = (value) => Number(value.toFixed(2));

// Merge objects by key; arrays and primitive values replace the base value.
function mergeObjects(base, extra = {}) {
  const result = { ...base };
  for (const [key, value] of Object.entries(extra)) {
    const isObject = value && typeof value === 'object' && !Array.isArray(value);
    result[key] = isObject ? mergeObjects(base[key] ?? {}, value) : value;
  }
  return result;
}

function validateOption(name, value, options) {
  if (!options.includes(value)) throw new Error(`Invalid ${name}: "${value}". Options: ${options.join(', ')}`);
}

function validateNumber(name, value, minimum, maximum, integer = false) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < minimum || value > maximum || (integer && !Number.isInteger(value))) {
    const format = integer ? 'an integer' : 'a number';
    throw new Error(`${name} must be ${format} between ${minimum} and ${maximum}`);
  }
}

function embedFile(baseDirectory, filePath, mimeTypes) {
  if (typeof filePath !== 'string' || !filePath.trim()) throw new Error('File path must be a non-empty string');
  const mimeType = mimeTypes[extname(filePath).toLowerCase()];
  if (!mimeType) throw new Error(`Unsupported file format: ${filePath}. Use ${Object.keys(mimeTypes).join(', ')}`);
  return `data:${mimeType};base64,${readFileSync(resolve(baseDirectory, filePath)).toString('base64')}`;
}

function groupLanguages(repositories, options, otherLabel) {
  const grouped = new Map();
  for (const repository of repositories) {
    if (options.ignorarRepos.some((name) => name === repository.name || name.toLowerCase() === repository.fullName?.toLowerCase())) continue;
    for (const { name, color, bytes } of repository.languages) {
      if (options.ignorar.includes(name)) continue;
      const current = grouped.get(name) ?? { name, color, bytes: 0 };
      current.bytes += bytes;
      grouped.set(name, current);
    }
  }
  const sorted = [...grouped.values()].sort((a, b) => b.bytes - a.bytes);
  const list = sorted.slice(0, options.max);
  const remainder = sorted.slice(options.max).reduce((sum, language) => sum + language.bytes, 0);
  if (options.agruparOutras && remainder > 0) list.push({ name: otherLabel, color: fallbackColors[0], bytes: remainder });
  const total = list.reduce((sum, language) => sum + language.bytes, 0);
  return list.map((language) => ({ ...language, fraction: language.bytes / total }));
}

export function renderCard(userConfig, data, { baseDirectory = '.', demo = false, now = new Date() } = {}) {
  const themeName = userConfig.tema ?? defaults.tema;
  validateOption('tema', themeName, Object.keys(themes));
  const config = mergeObjects(mergeObjects(defaults, themes[themeName]), userConfig);
  const { tamanho: size, fonte: font, fundo: background, cores: colors, metricas: metricsConfig, linguagens: languagesConfig } = config;

  validateOption('idioma', config.idioma, Object.keys(translations));
  validateOption('layout', config.layout, ['vertical', 'horizontal']);
  validateOption('metricas.formato', metricsConfig.formato, ['lista', 'grade', 'oculto']);
  validateOption('linguagens.formato', languagesConfig.formato, ['barra', 'barras', 'rosca', 'pizza', 'blocos', 'lista', 'oculto']);
  validateOption('fundo.ajuste', background.ajuste, ['cobrir', 'conter']);
  validateOption('tamanho.densidade', size.densidade, ['normal', 'compacta']);
  if (font.preset != null) validateOption('fonte.preset', font.preset, Object.keys(fontPresets));
  if (typeof config.calendarioContribuicoes !== 'boolean') throw new Error('calendarioContribuicoes must be true or false');
  if (typeof config.animacoes !== 'boolean') throw new Error('animacoes must be true or false');

  const steam = validateSteamOptions(config.steam);
  if (steam.ativo && !data.steam) throw new Error('steam.ativo is true but no Steam data was provided');

  validateNumber('fonte.tamanho', font.tamanho, 8, 48);
  validateNumber('tamanho.escala', size.escala, 0.25, 4);
  validateNumber('tamanho.margem', size.margem, 0, 128);
  validateNumber('tamanho.raio', size.raio, 0, 256);
  validateNumber('tamanho.larguraBorda', size.larguraBorda, 0, 8);
  validateNumber('fundo.angulo', background.angulo, 0, 360);
  validateNumber('fundo.escurecer', background.escurecer, 0, 1);
  validateNumber('linguagens.max', languagesConfig.max, 1, 50, true);

  const translation = translations[config.idioma];
  const fontSize = font.tamanho;
  const margin = size.margem;
  const spacingFactor = size.densidade === 'compacta' ? 0.8 : 1;
  const horizontal = config.layout === 'horizontal';
  const minimumWidth = horizontal ? 600 : 300;
  const width = size.largura ?? (horizontal ? 760 : 480);
  if (size.largura != null) validateNumber('tamanho.largura', width, 1, 4096);
  if (width < minimumWidth) throw new Error(`tamanho.largura must be at least ${minimumWidth} for the ${config.layout} layout`);

  // SVG does not measure text, so approximate its width by character count.
  const measureText = (text, px = fontSize) => String(text).length * px * 0.58;
  const truncateText = (text, availableSpace, px = fontSize) => {
    if (measureText(text, px) <= availableSpace) return String(text);
    return `${String(text).slice(0, Math.max(1, Math.floor(availableSpace / (px * 0.58)) - 1))}…`;
  };

  const elements = [];
  const addText = (x, y, content, attributes = '') => elements.push(`<text x="${formatNumber(x)}" y="${formatNumber(y)}" ${attributes}>${escapeXml(content)}</text>`);
  const addRect = (x, y, rectWidth, rectHeight, color, attributes = '') => {
    const element = `<rect x="${formatNumber(x)}" y="${formatNumber(y)}" width="${formatNumber(rectWidth)}" height="${formatNumber(rectHeight)}" fill="${escapeXml(color)}" ${attributes}/>`;
    elements.push(element);
  };

  function drawMetrics(x, y, availableWidth) {
    const items = metricsConfig.itens.map((metricId) => {
      validateOption('metricas item', metricId, Object.keys(translation.metrics));
      const value = data.metrics[metricId];
      if (value === undefined && metricId.startsWith('steam')) throw new Error(`Metric ${metricId} requires steam.ativo: true`);
      if (typeof value !== 'number' || !Number.isFinite(value)) throw new Error(`Missing or invalid metric data: ${metricId}`);
      return {
        label: translation.metrics[metricId][0],
        shortLabel: translation.metrics[metricId][1],
        value: value.toLocaleString(translation.locale),
      };
    });

    if (metricsConfig.formato === 'lista') {
      items.forEach((item, index) => {
        const baseline = y + fontSize + index * fontSize * 1.85 * spacingFactor;
        addText(x, baseline, truncateText(item.label, availableWidth - measureText(item.value) - 12));
        addText(x + availableWidth, baseline, item.value, `text-anchor="end" font-weight="700" fill="${escapeXml(colors.destaque)}"`);
      });
      return y + items.length * fontSize * 1.85 * spacingFactor;
    }

    const columns = Math.max(1, Math.min(items.length, Math.floor(availableWidth / (fontSize * 7.5))));
    const cellWidth = availableWidth / columns;
    const rowHeight = fontSize * 4 * spacingFactor;
    items.forEach((item, index) => {
      const center = x + (index % columns) * cellWidth + cellWidth / 2;
      const top = y + Math.floor(index / columns) * rowHeight;
      addText(center, top + fontSize * 1.8, item.value, `text-anchor="middle" font-weight="700" font-size="${formatNumber(fontSize * 1.8)}" fill="${escapeXml(colors.destaque)}"`);
      addText(center, top + fontSize * 3.1, truncateText(item.shortLabel, cellWidth - 8, fontSize * 0.85), `text-anchor="middle" font-size="${formatNumber(fontSize * 0.85)}"`);
    });
    return y + Math.ceil(items.length / columns) * rowHeight;
  }

  function drawLanguages(x, y, availableWidth) {
    const list = groupLanguages(data.repositories, languagesConfig, translation.other);
    if (!list.length) return y;

    list.forEach((language, index) => {
      language.opacity = 1;
      if (Array.isArray(languagesConfig.cores)) language.color = languagesConfig.cores[index % languagesConfig.cores.length];
      else if (languagesConfig.cores === 'tema') {
        language.color = colors.destaque;
        language.opacity = formatNumber(1 - index * (0.75 / list.length));
      } else language.color ??= fallbackColors[index % fallbackColors.length];
    });
    const paint = (language) => `fill-opacity="${language.opacity}"`;
    const animated = (index = 0) => config.animacoes
      ? `class="animated-bar" style="animation-delay:${index * 80}ms"`
      : '';
    const formatPercentage = (language) => `${(language.fraction * 100).toLocaleString(translation.locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`;

    addText(x, y + fontSize, truncateText(translation.languages, availableWidth), `font-weight="700" fill="${escapeXml(colors.titulo)}"`);
    y += fontSize * 2;

    // Fit the legend into as many columns as possible and return its height.
    const drawLegend = (legendX, legendY, legendWidth) => {
      const requiredWidth = Math.max(...list.map((language) => measureText(`${language.name} ${formatPercentage(language)}`))) + 28;
      const columns = Math.max(1, Math.floor(legendWidth / requiredWidth));
      list.forEach((language, index) => {
        const columnX = legendX + (index % columns) * (legendWidth / columns);
        const baseline = legendY + fontSize + Math.floor(index / columns) * fontSize * 1.7 * spacingFactor;
        elements.push(`<circle cx="${formatNumber(columnX + 5)}" cy="${formatNumber(baseline - fontSize * 0.35)}" r="5" fill="${escapeXml(language.color)}" ${paint(language)}/>`);
        addText(columnX + 18, baseline, truncateText(`${language.name} ${formatPercentage(language)}`, legendWidth / columns - 18));
      });
      return Math.ceil(list.length / columns) * fontSize * 1.7 * spacingFactor;
    };

    switch (languagesConfig.formato) {
      case 'barra': {
        let start = x;
        list.forEach((language, index) => {
          addRect(start, y, language.fraction * availableWidth, 10, language.color, `${paint(language)} ${animated(index)}`);
          start += language.fraction * availableWidth;
        });
        return y + 20 + drawLegend(x, y + 20, availableWidth);
      }
      case 'barras': {
        const nameColumnWidth = Math.min(availableWidth * 0.4, Math.max(...list.map((language) => measureText(language.name))) + 10);
        const barWidth = availableWidth - nameColumnWidth - fontSize * 4.5;
        list.forEach((language, index) => {
          const top = y + index * fontSize * 1.8 * spacingFactor;
          addText(x, top + fontSize, truncateText(language.name, nameColumnWidth - 6));
          addRect(x + nameColumnWidth, top + fontSize * 0.25, barWidth, fontSize * 0.75, colors.texto, 'rx="4" fill-opacity="0.15"');
          addRect(x + nameColumnWidth, top + fontSize * 0.25, language.fraction * barWidth, fontSize * 0.75, language.color, `rx="4" ${paint(language)} ${animated(index)}`);
          addText(x + availableWidth, top + fontSize, formatPercentage(language), 'text-anchor="end"');
        });
        return y + list.length * fontSize * 1.8 * spacingFactor;
      }
      case 'rosca':
      case 'pizza': {
        const diameter = Math.min(150, availableWidth * 0.4);
        const thickness = languagesConfig.formato === 'pizza' ? diameter / 2 : diameter * 0.18;
        const radius = (diameter - thickness) / 2;
        const circumference = 2 * Math.PI * radius;
        const legendHeight = list.length * fontSize * 1.7 * spacingFactor;
        const height = Math.max(diameter, legendHeight);
        const centerX = x + diameter / 2;
        const centerY = y + height / 2;
        let offset = 0;
        for (const language of list) {
          elements.push(`<circle cx="${formatNumber(centerX)}" cy="${formatNumber(centerY)}" r="${formatNumber(radius)}" fill="none" stroke="${escapeXml(language.color)}" stroke-opacity="${language.opacity}" stroke-width="${formatNumber(thickness)}" stroke-dasharray="${formatNumber(language.fraction * circumference)} ${formatNumber(circumference)}" stroke-dashoffset="${formatNumber(-offset * circumference)}" transform="rotate(-90 ${formatNumber(centerX)} ${formatNumber(centerY)})"/>`);
          offset += language.fraction;
        }
        list.forEach((language, index) => {
          const baseline = y + (height - legendHeight) / 2 + fontSize + index * fontSize * 1.7 * spacingFactor;
          const legendX = x + diameter + 24;
          elements.push(`<circle cx="${formatNumber(legendX + 5)}" cy="${formatNumber(baseline - fontSize * 0.35)}" r="5" fill="${escapeXml(language.color)}" ${paint(language)}/>`);
          addText(legendX + 18, baseline, truncateText(`${language.name} ${formatPercentage(language)}`, availableWidth - diameter - 42));
        });
        return y + height;
      }
      case 'blocos': {
        // 100 blocks = 100%; distribute the remainder to the largest fractional parts.
        const counts = list.map((language) => Math.floor(language.fraction * 100));
        const remainderOrder = list.map((language, index) => [(language.fraction * 100) % 1, index]).sort((a, b) => b[0] - a[0]);
        const remaining = 100 - counts.reduce((sum, count) => sum + count, 0);
        for (let index = 0; index < remaining; index++) counts[remainderOrder[index % list.length][1]]++;
        const blockSize = availableWidth / 25;
        let position = 0;
        list.forEach((language, index) => {
          for (let count = 0; count < counts[index]; count++, position++) {
            addRect(x + (position % 25) * blockSize, y + Math.floor(position / 25) * blockSize, blockSize - 3, blockSize - 3, language.color, `rx="3" ${paint(language)}`);
          }
        });
        return y + 4 * blockSize + 8 + drawLegend(x, y + 4 * blockSize + 8, availableWidth);
      }
      default:
        return y + drawLegend(x, y, availableWidth);
    }
  }

  function drawSteamGames(x, y, availableWidth) {
    const games = data.steam.games.slice(0, steam.topJogos);
    if (!games.length) return y;

    const heading = steam.ordenar === 'recentes' ? translation.steamRecent : translation.steamTotal;
    addText(x, y + fontSize, truncateText(heading, availableWidth), `font-weight="700" fill="${escapeXml(colors.titulo)}"`);
    y += fontSize * 2;

    const formatHours = (hours) => `${hours.toLocaleString(translation.locale, { maximumFractionDigits: 1 })} h`;
    const maxHours = Math.max(...games.map((game) => game.hours), 1);
    const hoursColumnWidth = Math.max(...games.map((game) => measureText(formatHours(game.hours)))) + 6;
    const nameColumnWidth = Math.min(availableWidth * 0.4, Math.max(...games.map((game) => measureText(game.name))) + 10);
    const barWidth = Math.max(10, availableWidth - nameColumnWidth - hoursColumnWidth - 8);
    games.forEach((game, index) => {
      const top = y + index * fontSize * 1.8 * spacingFactor;
      addText(x, top + fontSize, truncateText(game.name, nameColumnWidth - 6));
      addRect(x + nameColumnWidth, top + fontSize * 0.25, barWidth, fontSize * 0.75, colors.texto, 'rx="4" fill-opacity="0.15"');
      addRect(x + nameColumnWidth, top + fontSize * 0.25, (game.hours / maxHours) * barWidth, fontSize * 0.75, colors.destaque, `rx="4" ${config.animacoes ? `class="animated-bar" style="animation-delay:${index * 80}ms"` : ''}`);
      addText(x + availableWidth, top + fontSize, formatHours(game.hours), 'text-anchor="end"');
    });
    return y + games.length * fontSize * 1.8 * spacingFactor;
  }

  function drawContributionCalendar(x, y, availableWidth) {
    const days = [...(data.contributionDays ?? [])].sort((a, b) => a.date.localeCompare(b.date));
    if (!days.length) return y;

    const weeks = [];
    for (const day of days) {
      const date = new Date(`${day.date}T00:00:00Z`);
      const weekStart = date.getTime() - date.getUTCDay() * 24 * 60 * 60 * 1000;
      const lastWeek = weeks[weeks.length - 1];
      if (!lastWeek || lastWeek.start !== weekStart) weeks.push({ start: weekStart, days: [] });
      weeks[weeks.length - 1].days.push({ ...day, weekday: date.getUTCDay() });
    }

    addText(x, y + fontSize, translation.contributionCalendar, `font-weight="700" fill="${escapeXml(colors.titulo)}"`);
    const gap = Math.max(1, Math.min(2, availableWidth / (weeks.length * 5)));
    const cellSize = Math.min(10, (availableWidth - (weeks.length - 1) * gap) / weeks.length);
    const gridY = y + fontSize * 2.8;
    const maxCount = Math.max(1, ...days.map(({ count }) => count));
    let lastMonthWeek = -4;
    weeks.forEach((week, weekIndex) => {
      const firstOfMonth = week.days.find(({ date }) => date.slice(8, 10) === '01');
      if (firstOfMonth && weekIndex - lastMonthWeek >= 4) {
        const month = new Date(`${firstOfMonth.date}T00:00:00Z`)
          .toLocaleDateString(translation.locale, { month: 'short', timeZone: 'UTC' })
          .replace(/\.$/, '');
        addText(x + weekIndex * (cellSize + gap), gridY - fontSize * 0.45, month, `font-size="${formatNumber(fontSize * 0.65)}" fill-opacity="0.8"`);
        lastMonthWeek = weekIndex;
      }
      for (const day of week.days) {
        const intensity = day.count === 0 ? 0.12 : 0.35 + (day.count / maxCount) * 0.65;
        const squareX = x + weekIndex * (cellSize + gap);
        const squareY = gridY + day.weekday * (cellSize + gap);
        elements.push(`<rect x="${formatNumber(squareX)}" y="${formatNumber(squareY)}" width="${formatNumber(cellSize)}" height="${formatNumber(cellSize)}" rx="1" fill="${escapeXml(colors.destaque)}" fill-opacity="${formatNumber(intensity)}"><title>${escapeXml(`${day.date}: ${day.count} ${translation.contributionWord}`)}</title></rect>`);
      }
    });
    return gridY + 7 * (cellSize + gap) + fontSize * 0.5;
  }

  let currentY = margin;
  const title = config.titulo ?? translation.title;
  if (title) {
    addText(margin, currentY + fontSize * 1.4, truncateText(title, width - 2 * margin, fontSize * 1.45), `font-size="${formatNumber(fontSize * 1.45)}" font-weight="700" fill="${escapeXml(colors.titulo)}"`);
    currentY += fontSize * 2.5 * spacingFactor;
  }

  const hasMetrics = metricsConfig.formato !== 'oculto' && metricsConfig.itens.length > 0;
  const hasLanguages = languagesConfig.formato !== 'oculto';
  const contentWidth = width - 2 * margin;
  if (horizontal && hasMetrics && hasLanguages) {
    const columnWidth = (contentWidth - 32) / 2;
    currentY = Math.max(drawMetrics(margin, currentY, columnWidth), drawLanguages(margin + columnWidth + 32, currentY, columnWidth));
  } else {
    if (hasMetrics) currentY = drawMetrics(margin, currentY, contentWidth) + (hasLanguages ? fontSize * spacingFactor : 0);
    if (hasLanguages) currentY = drawLanguages(margin, currentY, contentWidth);
  }

  if (steam.ativo && steam.topJogos > 0 && data.steam.games.length) {
    currentY += fontSize * spacingFactor;
    currentY = drawSteamGames(margin, currentY, contentWidth);
  }

  if (config.calendarioContribuicoes) {
    currentY += fontSize * spacingFactor;
    currentY = drawContributionCalendar(margin, currentY, contentWidth);
  }

  if (config.mostrarData || demo) {
    currentY += fontSize * 1.4 * spacingFactor;
    const date = now.toLocaleDateString(translation.locale, { timeZone: config.fusoHorario });
    addText(width - margin, currentY, demo ? translation.demo : `${translation.updated} ${date}`, `text-anchor="end" font-size="${formatNumber(fontSize * 0.8)}" fill-opacity="0.8"`);
  }
  const height = Math.ceil(currentY + margin * 0.75);

  // Draw the background last because the card height depends on its content.
  const definitions = [`<clipPath id="clip"><rect width="${width}" height="${height}" rx="${size.raio}"/></clipPath>`];
  const layers = [];
  if (!background.transparente) {
    let fill = background.cores[0] ?? '#000000';
    if (background.cores.length > 1) {
      const radians = ((background.angulo - 90) * Math.PI) / 180;
      const dx = Math.cos(radians) / 2;
      const dy = Math.sin(radians) / 2;
      const stops = background.cores.map((color, index) => `<stop offset="${formatNumber(index / (background.cores.length - 1))}" stop-color="${escapeXml(color)}"/>`).join('');
      definitions.push(`<linearGradient id="background" x1="${formatNumber(0.5 - dx)}" y1="${formatNumber(0.5 - dy)}" x2="${formatNumber(0.5 + dx)}" y2="${formatNumber(0.5 + dy)}">${stops}</linearGradient>`);
      fill = 'url(#background)';
    }
    layers.push(`<rect width="${width}" height="${height}" fill="${escapeXml(fill)}"/>`);
  }
  if (background.imagem) {
    const fitMode = background.ajuste === 'cobrir' ? 'slice' : 'meet';
    layers.push(`<image href="${embedFile(baseDirectory, background.imagem, imageMimeTypes)}" width="${width}" height="${height}" preserveAspectRatio="xMidYMid ${fitMode}"/>`);
    layers.push(`<rect width="${width}" height="${height}" fill="#000000" fill-opacity="${Number(background.escurecer)}"/>`);
  }

  let fontFamily = fontPresets[font.preset] ?? font.familia;
  let fontStyle = '';
  if (font.arquivo) {
    fontStyle = `<style>@font-face { font-family: 'CardFont'; src: url('${embedFile(baseDirectory, font.arquivo, fontMimeTypes)}'); }</style>\n`;
    fontFamily = `CardFont, ${fontFamily}`;
  }

  const border = colors.borda
    ? `<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="${size.raio}" fill="none" stroke="${escapeXml(colors.borda)}" stroke-width="${size.larguraBorda}"/>`
    : '';
  const animationStyle = config.animacoes
    ? '<style>@keyframes grow-bar{from{transform:scaleX(0)}to{transform:scaleX(1)}}.animated-bar{transform-box:fill-box;transform-origin:left center;animation:grow-bar 650ms cubic-bezier(.2,.7,.2,1) both}@media(prefers-reduced-motion:reduce){.animated-bar{animation:none}}</style>'
    : '';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${formatNumber(width * size.escala)}" height="${formatNumber(height * size.escala)}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(title || translation.title)}">
${fontStyle}${animationStyle}<defs>${definitions.join('')}</defs>
<g clip-path="url(#clip)">${layers.join('')}</g>
${border}
<g fill="${escapeXml(colors.texto)}" font-family="${escapeXml(fontFamily)}" font-size="${fontSize}">
${elements.join('\n')}
</g>
</svg>
`;
}
