# Contributing

Thanks for helping improve Status Card. Issues and pull requests are welcome in English or Portuguese.

## Community policies

- [Code of Conduct](CODE_OF_CONDUCT.md)
- [Security Policy](SECURITY.md)
- [Accessibility statement](ACCESSIBILITY.md)

## Reporting a problem

Choose the **Bug report** or **Feature request** form and include:

- steps to reproduce and what you expected to happen
- a relevant, redacted configuration snippet or workflow error
- a screenshot for visual issues, if useful

Never paste tokens, credentials, or private repository names. Issues are welcome in English or Portuguese.

## Running locally

You need Node 22 or newer. There are no dependencies to install and no token is required for demo data.

```bash
node src/gerar.mjs --demo --saida previa.svg   # renders status.config.json with demo data
node --test test/*.test.mjs                    # runs the tests
node exemplos/gerar.mjs                        # rebuilds every example card
```

## Project layout

| Path | Content |
|---|---|
| `action.yml` | composite action definition and inputs |
| `src/gerar.mjs` | entry point |
| `src/dados.mjs` | GitHub GraphQL queries (own repositories, `repositorios.extras`) |
| `src/card.mjs` | SVG rendering |
| `src/temas.mjs` | themes, defaults and translated labels |
| `src/demo.json` | demo data |
| `exemplos/` | example configurations and their cards (`en/` for English) |
| `test/` | tests |

## Common changes

**New theme:** add an entry to `themes` in `src/temas.mjs`. It is validated and tested automatically.

**New language format:** add its name to the `linguagens.formato` list and a `case` in `drawLanguages`
(`src/card.mjs`), then add it to the formats in `test/card.test.mjs`.

**New metric:** return it from `src/dados.mjs`, add a value to `src/demo.json` and add its labels for every
language in `translations` (`src/temas.mjs`).

**New label language:** add an entry to `translations`, with the same keys as `en`.

## Guidelines

- Keep it dependency-free.
- Use English for internal identifiers, comments, and technical errors. Public configuration keys and enum values remain in Portuguese for compatibility.
- Prefer small, focused changes over new abstractions.
- Escape every value that comes from the configuration or the API before writing it into the SVG.
- Private repositories and forks must remain opt-in, and repository names must never be rendered in the card.
- Do not add images or fonts you are not allowed to redistribute.
- Do not break existing configuration files. New options need a default.

## Releasing (maintainers)

1. Update `CHANGELOG.md` and run the tests. New features bump the minor version (`v1.2.0`); fixes bump the patch (`v1.2.1`); breaking changes need a new major.
2. Publish a GitHub Release for the exact tag (for example `v1.2.0`), as a draft first. Exact tags are protected and cannot be moved or deleted.
3. The `Update version tags` workflow then moves `v1` and `v1.2` to that release. Never create a GitHub Release for `v1` or `v1.2`.

## Pull requests

1. Fork the repository and create a branch.
2. Make your change and add or update tests.
3. Run the tests and `node exemplos/gerar.mjs`.
4. Update both `README.md` and `README.pt-BR.md` when options change.
5. Open the pull request using the template. For visual changes, include a before and after image.

Commit messages start with `(FEAT)` for features or `(FIX)` for fixes, for example `(FEAT) add nord theme`.

By contributing, you agree that your work is released under the [MIT License](LICENSE).
