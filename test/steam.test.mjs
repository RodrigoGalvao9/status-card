import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { renderCard } from '../src/card.mjs';
import { buildSteamData, fetchSteamData, parseSteamProfile, validateSteamOptions } from '../src/steam.mjs';

const demoData = JSON.parse(readFileSync(new URL('../src/demo.json', import.meta.url), 'utf8'));

const owned = {
  game_count: 4,
  games: [
    { appid: 1, name: 'Alpha', playtime_forever: 600 },
    { appid: 2, name: 'Beta', playtime_forever: 1200 },
    { appid: 3, name: 'Gamma', playtime_forever: 90 },
    { appid: 4, name: 'Never Played', playtime_forever: 0 },
  ],
};
const recent = { total_count: 1, games: [{ appid: 3, name: 'Gamma', playtime_2weeks: 120 }] };

test('steam data is ranked by total hours and skips unplayed games', () => {
  const data = buildSteamData(owned, recent, { topJogos: 5 });
  assert.deepEqual(data.games.map((game) => game.name), ['Beta', 'Alpha', 'Gamma']);
  assert.deepEqual(data.metrics, { steamJogos: 4, steamHoras: 32, steamHorasRecentes: 2 });
});

test('steam data can be ranked by the last two weeks', () => {
  const data = buildSteamData(owned, recent, { ordenar: 'recentes' });
  assert.deepEqual(data.games, [{ name: 'Gamma', hours: 2 }]);
});

test('hidden games are removed by name (any case) or app ID, but still counted in totals', () => {
  const data = buildSteamData(owned, recent, { ocultarJogos: ['beta', 1] });
  assert.deepEqual(data.games.map((game) => game.name), ['Gamma']);
  assert.equal(data.metrics.steamHoras, 32);
});

test('a private Steam profile fails with an actionable message', () => {
  assert.throws(() => buildSteamData({}, {}, {}), /Game details.*Public/);
});

test('invalid steam options fail before any request', async () => {
  assert.throws(() => validateSteamOptions({ topJogos: 99 }), /topJogos/);
  assert.throws(() => validateSteamOptions({ ordenar: 'x' }), /ordenar/);
  assert.throws(() => validateSteamOptions({ ocultarJogos: [{}] }), /ocultarJogos/);
  await assert.rejects(fetchSteamData('not a profile!', 'key', {}), /SteamID64.*profile URL/);
  await assert.rejects(fetchSteamData('76561198000000000', '', {}), /STEAM_API_KEY/);
});

test('steam-id accepts an ID, profile URLs and custom names', () => {
  const id = '76561198000000000';
  assert.deepEqual(parseSteamProfile(id), { steamId: id });
  assert.deepEqual(parseSteamProfile(`https://steamcommunity.com/profiles/${id}/`), { steamId: id });
  assert.deepEqual(parseSteamProfile(`steamcommunity.com/profiles/${id}?l=brazilian`), { steamId: id });
  assert.deepEqual(parseSteamProfile('https://steamcommunity.com/id/some_name/'), { vanity: 'some_name' });
  assert.deepEqual(parseSteamProfile('  https://www.steamcommunity.com/id/some-name/games  '), { vanity: 'some-name' });
  assert.deepEqual(parseSteamProfile('some_name'), { vanity: 'some_name' });
  for (const invalid of ['', 'a', 'https://example.com/id/name', 'https://steamcommunity.com/profiles/not-an-id', 'name with spaces']) {
    assert.throws(() => parseSteamProfile(invalid), /SteamID64/, invalid);
  }
});

test('a custom profile name is resolved with ResolveVanityURL before reading games', async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url) => {
    calls.push(String(url));
    const text = String(url);
    const body = text.includes('ResolveVanityURL')
      ? { success: 1, steamid: '76561198000000000' }
      : (text.includes('GetOwnedGames') ? owned : recent);
    return new Response(JSON.stringify({ response: body }), { status: 200 });
  };
  try {
    const data = await fetchSteamData('https://steamcommunity.com/id/some_name', 'key', {});
    assert.equal(calls.length, 3);
    assert.match(calls[0], /ResolveVanityURL.*vanityurl=some_name/);
    assert.ok(calls.slice(1).every((call) => call.includes('steamid=76561198000000000')));
    assert.equal(data.metrics.steamJogos, 4);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('a numeric ID skips ResolveVanityURL', async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url) => {
    calls.push(String(url));
    return new Response(JSON.stringify({ response: String(url).includes('GetOwnedGames') ? owned : recent }), { status: 200 });
  };
  try {
    await fetchSteamData('https://steamcommunity.com/profiles/76561198000000000', 'key', {});
    assert.equal(calls.length, 2);
    assert.ok(calls.every((call) => !call.includes('ResolveVanityURL')));
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('an unknown custom profile name fails with a clear message', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ response: { success: 42, message: 'No match' } }), { status: 200 });
  try {
    await assert.rejects(fetchSteamData('nobody_here', 'key', {}), /could not find a profile named "nobody_here"/);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('API errors never leak the API key', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => new Response('{}', { status: 500 });
  try {
    await assert.rejects(fetchSteamData('76561198000000000', 'SECRET-KEY', {}), (error) => {
      assert.doesNotMatch(error.message, /SECRET-KEY/);
      return /Steam API 500/.test(error.message);
    });
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('fetchSteamData combines both Steam endpoints', async () => {
  const originalFetch = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url) => {
    calls.push(String(url));
    const body = String(url).includes('GetOwnedGames') ? owned : recent;
    return new Response(JSON.stringify({ response: body }), { status: 200 });
  };
  try {
    const data = await fetchSteamData('76561198000000000', 'key', { topJogos: 2 });
    assert.equal(calls.length, 2);
    assert.equal(data.games.length, 2);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('the card renders the Steam block and metrics when enabled', () => {
  const svg = renderCard({ steam: { ativo: true, topJogos: 3 }, metricas: { itens: ['steamJogos', 'steamHoras'] } }, demoData);
  assert.match(svg, /Hades/);
  assert.doesNotMatch(svg, /Celeste/);
  assert.doesNotMatch(svg, /NaN|undefined|Infinity|\[object/);
});

test('the card does not show Steam data unless steam.ativo is true', () => {
  assert.doesNotMatch(renderCard({}, demoData), /Hades/);
  assert.throws(() => renderCard({ metricas: { itens: ['steamHoras'] } }, { ...demoData, metrics: { ...demoData.metrics, steamHoras: undefined } }), /steam\.ativo/);
  assert.throws(() => renderCard({ steam: { ativo: true } }, { ...demoData, steam: undefined }), /no Steam data/);
});

test('every layout and theme renders the Steam block', () => {
  for (const layout of ['vertical', 'horizontal']) {
    for (const ordenar of ['total', 'recentes']) {
      const svg = renderCard({ layout, steam: { ativo: true, ordenar } }, demoData);
      assert.match(svg, /^<svg [\s\S]+<\/svg>\n$/);
    }
  }
});

test('Steam game names are escaped in the SVG', () => {
  const data = { ...demoData, steam: { games: [{ name: '<script>"x"&', hours: 1 }] } };
  const svg = renderCard({ steam: { ativo: true } }, data);
  assert.doesNotMatch(svg, /<\s*\/?\s*script/i);
  assert.match(svg, /&lt;script&gt;/);
});
