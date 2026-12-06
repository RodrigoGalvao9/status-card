# Changelog

## v1.2.0

- Add an optional Steam block (`steam`): top games by total or recent hours, plus `steamJogos`, `steamHoras` and `steamHorasRecentes` metrics. Uses the Steam Web API through the new `steam-api-key` and `steam-id` inputs; off by default.
- Floating tags `v1` and `v1.x` are moved to each new release by a workflow, so `@v1` always gets the latest compatible version.
- `steam-id` accepts a SteamID64, a profile URL (`steamcommunity.com/id/name` or `/profiles/ID`) or a custom profile name; custom names are resolved with `ResolveVanityURL`.

## v1.1.2

- Add configurable contribution periods, including totals from profile creation.
- Add Catppuccin, Rosé Pine, One Dark, Synthwave, and high-contrast themes, plus system and serif font presets.
- Add contribution streak, PR review, repositories-contributed-to, and GitHub tenure metrics, along with an optional contribution heatmap.
- Animate language bars while respecting reduced-motion preferences; animation can be disabled in config.

## v1.1.1

- New `repositorios.extras`: include specific repositories by `"owner/repository"`, including organization repositories and forks.
- New `repositorios.organizacoes`: include repositories accessible through organization membership and collaborations (off by default).
- New `repositorios.incluirForks` and `repositorios.incluirPrivados` options (off by default).
- Private repository metrics are aggregated only when explicitly enabled and the token has access.
- `linguagens.ignorarRepos` also accepts `"owner/repository"`.
- The repository count and stars now match the repositories actually included.
- Invalid `repositorios` values fail before calling the API.

## v1.0.0

First release.
