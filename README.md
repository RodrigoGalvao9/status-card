# Status Card

**English** · [Português](README.pt-BR.md)

A customizable stats card for your GitHub profile, generated in **your own** repository by GitHub Actions.
You choose what is shown, how it looks and when it updates. No dependencies and no third-party card server.

![Status card with the sunset theme](exemplos/en/sunset.svg)

## Quick start

In your profile repository (`your-user/your-user`):

1. Create `status.config.json` in the root. The smallest valid one is:

```json
{ "idioma": "en" }
```

2. Create `.github/workflows/update-status.yml`:

```yaml
name: Update status card

on:
  workflow_dispatch:

permissions:
  contents: write

jobs:
  generate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7

      - uses: RodrigoGalvao9/status-card@v1

      - name: Commit if changed
        run: |
          git config user.name "github-actions[bot]"
          git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
          git add data
          git diff --staged --quiet && exit 0
          git commit -m "chore: update status card"
          git push
```

3. Run it from **Actions → Update status card → Run workflow**.
4. Add this to your profile README:

```html
<img src="data/status.svg" alt="My GitHub stats" />
```

The card only changes when you run the workflow. To refresh it automatically, add a `schedule` trigger.

## Examples

Copy any of these into your `status.config.json`. Previews use demo data.

> Configuration keys are in Portuguese. The [reference](#configuration) below explains each one.

### Sunset (default theme)

![Sunset (default theme)](exemplos/en/sunset.svg)

<details>
<summary>Show status.config.json</summary>

```json
{
  "idioma": "en",
  "tema": "sunset",
  "metricas": {"itens": ["contribuicoes", "commits", "prs", "repos"]},
  "linguagens": {"formato": "barra"}
}
```

</details>

### Background image and pie chart

![Background image and pie chart](exemplos/en/imagem-de-fundo.svg)

<details>
<summary>Show status.config.json</summary>

```json
{
  "idioma": "en",
  "tema": "sunset",
  "fundo": {"imagem": "data/fundo.jpg", "escurecer": 0.4},
  "cores": {"destaque": "#ffd29d", "titulo": "#ffd29d"},
  "metricas": {"formato": "grade", "itens": ["contribuicoes", "commits"]},
  "linguagens": {
    "formato": "pizza",
    "max": 4,
    "cores": ["#ffd29d", "#ff8fab", "#c77dff", "#7bdff2", "#b8f2e6"]
  }
}
```

</details>

Add your image to the repository as `data/fundo.jpg`, or point `fundo.imagem` to another file.

### Dark theme with bars

![Dark theme with bars](exemplos/en/escuro-barras.svg)

<details>
<summary>Show status.config.json</summary>

```json
{
  "idioma": "en",
  "tema": "escuro",
  "metricas": {"formato": "grade", "itens": ["commits", "prs", "estrelas", "repos"]},
  "linguagens": {"formato": "barras", "max": 5}
}
```

</details>

### Dracula with donut chart

![Dracula with donut chart](exemplos/en/dracula-rosca.svg)

<details>
<summary>Show status.config.json</summary>

```json
{
  "idioma": "en",
  "tema": "dracula",
  "titulo": "Where I code",
  "metricas": {"formato": "oculto"},
  "linguagens": {"formato": "rosca", "max": 5}
}
```

</details>

### Nord with activity metrics and a donut chart

![Nord theme with a donut chart](exemplos/en/nord.svg)

<details>
<summary>Show status.config.json</summary>

```json
{
  "tema": "nord",
  "idioma": "en",
  "titulo": "Activity and languages",
  "metricas": {"formato": "grade", "itens": ["contribuicoes", "commits", "prs", "seguidores"]},
  "linguagens": {"formato": "rosca", "max": 5}
}
```

</details>

### Gruvbox with a monospace font and bars

![Gruvbox theme with a monospace font](exemplos/en/gruvbox.svg)

<details>
<summary>Show status.config.json</summary>

```json
{
  "tema": "gruvbox",
  "idioma": "en",
  "fonte": {"preset": "mono"},
  "metricas": {"formato": "lista", "itens": ["commits", "estrelas", "repos"]},
  "linguagens": {"formato": "barras", "max": 5}
}
```

</details>

### Catppuccin Mocha with a contribution heatmap

![Catppuccin Mocha with a contribution heatmap](exemplos/en/catppuccin-mocha-calendario.svg)

<details>
<summary>Show status.config.json</summary>

```json
{
  "idioma": "en",
  "tema": "catppuccin-mocha",
  "fonte": {"preset": "sistema"},
  "calendarioContribuicoes": true,
  "metricas": {
    "formato": "grade",
    "itens": ["sequenciaAtual", "maiorSequencia", "reviews", "anosGithub"]
  },
  "linguagens": {"formato": "barras", "max": 4}
}
```

</details>

### High contrast with a serif font and extra metrics

![High-contrast theme with a serif font](exemplos/en/alto-contraste.svg)

<details>
<summary>Show status.config.json</summary>

```json
{
  "idioma": "en",
  "tema": "alto-contraste",
  "fonte": {"preset": "serifa"},
  "calendarioContribuicoes": true,
  "metricas": {
    "formato": "grade",
    "itens": ["reviews", "reposContribuidos", "anosGithub", "sequenciaAtual", "maiorSequencia"]
  },
  "linguagens": {"formato": "barras", "max": 4}
}
```

</details>

### Tokyo Night, horizontal and compact

![Tokyo Night horizontal compact card](exemplos/en/tokyo-night.svg)

<details>
<summary>Show status.config.json</summary>

```json
{
  "tema": "tokyo-night",
  "idioma": "en",
  "layout": "horizontal",
  "tamanho": {"densidade": "compacta"},
  "metricas": {"formato": "grade", "itens": ["contribuicoes", "commits", "estrelas", "repos"]},
  "linguagens": {"formato": "blocos", "max": 4}
}
```

</details>

### Light, horizontal, with blocks

![Light, horizontal, with blocks](exemplos/en/claro-horizontal.svg)

<details>
<summary>Show status.config.json</summary>

```json
{
  "idioma": "en",
  "tema": "claro",
  "layout": "horizontal",
  "metricas": {
    "itens": ["contribuicoes", "commits", "prs", "issues", "estrelas", "seguidores"]
  },
  "linguagens": {"formato": "blocos", "max": 4}
}
```

</details>

### Transparent and compact

![Transparent and compact](exemplos/en/transparente-compacto.svg)

<details>
<summary>Show status.config.json</summary>

```json
{
  "idioma": "en",
  "tema": "transparente",
  "titulo": "",
  "tamanho": {"largura": 320, "margem": 16},
  "fonte": {"familia": "Consolas, Menlo, monospace", "tamanho": 12},
  "metricas": {"formato": "oculto"},
  "linguagens": {"formato": "lista", "max": 6},
  "mostrarData": false
}
```

</details>

### Custom font

<details>
<summary>Show status.config.json</summary>

```json
{
  "tema": "escuro",
  "idioma": "en",
  "fonte": {"arquivo": "data/fonte.woff2", "tamanho": 14}
}
```

</details>

Add your font file as `data/fonte.woff2`. Check that its license allows redistribution.

### Compact typography and border styling

![Compact card with monospace typography](exemplos/en/tipografia-compacta.svg)

<details>
<summary>Show status.config.json</summary>

```json
{
  "tema": "nord",
  "idioma": "en",
  "titulo": "My engineering stats",
  "tamanho": {"largura": 420, "margem": 18, "raio": 16, "larguraBorda": 2, "densidade": "compacta"},
  "fonte": {"preset": "mono", "tamanho": 12},
  "metricas": {"formato": "grade", "itens": ["contribuicoes", "commits", "prs", "repos"]},
  "linguagens": {"formato": "lista", "max": 4}
}
```

</details>

### Horizontal gradient dashboard

![Horizontal dashboard with a custom gradient](exemplos/en/painel-degrade.svg)

<details>
<summary>Show status.config.json</summary>

```json
{
  "tema": "sunset",
  "idioma": "en",
  "titulo": "My activity dashboard",
  "layout": "horizontal",
  "fundo": {"cores": ["#102a43", "#243b53", "#486581"], "angulo": 45},
  "cores": {"texto": "#f0f4f8", "titulo": "#bcccdc", "destaque": "#ffb86c", "borda": "#627d98"},
  "metricas": {"formato": "grade", "itens": ["contribuicoes", "commits", "estrelas", "repos"]},
  "linguagens": {"formato": "rosca", "max": 4}
}
```

</details>

### Every option

<details>
<summary>Show status.config.json</summary>

```json
{
  "tema": "sunset",
  "idioma": "en",
  "titulo": "My stats",
  "layout": "vertical",
  "tamanho": {"largura": 480, "escala": 1, "margem": 24, "raio": 12},
  "fonte": {"familia": "Segoe UI, Ubuntu, sans-serif", "tamanho": 14, "arquivo": null},
  "fundo": {
    "cores": ["#ff6a00", "#f720db"],
    "angulo": 135,
    "imagem": null,
    "ajuste": "cobrir",
    "escurecer": 0.45,
    "transparente": false
  },
  "cores": {
    "texto": "#ffffff",
    "titulo": "#ffffff",
    "destaque": "#ffffff",
    "borda": null
  },
  "metricas": {
    "formato": "lista",
    "itens": [
      "contribuicoes",
      "commits",
      "prs",
      "issues",
      "repos",
      "estrelas",
      "seguidores"
    ]
  },
  "linguagens": {
    "formato": "barra",
    "max": 6,
    "agruparOutras": true,
    "ignorar": [],
    "ignorarRepos": [],
    "cores": "tema"
  },
  "calendarioContribuicoes": false,
  "animacoes": true,
  "mostrarData": true,
  "fusoHorario": "America/Sao_Paulo"
}
```

</details>

### Multiple cards

Repeat the step with a different configuration and output file:

```yaml
      - uses: RodrigoGalvao9/status-card@v1
        with:
          config: stats.config.json
          saida: data/stats.svg

      - uses: RodrigoGalvao9/status-card@v1
        with:
          config: languages.config.json
          saida: data/languages.svg
```

## Action inputs

| Input | Description | Default |
|---|---|---|
| `config` | Path to the configuration file | `status.config.json` |
| `saida` | Path of the generated SVG | `data/status.svg` |
| `usuario` | GitHub user | repository owner |
| `token` | Token for the GraphQL API | the workflow token |
| `steam-api-key` | Steam Web API key, only used when `steam.ativo` is `true` | none |
| `steam-id` | SteamID64, profile URL or custom profile name, only used when `steam.ativo` is `true` | none |
| `demo` | `"true"` renders demo data | `false` |

## Versions

Pick how much you want to follow updates:

| `uses:` | You get |
|---|---|
| `RodrigoGalvao9/status-card@v1` | the latest compatible release (new features and fixes, no breaking changes) |
| `RodrigoGalvao9/status-card@v1.2` | fixes only, within 1.2 |
| `RodrigoGalvao9/status-card@v1.2.0` | exactly that release, which never changes |

Breaking changes to the configuration only arrive with a new major version (`v2`).

## Configuration

Every field is optional. Your values override the theme.

### General

| Key | Meaning | Default | Values |
|---|---|---|---|
| `tema` | theme | `sunset` | `sunset`, `escuro` (dark), `claro` (light), `dracula`, `nord`, `gruvbox`, `tokyo-night`, `catppuccin-mocha`, `catppuccin-latte`, `rose-pine`, `one-dark`, `synthwave`, `alto-contraste`, `transparente` |
| `idioma` | language | `pt` | `pt`, `en` |
| `titulo` | title | by language | any text; `""` hides it |
| `layout` | layout | `vertical` | `vertical`, `horizontal` |
| `mostrarData` | show update date | `true` | `true`, `false` |
| `fusoHorario` | time zone of that date | `America/Sao_Paulo` | IANA name |

### Size and font

| Key | Meaning | Default |
|---|---|---|
| `tamanho.largura` | width, 300–4096 (at least 600 if horizontal) | 480 (760 if horizontal) |
| `tamanho.escala` | scales the whole card, from 0.25 to 4 | 1 |
| `tamanho.margem` | padding, from 0 to 128 | 24 |
| `tamanho.raio` | corner radius, from 0 to 256 | 12 |
| `tamanho.larguraBorda` | border width, from 0 to 8; set to 0 to hide it | 1 |
| `tamanho.densidade` | `normal` or `compacta` (reduced vertical spacing) | `normal` |
| `fonte.preset` | `sans`, `sistema`, `serif`/`serifa` or `mono` system font stack | none |
| `fonte.familia` | font family installed on the viewer's device | Segoe UI, Ubuntu… |
| `fonte.tamanho` | base font size, from 8 to 48 | 14 |
| `fonte.arquivo` | `.woff2`, `.woff`, `.ttf` or `.otf` file embedded in the card | none |

Themes include Nord, Gruvbox, Tokyo Night, Catppuccin Mocha/Latte, Rosé Pine, One Dark, Synthwave and high contrast, alongside `sunset`, `escuro`, `claro`, `dracula` and `transparente`.
When set, `fonte.preset` chooses the family stack; a supplied `fonte.arquivo` still takes precedence.

### Background and colors

| Key | Meaning |
|---|---|
| `fundo.cores` | one color is solid; two or more make a gradient |
| `fundo.angulo` | gradient angle from 0 to 360 degrees (default 135) |
| `fundo.imagem` | `.png`, `.jpg`, `.gif` or `.webp` image |
| `fundo.ajuste` | `cobrir` (cover) or `conter` (contain) |
| `fundo.escurecer` | dark overlay on the image, from 0 to 1 (default 0.45) |
| `fundo.transparente` | `true` removes the background color |
| `cores.texto` | text color |
| `cores.titulo` | title color |
| `cores.destaque` | accent color |
| `cores.borda` | border color |

Image and font paths are relative to the configuration file. Both are embedded in the SVG, so keep them small.

### Metrics

| Key | Values |
|---|---|
| `metricas.formato` | `lista` (list), `grade` (grid), `oculto` (hidden) |
| `metricas.itens` | in display order: `contribuicoes`, `commits`, `prs`, `issues`, `reviews`, `reposContribuidos`, `anosGithub`, `sequenciaAtual`, `maiorSequencia`, `repos`, `estrelas`, `seguidores` (plus `steamJogos`, `steamHoras`, `steamHorasRecentes` with the [Steam block](#steam-optional)) |

`reviews` follows the contribution period setting. `reposContribuidos` counts repositories across your GitHub contribution history, and `anosGithub` counts completed years since account creation. Streaks are calculated from the latest year of daily contributions.

| Key | Meaning | Default |
|---|---|---|
| `calendarioContribuicoes` | show the last-year contribution heatmap | `false` |
| `animacoes` | animate language bars; automatically disabled when the viewer prefers reduced motion | `true` |

### Contribution period

By default, contribution metrics use GitHub's default period (the last year). Set `periodoContribuicoes.inicio` to use a custom range; `fim` is optional and defaults to now:

```json
{
  "periodoContribuicoes": {
    "inicio": "criacao",
    "fim": "agora"
  }
}
```

Use `"criacao"` to start on the account creation date, or a `YYYY-MM-DD` date for a custom start. `fim` accepts `"agora"` or a `YYYY-MM-DD` date; date boundaries are interpreted in UTC and include the whole day. Multi-year ranges are fetched in smaller requests. This setting affects contributions, commits, pull requests, and issues.

### Repositories

By default, only your own **public, non-fork** repositories are measured. These options expand the selection:

| Key | Meaning | Default |
|---|---|---|
| `repositorios.extras` | list of `"owner/repository"` to include. Works for organization repositories and forks | `[]` |
| `repositorios.organizacoes` | `true` includes repositories you can access as an organization member or collaborator | `false` |
| `repositorios.incluirForks` | `true` includes accessible forks | `false` |
| `repositorios.incluirPrivados` | `true` includes private repositories the token can access | `false` |

```json
{
  "repositorios": {
    "organizacoes": true,
    "incluirForks": true,
    "incluirPrivados": true
  }
}
```

`incluirForks` and `incluirPrivados` also apply to repositories selected through `extras`. To read private repositories, use a token stored as a secret with read access to the selected repositories and relevant organizations; the default `GITHUB_TOKEN` may not have this access.
Languages and stars from selected private repositories contribute to aggregate totals and may be published in the SVG. The card does not show repository names, but consider whether you want to disclose these metrics.
Inaccessible repositories specified in `extras` stop the run with an error. `linguagens.ignorarRepos` also accepts `"owner/repository"`. The metrics for commits, pull requests and
issues come from your profile contributions and follow GitHub's rules for organizations and forks.

### Languages

| Key | Meaning | Default |
|---|---|---|
| `linguagens.formato` | `barra` (stacked bar), `barras` (bars), `rosca` (donut), `pizza` (pie), `blocos` (blocks), `lista` (list), `oculto` (hidden) | `barra` |
| `linguagens.max` | how many languages to show, from 1 to 50 | 6 |
| `linguagens.agruparOutras` | group the rest as "Other" | `true` |
| `linguagens.ignorar` | language names to skip | `[]` |
| `linguagens.ignorarRepos` | repository names to skip | `[]` |
| `linguagens.cores` | `oficiais` (GitHub colors), `tema` (accent shades) or a list of colors | by theme |

With `agruparOutras: false`, percentages consider only the languages shown.

### Steam (optional)

Show your Steam library stats next to your GitHub stats. It is off by default and calls only the official Steam Web API (`api.steampowered.com`).

1. Create a key at <https://steamcommunity.com/dev/apikey>. For `steam-id` you can use your profile URL (`https://steamcommunity.com/id/yourname` or `https://steamcommunity.com/profiles/7656...`), your custom profile name, or the 17-digit SteamID64. Custom names are resolved with Steam's `ResolveVanityURL` method on every run.
2. Save the key as a repository secret (for example `STEAM_API_KEY`). Never commit it.
3. In your Steam privacy settings, set **Game details** to **Public**.
4. Pass both values to the action and enable the block:

```yaml
- uses: RodrigoGalvao9/status-card@v1
  with:
    steam-api-key: ${{ secrets.STEAM_API_KEY }}
    steam-id: "https://steamcommunity.com/id/yourname"
```

```json
{
  "metricas": { "itens": ["contribuicoes", "commits", "steamJogos", "steamHoras"] },
  "steam": { "ativo": true, "topJogos": 5, "ordenar": "total", "ocultarJogos": ["Some Game"] }
}
```

| Key | Meaning | Default |
|---|---|---|
| `steam.ativo` | turn the Steam block on | `false` |
| `steam.topJogos` | how many games to list, from 0 to 20 (`0` hides the list) | 5 |
| `steam.ordenar` | `total` (all-time hours) or `recentes` (last two weeks) | `total` |
| `steam.ocultarJogos` | game names (any case) or Steam app IDs to leave out of the list | `[]` |

Extra metric ids for `metricas.itens`, available when `steam.ativo` is `true`: `steamJogos` (games in the library), `steamHoras` (total hours) and `steamHorasRecentes` (hours in the last two weeks).
Hidden games are removed from the list only; the totals still count them. If Steam returns no game data (usually a private profile), the run fails with a message instead of publishing an empty card.

## Privacy

Private repositories and forks are included only when their options are enabled and the token has access.
The card aggregates languages, stars, and repository counts without displaying repository names. Private repository metrics may still reveal technologies used in private projects.
The contribution total follows the private contributions setting of your profile.
The optional Steam block publishes the names of the games it lists and your hour totals in a public SVG. Use `steam.ocultarJogos` to leave games out, and keep the Steam API key in a repository secret.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## Credits

The idea came from [VasuLabs/github-profile-status](https://github.com/VasuLabs/github-profile-status),
which generates profile data with GitHub Actions.

## License

[MIT](LICENSE)
