# Status Card

Card de status para o perfil do GitHub, gerado no **seu** repositório por GitHub Actions.
Você escolhe o que aparece, como aparece e quando atualiza. Sem dependências e sem servidor de terceiros.

![Tema sunset](exemplos/sunset.svg)

## Galeria

Todos os cards abaixo usam dados fictícios. Cada um tem sua configuração em [`exemplos/`](exemplos).

| Imagem de fundo + pizza | Tema escuro + barras |
|---|---|
| ![Imagem de fundo](exemplos/imagem-de-fundo.svg) | ![Escuro](exemplos/escuro-barras.svg) |
| [configuração](exemplos/imagem-de-fundo.json) | [configuração](exemplos/escuro-barras.json) |

| Dracula + rosca | Transparente e compacto |
|---|---|
| ![Dracula](exemplos/dracula-rosca.svg) | ![Transparente](exemplos/transparente-compacto.svg) |
| [configuração](exemplos/dracula-rosca.json) | [configuração](exemplos/transparente-compacto.json) |

**Claro, horizontal e em blocos** ([configuração](exemplos/claro-horizontal.json))

![Claro horizontal](exemplos/claro-horizontal.svg)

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

      - uses: RodrigoGalvao9/status-card@v1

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

### Entradas da action

| Entrada | Padrão |
|---|---|
| `config` | `status.config.json` |
| `saida` | `data/status.svg` |
| `usuario` | dono do repositório |
| `token` | token automático do Actions |
| `demo` | `false` |

Para ter vários cards, repita o passo com outro `config` e outra `saida`.

## Configuração

Todos os campos são opcionais. O que você definir sobrescreve o tema.

### Geral

| Campo | Padrão | Valores |
|---|---|---|
| `tema` | `sunset` | `sunset`, `escuro`, `claro`, `dracula`, `transparente` |
| `idioma` | `pt` | `pt`, `en` |
| `titulo` | conforme idioma | texto; `""` esconde |
| `layout` | `vertical` | `vertical`, `horizontal` |
| `mostrarData` | `true` | `true`, `false` |
| `fusoHorario` | `America/Sao_Paulo` | fuso IANA |

### Tamanho e fonte

| Campo | Padrão | Descrição |
|---|---|---|
| `tamanho.largura` | 480 (horizontal: 760) | mínimo 300 (horizontal: 600) |
| `tamanho.escala` | 1 | amplia ou reduz o card inteiro |
| `tamanho.margem` | 24 | espaço interno |
| `tamanho.raio` | 12 | arredondamento dos cantos |
| `fonte.familia` | Segoe UI, Ubuntu… | fontes instaladas em quem visualiza |
| `fonte.tamanho` | 14 | tamanho base do texto |
| `fonte.arquivo` | — | `.woff2`, `.woff`, `.ttf` ou `.otf`, embutido no card |

Use `fonte.arquivo` para a fonte aparecer igual para todos, e confira se a licença dela permite redistribuição.

### Fundo e cores

| Campo | Descrição |
|---|---|
| `fundo.cores` | uma cor = sólido; duas ou mais = degradê |
| `fundo.angulo` | direção do degradê em graus (padrão 135) |
| `fundo.imagem` | `.png`, `.jpg`, `.gif` ou `.webp` |
| `fundo.ajuste` | `cobrir` (corta as sobras) ou `conter` |
| `fundo.escurecer` | 0 a 1, camada escura sobre a imagem (padrão 0.45) |
| `fundo.transparente` | `true` remove o fundo |
| `cores.texto`, `cores.titulo`, `cores.destaque`, `cores.borda` | qualquer cor CSS |

Caminhos de imagem e fonte são relativos à pasta do arquivo de configuração.
Prefira arquivos pequenos: eles são embutidos no SVG.

### Métricas

| Campo | Valores |
|---|---|
| `metricas.formato` | `lista`, `grade`, `oculto` |
| `metricas.itens` | `contribuicoes`, `commits`, `prs`, `issues`, `repos`, `estrelas`, `seguidores` (na ordem desejada) |

### Linguagens

| Campo | Padrão | Valores |
|---|---|---|
| `linguagens.formato` | `barra` | `barra`, `barras`, `rosca`, `pizza`, `blocos`, `lista`, `oculto` |
| `linguagens.max` | 6 | quantidade exibida |
| `linguagens.agruparOutras` | `true` | soma o restante em "Outras" |
| `linguagens.ignorar` | `[]` | nomes de linguagens |
| `linguagens.ignorarRepos` | `[]` | nomes de repositórios |
| `linguagens.cores` | conforme tema | `oficiais`, `tema` ou lista de cores |

Com `agruparOutras: false`, os percentuais consideram apenas as linguagens exibidas.

## Testar localmente

Requer Node 20 ou superior.

```bash
node src/gerar.mjs --demo --saida previa.svg   # sua configuração, dados fictícios
node exemplos/gerar.mjs                        # regenera a galeria
node --test test/*.test.mjs
```

## Privacidade

A consulta lê apenas repositórios **públicos** e ignora forks. O total de contribuições segue a
configuração de contribuições privadas do seu perfil.

## Créditos

A ideia surgiu a partir do [VasuLabs/github-profile-status](https://github.com/VasuLabs/github-profile-status),
que gera dados de perfil com GitHub Actions.

## Licença

[MIT](LICENSE)
