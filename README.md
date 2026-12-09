# UCM - Ultimate Carreira Marvel

[![CI](https://github.com/MatheusSSiqueira/UCM-Ultimate-Carreira-Marvel/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/MatheusSSiqueira/UCM-Ultimate-Carreira-Marvel/actions/workflows/ci.yml)

Aplicação web voltada ao público jovem e a profissionais no LinkedIn que conecta um teste vocacional de empregabilidade e competências técnicas aos heróis da Marvel, entregando orientação prática de carreira. O projeto usa Python 3.12, FastAPI e Google Gemini, com interface estática editorial sem frameworks e sem CDN de scripts.

## Funcionalidades

- Teste vocacional focado em empregabilidade: momento de carreira, estilo de atuação, competências técnicas, desafio atual e objetivo profissional.
- Análise assistida por IA com Google Gemini (`gemini-3.5-flash-lite` como modelo padrão), com **fallback automático entre modelos** (`GEMINI_FALLBACK_MODELS`) e contingência determinística por regras caso a chave não esteja configurada ou o serviço esteja indisponível.
- Resultado estruturado com leitura do perfil, orientação de carreira, próximo passo prático, botão para copiar resumo pronto para o LinkedIn e indicação da origem da análise.
- Catálogo de heróis separado do formulário em modal sob demanda, com renders em WebP otimizados (fundo transparente) e suporte automático a `.webp`, `.png`, `.jpg` e `.svg`.
- Interface editorial responsiva com temas **Claro** e **Escuro** e contraste WCAG verificado automaticamente no CI.
- Limites de consultas em memória por IP e globais para reduzir solicitações excessivas.

## Como executar localmente

### Opção 1: Docker Compose (execução reprodutível)

Requer Docker com o plugin Compose (`docker compose`). Opcionalmente, copie o arquivo de configuração para informar uma chave do Google Gemini (sem `.env`, a aplicação sobe normalmente no modo determinístico por regras):

```bash
cp .env.example .env
```

Suba a aplicação com um único comando:

```bash
docker compose up --build
```

O [`docker-compose.yml`](docker-compose.yml) compila o estágio `runtime` do [`Dockerfile`](Dockerfile) multi-stage, carrega `.env` automaticamente quando presente e monitora a saúde do contêiner em `/api/v1/health` (verificável via `docker compose ps`).

### Opção 2: Ambiente virtual Python

Requer Python 3.12. Na raiz do projeto, crie e ative um ambiente virtual e instale as dependências:

```bash
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements-dev.txt
```

Crie o arquivo local de configuração a partir do exemplo:

```bash
cp .env.example .env
```

Edite `.env` se quiser configurar uma chave do Google Gemini. Sem uma chave válida, a aplicação usa o modo determinístico por regras. Inicie o servidor:

```bash
uvicorn app.main:app --reload
```

Em ambas as opções, a aplicação fica disponível em `http://127.0.0.1:8000`. A documentação interativa da API fica em `http://127.0.0.1:8000/api/docs` (desabilitada quando `ENV=production`); a verificação de saúde está em `/api/v1/health`.

## Arquitetura Cloud, Containerização e DevOps

- **Dockerfile multi-stage otimizado:** o [`Dockerfile`](Dockerfile) separa o estágio `builder` (instalação de dependências em ambiente virtual isolado `/opt/venv` com atualização e remoção do `pip`) do estágio `runtime` (`python:3.12-slim` enxuto contendo apenas `/opt/venv` e `app/`), executando com usuário não-root (`appuser`), `HEALTHCHECK` nativo e suporte à porta dinâmica via `PORT`.
- **Fluxo de execução reprodutível:** o [`docker-compose.yml`](docker-compose.yml) padroniza o build e a execução em contêiner com validação contínua de saúde e carregamento opcional de `.env`; o [`.devcontainer/devcontainer.json`](.devcontainer/devcontainer.json) fornece ambiente pronto em Python 3.12 (Debian Bookworm) com Ruff integrado.
- **Variáveis de ambiente e gestão de segredos:** todas as chaves esperadas estão documentadas em [`.env.example`](.env.example); nenhuma credencial é versionada no repositório (`.env` é ignorado por Git e Docker; em produção utilizam-se as **Environment Variables** do painel da Vercel ou cofres de segredos em provedores de contêineres).
- **Healthcheck (`/api/v1/health`):** contrato tipado (`HealthResponse`) que expõe `status: "healthy"`, `persistence: "stateless"`, `ai_enabled`, `ai_model` e `ai_fallback_models`, usado por sondas de integridade locais e em nuvem.
- **Testes automatizados e CI/CD:** os workflows do GitHub Actions (`.github/workflows/ci.yml` e `.github/workflows/deploy-check.yml`) executam `ruff`, `pytest`, `pip-audit`, verificação de contraste WCAG (`scripts/check_contrast.py`), sintaxe JS/JSON (`vercel.json`), validação do `docker-compose.yml`, build Docker e smoke test do contêiner (usuário não-root, `HEALTHCHECK`, rate limit e simulação de produção em `PORT=8080`).

## Publicação

Consulte o [guia de implantação](DEPLOY.md) para escolher a trilha adequada:

- **Vercel (recomendado para publicação gratuita sem cartão e 100% pelo navegador):** importa o repositório direto do GitHub usando o runtime Python 3.12 nativo e [`vercel.json`](vercel.json), sem exigir instalação local nem faturamento.
- **Provedores de contêineres Docker:** fluxo portável com o mesmo [`Dockerfile`](Dockerfile) multi-stage validado no CI (Google Cloud Run, Fly.io e Azure Container Apps, para contas com faturamento ativo).

## Variáveis de ambiente

| Variável | Finalidade | Valor padrão |
| --- | --- | --- |
| `ENV` | Define o modo de execução. Quando `production`, habilita HSTS e desativa `/api/docs`, `/api/redoc` e `/api/openapi.json`. | Vazia (desenvolvimento) |
| `GEMINI_API_KEY` | Chave para solicitar análises ao Google Gemini. Deixe vazia para usar o modo por regras. | Vazia no arquivo de exemplo |
| `GEMINI_MODEL` | Nome do modelo principal usado nas análises do Google Gemini. | `gemini-3.5-flash-lite` |
| `GEMINI_FALLBACK_MODELS` | Lista separada por vírgula de modelos secundários tentados automaticamente em caso de erro ou indisponibilidade do modelo principal. | `gemini-3.6-flash,gemini-3.8-flash` |
| `TRUST_PROXY` | Permite usar `X-Forwarded-For` para identificar o IP quando a aplicação está atrás de proxy confiável. | `false` |
| `TRUSTED_PROXY_HOPS` | Saltos confiáveis contados a partir do fim de `X-Forwarded-For`, quando `TRUST_PROXY=true` (`1` na Vercel e no Google Cloud Run). | `1` |
| `RATE_LIMIT_WINDOW_SECONDS` | Duração da janela do limite de consultas, em segundos. | `60` |
| `MAX_REQUESTS_PER_WINDOW` | Número máximo de consultas por IP durante a janela. | `10` |
| `GLOBAL_MAX_REQUESTS_PER_WINDOW` | Número máximo global de consultas durante a janela, somando todos os IPs. | `60` |
| `PORT` | Porta usada pelo comando de inicialização e pelo healthcheck do contêiner. | `8000` |

## Testes e verificações

Com as dependências de desenvolvimento instaladas, execute:

```bash
ruff check app tests scripts && python scripts/check_contrast.py && pytest -q
```

Para auditar vulnerabilidades conhecidas nas dependências Python:

```bash
pip-audit -r requirements-dev.txt
```

O roteiro de verificação manual da interface está em [`tests/frontend_smoke.md`](tests/frontend_smoke.md). A integração contínua também executa verificações de sintaxe JS/JSON, contraste WCAG, auditoria de dependências (`pip-audit`), testes automatizados (`pytest`), análise estática (`ruff`), build Docker e smoke test do contêiner.

## Estrutura de diretórios

```text
.
├── .devcontainer/
│   └── devcontainer.json
├── .github/
│   ├── copilot-instructions.md
│   ├── dependabot.yml
│   ├── pull_request_template.md
│   └── workflows/
│       ├── ci.yml
│       └── deploy-check.yml
├── app/
│   ├── __init__.py
│   ├── main.py
│   ├── schemas.py
│   └── static/
│       ├── app.js
│       ├── favicon.svg
│       ├── index.html
│       ├── styles.css
│       ├── theme-init.js
│       └── img/
│           └── heroes/          # Renders WebP dos heróis
│               └── LEIAME.md    # Orientações para substituição das imagens
├── scripts/
│   └── check_contrast.py
├── tests/
│   ├── __init__.py
│   ├── frontend_smoke.md
│   └── test_main.py
├── .dockerignore
├── .env.example
├── .gitignore
├── CHANGELOG.md
├── CONTRIBUTING.md
├── DEPLOY.md
├── Dockerfile
├── docker-compose.yml
├── LICENSE
├── pyproject.toml
├── README.md
├── requirements-dev.txt
├── requirements.txt
├── SECURITY.md
└── vercel.json
```

## Limitações conhecidas

- Os limites de consultas por IP e global são mantidos em memória no processo. Eles são reiniciados quando o servidor reinicia e não são compartilhados entre várias instâncias.
- Sem uma chave Gemini válida, ou quando todos os modelos configurados estiverem indisponíveis, a aplicação utiliza o motor determinístico por regras para gerar o resultado.
- As fontes `Space Grotesk` e `Inter` são carregadas pelo Google Fonts; precisam de conexão externa e têm fontes de contingência locais do sistema. A política CSP permite apenas a folha de estilos do Google Fonts e seus arquivos de fonte.

## Segurança e privacidade

O projeto é **projetado com princípios de privacidade (LGPD): sem persistência própria; os dados enviados ao Google Gemini seguem a política do provedor**. A verificação `/api/v1/health` informa `persistence: stateless`. A aplicação não mantém banco de dados ou histórico e não registra o conteúdo digitado nos próprios logs.

A API valida os campos e seus limites de tamanho; a entrada tem caracteres de controle removidos e espaços normalizados. A interface insere o conteúdo recebido como texto (`textContent`), sem interpretar dados externos como HTML. A política CSP permite scripts apenas da própria aplicação (`script-src 'self'`) e não permite scripts inline.

## Licença

O código é distribuído sob a licença MIT. Este é um projeto independente, sem vínculo com a Marvel ou a Disney. Os nomes de personagens e as marcas pertencem aos seus respectivos titulares. O uso é demonstrativo e não comercial.
