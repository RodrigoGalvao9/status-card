# Changelog

## v1.1.0

- New `repositorios.extras`: include specific repositories by `"owner/repository"`, including organization repositories and forks.
- New `repositorios.organizacoes`: include every public repository of your organizations and collaborations (off by default).
- `linguagens.ignorarRepos` also accepts `"owner/repository"`.
- The repository count and stars now match the repositories actually included.
- Invalid `repositorios` values fail before calling the API.

## v1.0.0

First release.
