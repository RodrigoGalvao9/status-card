// Optional Steam block. Uses only the official Steam Web API (api.steampowered.com).
// Error messages must never include the request URL: it contains the API key.

export const steamDefaults = { ativo: false, topJogos: 5, ordenar: 'total', ocultarJogos: [] };
export const steamSortOptions = ['total', 'recentes'];
const maxTopGames = 20;
const steamIdPattern = /^\d{17}$/;
const vanityPattern = /^[A-Za-z0-9_-]{2,32}$/;
const profileUrlPattern = /^(?:https?:\/\/)?(?:www\.)?steamcommunity\.com\/(id|profiles)\/([^/?#\s]+)/i;

// Accepts a SteamID64, a steamcommunity.com profile URL (/profiles/ID or /id/name)
// or a bare custom profile name. Returns { steamId } or { vanity }.
export function parseSteamProfile(input) {
  const value = String(input ?? '').trim();
  const url = profileUrlPattern.exec(value);
  const candidate = url ? url[2] : value;
  const isProfilesUrl = url?.[1].toLowerCase() === 'profiles';
  if (steamIdPattern.test(candidate) && (!url || isProfilesUrl)) return { steamId: candidate };
  if (!isProfilesUrl && vanityPattern.test(candidate)) return { vanity: candidate };
  throw new Error('STEAM_ID (steam-id input) must be a SteamID64, a steamcommunity.com profile URL (/id/name or /profiles/ID) or a custom profile name');
}

export function validateSteamOptions(options) {
  const steam = { ...steamDefaults, ...options };
  if (typeof steam.ativo !== 'boolean') throw new Error('steam.ativo must be true or false');
  if (!steamSortOptions.includes(steam.ordenar)) {
    throw new Error(`Invalid steam.ordenar: "${steam.ordenar}". Options: ${steamSortOptions.join(', ')}`);
  }
  if (!Number.isInteger(steam.topJogos) || steam.topJogos < 0 || steam.topJogos > maxTopGames) {
    throw new Error(`steam.topJogos must be an integer between 0 and ${maxTopGames}`);
  }
  if (!Array.isArray(steam.ocultarJogos) || steam.ocultarJogos.some((game) => typeof game !== 'string' && !Number.isInteger(game))) {
    throw new Error('steam.ocultarJogos must be a list of game names or Steam app IDs');
  }
  return steam;
}

async function requestSteam(path, apiKey, params) {
  const url = new URL(`https://api.steampowered.com/${path}`);
  url.search = new URLSearchParams({ key: apiKey, format: 'json', ...params }).toString();
  const response = await fetch(url, { headers: { 'User-Agent': 'status-card' } });
  if (response.status === 401 || response.status === 403) {
    throw new Error(`Steam API ${response.status}: check that STEAM_API_KEY (steam-api-key input) is valid`);
  }
  if (!response.ok) throw new Error(`Steam API ${response.status} on ${path}`);
  let body;
  try {
    body = await response.json();
  } catch {
    throw new Error(`Steam API returned invalid JSON on ${path}`);
  }
  if (!body || typeof body.response !== 'object' || body.response === null) {
    throw new Error(`Steam API response is missing data on ${path}`);
  }
  return body.response;
}

const isHidden = (game, hidden) => hidden.some((entry) => (
  typeof entry === 'number' ? entry === game.appid : String(entry).toLowerCase() === String(game.name ?? '').toLowerCase()
));

const toHours = (minutes) => Math.round((minutes / 60) * 10) / 10;

// Pure function: turns the two Steam responses into what the card renders.
// Hidden games are removed from the list only; the totals still count them.
export function buildSteamData(owned, recent, options) {
  const { topJogos, ordenar, ocultarJogos } = validateSteamOptions(options);
  if (!Number.isInteger(owned?.game_count) || !Array.isArray(owned.games ?? [])) {
    throw new Error('Steam returned no game data. Set "Game details" to Public in your Steam privacy settings.');
  }
  const ownedGames = owned.games ?? [];
  const recentGames = recent?.games ?? [];

  const toEntry = (game, minutes) => ({ name: game.name ?? `App ${game.appid}`, hours: toHours(minutes) });
  const ranked = (ordenar === 'recentes'
    ? recentGames.map((game) => [game, game.playtime_2weeks ?? 0])
    : ownedGames.map((game) => [game, game.playtime_forever ?? 0]))
    .filter(([game, minutes]) => minutes > 0 && !isHidden(game, ocultarJogos))
    .sort((a, b) => b[1] - a[1])
    .slice(0, topJogos)
    .map(([game, minutes]) => toEntry(game, minutes));

  const totalMinutes = ownedGames.reduce((sum, game) => sum + (game.playtime_forever ?? 0), 0);
  const recentMinutes = recentGames.reduce((sum, game) => sum + (game.playtime_2weeks ?? 0), 0);
  return {
    metrics: {
      steamJogos: owned.game_count,
      steamHoras: Math.round(totalMinutes / 60),
      steamHorasRecentes: Math.round(recentMinutes / 60),
    },
    games: ranked,
  };
}

async function resolveSteamId(profile, apiKey) {
  if (profile.steamId) return profile.steamId;
  const result = await requestSteam('ISteamUser/ResolveVanityURL/v1/', apiKey, { vanityurl: profile.vanity, url_type: '1' });
  if (result.success !== 1 || !steamIdPattern.test(result.steamid ?? '')) {
    throw new Error(`Steam could not find a profile named "${profile.vanity}". Check the custom URL or use the SteamID64`);
  }
  return result.steamid;
}

export async function fetchSteamData(profileInput, apiKey, options) {
  const steam = validateSteamOptions(options);
  if (!apiKey) throw new Error('Set STEAM_API_KEY (steam-api-key input) to use the steam block');
  const steamId = await resolveSteamId(parseSteamProfile(profileInput), apiKey);

  const [owned, recent] = await Promise.all([
    requestSteam('IPlayerService/GetOwnedGames/v1/', apiKey, { steamid: steamId, include_appinfo: '1', include_played_free_games: '1' }),
    requestSteam('IPlayerService/GetRecentlyPlayedGames/v1/', apiKey, { steamid: steamId }),
  ]);
  return buildSteamData(owned, recent, steam);
}
