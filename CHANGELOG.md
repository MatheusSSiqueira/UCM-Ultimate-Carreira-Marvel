# Registro de alterações

Este arquivo registra as mudanças relevantes do UCM - Ultimate Carreira Marvel.
O formato segue as convenções do Keep a Changelog e o versionamento semântico.

## [2.2.2] - 2026-12-09

### Alterado

- `DEPLOY.md`, `README.md` e `.github/workflows/deploy-check.yml` simplificados para focar exclusivamente em **Vercel** e **Docker** genérico (removendo menções a Cloud Run, Fly.io e Azure).
- `.gitignore`, `.github/copilot-instructions.md`, `.github/pull_request_template.md` e `vercel.json` atualizados (`.vercel/` ignorado e comandos de verificação sincronizados com o CI).

### Removido

- Pasta não utilizada `.devcontainer/` e arquivos `app/static/img/heroes/LEIAME.md`, `tests/__init__.py` e `tests/frontend_smoke.md`.
- Helper legado `isRasterImageUrl()` e classe CSS redundante `.is-photo` em `app/static/app.js` e `app/static/styles.css`.

## [2.2.1] - 2026-12-09

### Adicionado

- Configuração `vercel.json` para deploy gratuito e 100% pelo navegador na **Vercel** (runtime Python 3.12 nativo detectando `app/main.py`, `maxDuration` de 30s e exclusão de arquivos de desenvolvimento/contêiner do pacote serverless).
- Lista `dependencies` fixada em `pyproject.toml` sincronizada com `requirements.txt` e validação automatizada de `vercel.json` e sincronia de manifestos no CI e na suíte de testes.

### Alterado

- `DEPLOY.md` e `README.md` reorganizados em duas trilhas: publicação gratuita sem cartão na **Vercel** (100% pelo navegador) e portabilidade em contêiner **Docker** (`Dockerfile` multi-stage, `docker-compose.yml`, `HEALTHCHECK`, testes automatizados e provedores de contêineres).

## [2.2.0] - 2026-12-08

### Adicionado

- `docker-compose.yml` para execução local reprodutível com carregamento opcional de `.env` e monitoramento automático de saúde em `/api/v1/health`.
- Modelos Pydantic tipados `HealthResponse` e `VersionResponse` nos endpoints `/api/v1/health` e `/api/v1/version`.
- Guia passo a passo de implantação no **Google Cloud Run** com **Artifact Registry**, **Cloud Build** e **Google Cloud Secret Manager** em `DEPLOY.md`, além da seção consolidada de **Arquitetura Cloud, Containerização e DevOps** no `README.md`.
- Validação de `docker compose config`, usuário não-root, `HEALTHCHECK` e simulação de porta dinâmica (`PORT=8080`, `ENV=production`) nos workflows de CI/CD.

### Alterado

- `Dockerfile` convertido para build multi-stage (`builder` com `/opt/venv` e `runtime` enxuto sem `pip` e sem privilégios de root).
- Dependências atualizadas para as versões estáveis mais recentes em Python 3.12 (`fastapi==0.165.2`, `uvicorn[standard]==0.56.0`, `google-genai==3.8.0`, `ruff==0.17.6`), eliminando avisos de depreciação nos testes.
- `HeroKey` migrado para `enum.StrEnum` (padrão Python 3.12), caminhos estáticos resolvidos de forma independente do diretório de trabalho e regras de lint ampliadas em `pyproject.toml`.
- `.devcontainer/devcontainer.json` atualizado para `python:1-3.12-bookworm` com formatação integrada via Ruff; `.env.example` atualizado com `ENV` e `PORT`; roteiro `tests/frontend_smoke.md` sincronizado com a interface atual.

### Removido

- Arquivo legado de deploy na Render (`render.yaml`) e referências obsoletas ao Blueprint da Render em `README.md`, `DEPLOY.md` e `.dockerignore`.
- Pasta não utilizada `app/static/img/hq/`, rota legada `/api/v1/hq-panels` em `app/main.py` e ramo de tema `"hq"` em `app/static/theme-init.js`.
- Emblemas geométricos `.svg` da v1.0 em `app/static/img/heroes/`, substituídos pelos renders `.webp` (mantendo o suporte automático a `.webp`, `.png`, `.jpg` e `.svg`).

## [2.1.0] - 2026-12-04

### Adicionado

- Fallback automático entre modelos do Google Gemini (`GEMINI_FALLBACK_MODELS`, com `gemini-3.6-flash` e `gemini-3.8-flash`) antes de recorrer ao motor determinístico por regras.
- Campo `ai_fallback_models` na resposta de `/api/v1/health` e registro detalhado de código/status de falha da API Gemini nos logs (sem registrar dados do usuário).
- Seletor de momento de carreira no teste vocacional e botão para copiar o resumo profissional pronto para o LinkedIn.
- Renders dos 6 heróis em formato WebP otimizado com fundo transparente (`app/static/img/heroes/*.webp`).

### Alterado

- Modelo padrão do Google Gemini atualizado para `gemini-3.5-flash-lite` (estável no nível gratuito do Google AI Studio) em `app/main.py`, `render.yaml`, `.env.example`, `README.md` e `DEPLOY.md`.
- Reformulação completa para interface editorial moderna voltada ao público jovem e ao LinkedIn, com tipografia `Space Grotesk` e `Inter`, temas Claro e Escuro com contraste WCAG verificado e catálogo de heróis separado em modal sob demanda.
- Ajuste no enquadramento visual das imagens dos heróis (`object-fit: contain`) nos cards e no resultado para preservar os renders com fundo transparente sem cortes.

## [2.0.0] - 2026-11-27

### Adicionado

- Nova identidade visual para o UCM - Ultimate Carreira Marvel e apresentação como portfólio pessoal.
- Preparação do projeto para implantação com Docker e Render Blueprint.

### Alterado

- Revisão dos textos da interface e da documentação para apresentar o projeto como portfólio pessoal.

### Corrigido

- Correções nos testes automatizados e no fluxo de integração contínua.
