# Status Card

[English](README.md) · **Português**

Card de status para o perfil do GitHub, gerado no **seu** repositório por GitHub Actions.
Você escolhe o que aparece, como aparece e quando atualiza. Sem dependências e sem servidor de terceiros.

![Tema sunset](exemplos/sunset.svg)

## Como usar no seu perfil

No repositório do perfil (`seu-usuario/seu-usuario`):

1. Crie o `status.config.json` na raiz. O mínimo é `{}`.
2. Crie `.github/workflows/atualizar-status.yml`:

```yaml
name: Atualizar status

on:
  workflow_dispatch:

permissions:
  contents: write

jobs:
  gerar:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7

      - uses: RodrigoGalvao9/status-card@v1.1.1

      - name: Commitar se mudou
        run: |
          git config user.name "github-actions[bot]"
          git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
          git add data
          git diff --staged --quiet && exit 0
          git commit -m "chore: atualiza card de status"
          git push
```

3. Rode em **Actions → Atualizar status → Run workflow**.
4. Adicione ao README: `<img src="data/status.svg" alt="Meu status" />`

O card só muda quando você roda o workflow. Para atualizar sozinho, acrescente um gatilho `schedule`.

## Exemplos

Copie qualquer um para o seu `status.config.json`. As prévias usam dados fictícios.

### Sunset (tema padrão)

![Sunset (tema padrão)](exemplos/sunset.svg)

<details>
<summary>Ver status.config.json</summary>

```json
{
  "tema": "sunset",
  "metricas": {"itens": ["contribuicoes", "commits", "prs", "repos"]},
  "linguagens": {"formato": "barra"}
}
```

</details>

### Imagem de fundo e pizza

![Imagem de fundo e pizza](exemplos/imagem-de-fundo.svg)

<details>
<summary>Ver status.config.json</summary>

```json
{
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

Coloque sua imagem no repositório como `data/fundo.jpg`, ou aponte `fundo.imagem` para outro arquivo.

### Tema escuro com barras

![Tema escuro com barras](exemplos/escuro-barras.svg)

<details>
<summary>Ver status.config.json</summary>

```json
{
  "tema": "escuro",
  "metricas": {"formato": "grade", "itens": ["commits", "prs", "estrelas", "repos"]},
  "linguagens": {"formato": "barras", "max": 5}
}
```

</details>

### Dracula com rosca

![Dracula com rosca](exemplos/dracula-rosca.svg)

<details>
<summary>Ver status.config.json</summary>

```json
{
  "tema": "dracula",
  "titulo": "Onde eu programo",
  "metricas": {"formato": "oculto"},
  "linguagens": {"formato": "rosca", "max": 5}
}
```

</details>

### Nord com métricas e gráfico de rosca

![Tema Nord com gráfico de rosca](exemplos/nord.svg)

<details>
<summary>Ver status.config.json</summary>

```json
{
  "tema": "nord",
  "idioma": "pt",
  "titulo": "Atividade e linguagens",
  "metricas": {"formato": "grade", "itens": ["contribuicoes", "commits", "prs", "seguidores"]},
  "linguagens": {"formato": "rosca", "max": 5}
}
```

</details>

### Gruvbox com fonte monoespaçada e barras

![Tema Gruvbox com fonte monoespaçada](exemplos/gruvbox.svg)

<details>
<summary>Ver status.config.json</summary>

```json
{
  "tema": "gruvbox",
  "idioma": "pt",
  "fonte": {"preset": "mono"},
  "metricas": {"formato": "lista", "itens": ["commits", "estrelas", "repos"]},
  "linguagens": {"formato": "barras", "max": 5}
}
```

</details>

### Tokyo Night horizontal e compacto

![Card Tokyo Night horizontal e compacto](exemplos/tokyo-night.svg)

<details>
<summary>Ver status.config.json</summary>

```json
{
  "tema": "tokyo-night",
  "idioma": "pt",
  "layout": "horizontal",
  "tamanho": {"densidade": "compacta"},
  "metricas": {"formato": "grade", "itens": ["contribuicoes", "commits", "estrelas", "repos"]},
  "linguagens": {"formato": "blocos", "max": 4}
}
```

</details>

### Claro, horizontal, em blocos

![Claro, horizontal, em blocos](exemplos/claro-horizontal.svg)

<details>
<summary>Ver status.config.json</summary>

```json
{
  "tema": "claro",
  "layout": "horizontal",
  "metricas": {
    "itens": ["contribuicoes", "commits", "prs", "issues", "estrelas", "seguidores"]
  },
  "linguagens": {"formato": "blocos", "max": 4}
}
```

</details>

### Transparente e compacto

![Transparente e compacto](exemplos/transparente-compacto.svg)

<details>
<summary>Ver status.config.json</summary>

```json
{
  "tema": "transparente",
  "idioma": "pt",
  "titulo": "",
  "tamanho": {"largura": 320, "margem": 16},
  "fonte": {"familia": "Consolas, Menlo, monospace", "tamanho": 12},
  "metricas": {"formato": "oculto"},
  "linguagens": {"formato": "lista", "max": 6},
  "mostrarData": false
}
```

</details>

### Fonte própria

<details>
<summary>Ver status.config.json</summary>

```json
{
  "tema": "escuro",
  "idioma": "pt",
  "fonte": {"arquivo": "data/fonte.woff2", "tamanho": 14}
}
```

</details>

Coloque o arquivo como `data/fonte.woff2` e confira se a licença permite redistribuição.

### Tipografia compacta e borda personalizada

![Card compacto com fonte monoespaçada](exemplos/tipografia-compacta.svg)

<details>
<summary>Ver status.config.json</summary>

```json
{
  "tema": "nord",
  "idioma": "pt",
  "titulo": "Meu resumo técnico",
  "tamanho": {"largura": 420, "margem": 18, "raio": 16, "larguraBorda": 2, "densidade": "compacta"},
  "fonte": {"preset": "mono", "tamanho": 12},
  "metricas": {"formato": "grade", "itens": ["contribuicoes", "commits", "prs", "repos"]},
  "linguagens": {"formato": "lista", "max": 4}
}
```

</details>

### Painel horizontal com degradê

![Painel horizontal com degradê personalizado](exemplos/painel-degrade.svg)

<details>
<summary>Ver status.config.json</summary>

```json
{
  "tema": "sunset",
  "idioma": "pt",
  "titulo": "Meu painel de atividade",
  "layout": "horizontal",
  "fundo": {"cores": ["#102a43", "#243b53", "#486581"], "angulo": 45},
  "cores": {"texto": "#f0f4f8", "titulo": "#bcccdc", "destaque": "#ffb86c", "borda": "#627d98"},
  "metricas": {"formato": "grade", "itens": ["contribuicoes", "commits", "estrelas", "repos"]},
  "linguagens": {"formato": "rosca", "max": 4}
}
```

</details>

### Todas as opções

<details>
<summary>Ver status.config.json</summary>

```json
{
  "tema": "sunset",
  "idioma": "pt",
  "titulo": "Meu status",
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
  "mostrarData": true,
  "fusoHorario": "America/Sao_Paulo"
}
```

</details>

### Vários cards

Para ter vários cards, repita o passo com outro `config` e outra `saida`:

```yaml
      - uses: RodrigoGalvao9/status-card@v1.1.1
        with:
          config: status.config.json
          saida: data/status.svg

      - uses: RodrigoGalvao9/status-card@v1.1.1
        with:
          config: linguagens.config.json
          saida: data/linguagens.svg
```

## Entradas da action

| Entrada | Padrão |
|---|---|
| `config` | `status.config.json` |
| `saida` | `data/status.svg` |
| `usuario` | dono do repositório |
| `token` | token automático do Actions |
| `demo` | `false` |

## Configuração

Todos os campos são opcionais. O que você definir sobrescreve o tema.

### Geral

| Campo | Padrão | Valores |
|---|---|---|
| `tema` | `sunset` | `sunset`, `escuro`, `claro`, `dracula`, `nord`, `gruvbox`, `tokyo-night`, `transparente` |
| `idioma` | `pt` | `pt`, `en` |
| `titulo` | conforme idioma | texto; `""` esconde |
| `layout` | `vertical` | `vertical`, `horizontal` |
| `mostrarData` | `true` | `true`, `false` |
| `fusoHorario` | `America/Sao_Paulo` | fuso IANA |

### Tamanho e fonte

| Campo | Padrão | Descrição |
|---|---|---|
| `tamanho.largura` | 480 (horizontal: 760) | 300–4096 (horizontal: mínimo 600) |
| `tamanho.escala` | 1 | escala de 0.25 a 4 |
| `tamanho.margem` | 24 | espaço interno, de 0 a 128 |
| `tamanho.raio` | 12 | arredondamento dos cantos, de 0 a 256 |
| `tamanho.larguraBorda` | 1 | espessura da borda, de 0 a 8; 0 remove a borda |
| `tamanho.densidade` | `normal` | `normal` ou `compacta`, reduzindo os espaços verticais |
| `fonte.preset` | — | `sans`, `serif` ou `mono`; usa famílias instaladas no dispositivo |
| `fonte.familia` | Segoe UI, Ubuntu… | fontes instaladas em quem visualiza |
| `fonte.tamanho` | 14 | tamanho base do texto, de 8 a 48 |
| `fonte.arquivo` | — | `.woff2`, `.woff`, `.ttf` ou `.otf`, embutido no card |

Os temas `nord`, `gruvbox` e `tokyo-night` complementam `sunset`, `escuro`, `claro`, `dracula` e `transparente`.
Quando `fonte.preset` é definido, ele escolhe a família; `fonte.arquivo`, se informado, continua tendo prioridade.
Use `fonte.arquivo` para a fonte aparecer igual para todos, e confira se a licença dela permite redistribuição.

### Fundo e cores

| Campo | Descrição |
|---|---|
| `fundo.cores` | uma cor = sólido; duas ou mais = degradê |
| `fundo.angulo` | direção do degradê em graus, de 0 a 360 (padrão 135) |
| `fundo.imagem` | `.png`, `.jpg`, `.gif` ou `.webp` |
| `fundo.ajuste` | `cobrir` (corta as sobras) ou `conter` |
| `fundo.escurecer` | de 0 a 1, camada escura sobre a imagem (padrão 0.45) |
| `fundo.transparente` | `true` remove o fundo |
| `cores.texto`, `cores.titulo`, `cores.destaque`, `cores.borda` | qualquer cor CSS |

Caminhos de imagem e fonte são relativos à pasta do arquivo de configuração.
Prefira arquivos pequenos: eles são embutidos no SVG.

### Métricas

| Campo | Valores |
|---|---|
| `metricas.formato` | `lista`, `grade`, `oculto` |
| `metricas.itens` | `contribuicoes`, `commits`, `prs`, `issues`, `repos`, `estrelas`, `seguidores` (na ordem desejada) |

### Repositórios

Por padrão, entram apenas seus repositórios **públicos que não são forks**. As opções abaixo ampliam a seleção:

| Campo | Significado | Padrão |
|---|---|---|
| `repositorios.extras` | lista de `"dono/repositorio"` para incluir. Serve para repositórios de organizações e forks | `[]` |
| `repositorios.organizacoes` | `true` inclui repositórios aos quais você tem acesso como membro de organização ou colaborador | `false` |
| `repositorios.incluirForks` | `true` inclui também forks acessíveis | `false` |
| `repositorios.incluirPrivados` | `true` inclui repositórios privados aos quais o token tem acesso | `false` |

```json
{
  "repositorios": {
    "organizacoes": true,
    "incluirForks": true,
    "incluirPrivados": true
  }
}
```

As opções `incluirForks` e `incluirPrivados` se aplicam também aos repositórios selecionados por `extras`. Para privados, use um token guardado como secret com acesso de leitura aos repositórios desejados e às organizações relevantes; o `GITHUB_TOKEN` padrão pode não ter esse acesso.
As linguagens e estrelas de repositórios privados selecionados entram nos totais agregados e podem ser publicadas no SVG. O card não mostra nomes de repositórios, mas considere se quer divulgar essas métricas.
Repositórios inacessíveis informados em `extras` interrompem a execução com erro.
`linguagens.ignorarRepos` também aceita `"dono/repositorio"`. As métricas de commits, PRs e issues vêm das contribuições do perfil e
já seguem as regras do GitHub para organizações e forks.

### Linguagens

| Campo | Padrão | Valores |
|---|---|---|
| `linguagens.formato` | `barra` | `barra`, `barras`, `rosca`, `pizza`, `blocos`, `lista`, `oculto` |
| `linguagens.max` | 6 | quantidade exibida, de 1 a 50 |
| `linguagens.agruparOutras` | `true` | soma o restante em "Outras" |
| `linguagens.ignorar` | `[]` | nomes de linguagens |
| `linguagens.ignorarRepos` | `[]` | nomes de repositórios |
| `linguagens.cores` | conforme tema | `oficiais`, `tema` ou lista de cores |

Com `agruparOutras: false`, os percentuais consideram apenas as linguagens exibidas.

## Testar localmente

Requer Node 22 ou superior.

```bash
node src/gerar.mjs --demo --saida previa.svg   # sua configuração, dados fictícios
node exemplos/gerar.mjs                        # regenera a galeria
node --test test/*.test.mjs
```

## Privacidade

A consulta só inclui repositórios privados e forks quando as opções correspondentes são ativadas e o token tem acesso.
O card agrega linguagens, estrelas e contagem de repositórios; não exibe nomes de repositórios. Métricas de privados podem revelar tecnologias usadas em projetos privados.
O total de contribuições segue a configuração de contribuições privadas do seu perfil.

## Contribuindo

Veja o [CONTRIBUTING.md](CONTRIBUTING.md) (em inglês).

## Créditos

A ideia surgiu a partir do [VasuLabs/github-profile-status](https://github.com/VasuLabs/github-profile-status),
que gera dados de perfil com GitHub Actions.

## Licença

[MIT](LICENSE)
