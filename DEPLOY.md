# Implantação do UCM - Ultimate Carreira Marvel

Este guia documenta duas trilhas complementares para publicar e operar o **UCM - Ultimate Carreira Marvel**:

1. **Vercel (recomendado para publicação gratuita imediata, sem cartão de crédito e 100% pelo navegador):** utiliza o runtime Python 3.12 nativo da Vercel conectado diretamente ao GitHub.
2. **Contêiner Docker (execução reprodutível e portabilidade):** utiliza o [`Dockerfile`](Dockerfile) multi-stage e o [`docker-compose.yml`](docker-compose.yml) validados no CI para execução local e qualquer provedor compatível com imagens Docker.

---

## Opção 1: Publicar na Vercel (sem cartão e 100% pelo navegador)

O plano **Hobby** da [Vercel](https://vercel.com/) é gratuito para projetos pessoais e de portfólio, não exige cadastro de cartão de crédito, não exibe tela intersticial de espera e não exige instalar nenhum programa no computador.

A Vercel detecta automaticamente a aplicação FastAPI em `app/main.py` (Python 3.12), utiliza as dependências declaradas em [`pyproject.toml`](pyproject.toml) / [`requirements.txt`](requirements.txt) e aplica as configurações de função definidas em [`vercel.json`](vercel.json).

### Pré-requisitos

- Conta gratuita na [Vercel](https://vercel.com/) conectada à sua conta do GitHub.
- Chave de API opcional gerada no [Google AI Studio](https://aistudio.google.com/apikey). Sem a chave, a aplicação funciona normalmente no modo determinístico por regras.

### Passo a passo pelo navegador

1. Acesse https://vercel.com/new com sua conta do GitHub conectada.
2. Localize o repositório `MatheusSSiqueira/UCM-Ultimate-Carreira-Marvel` e clique em **Import**.
3. Confirme que o **Framework Preset** detectado é **FastAPI** (ou mantenha a detecção automática de `app/main.py`) e deixe o **Root Directory** na raiz (`.`).
4. Expanda a seção **Environment Variables** e cadastre as variáveis abaixo (todas aplicadas ao ambiente **Production**):

   | Variável | Valor recomendado | Observação |
   | --- | --- | --- |
   | `ENV` | `production` | Ativa HSTS e desativa `/api/docs`, `/api/redoc` e `/api/openapi.json` |
   | `TRUST_PROXY` | `true` | Permite ler o IP real do cliente a partir de `X-Forwarded-For` |
   | `TRUSTED_PROXY_HOPS` | `1` | Saltos confiáveis no cabeçalho `X-Forwarded-For` da Vercel |
   | `GEMINI_MODEL` | `gemini-3.5-flash-lite` | Modelo principal do Google Gemini |
   | `GEMINI_FALLBACK_MODELS` | `gemini-3.6-flash,gemini-3.8-flash` | Fallback automático entre modelos |
   | `RATE_LIMIT_WINDOW_SECONDS` | `60` | Janela do limite de consultas (em segundos) |
   | `MAX_REQUESTS_PER_WINDOW` | `10` | Limite por IP na janela |
   | `GLOBAL_MAX_REQUESTS_PER_WINDOW` | `60` | Limite global por instância na janela |
   | `GEMINI_API_KEY` | *(sua chave do Google AI Studio)* | Opcional; mantenha fora do repositório |

5. Clique em **Deploy**. Ao concluir o build, a Vercel exibirá a URL pública HTTPS (`https://<nome-do-projeto>.vercel.app`).
6. A partir desse momento:
   - Cada merge na branch `main` dispara automaticamente um novo deploy de produção.
   - Cada pull request aberto gera automaticamente uma URL de pré-visualização (*Preview Deployment*).
7. Atualize a URL pública no campo **About > Website** do repositório no GitHub e no [`README.md`](README.md).

### Operação na Vercel (sem terminal)

- **Rotação da chave `GEMINI_API_KEY`:** gere uma nova chave no Google AI Studio, atualize o valor em **Settings > Environment Variables** na Vercel e clique em **Redeploy** no último deploy em **Deployments**. Em seguida, revogue a chave antiga no provedor.
- **Rollback instantâneo:** em **Deployments**, abra o menu do deploy anterior estável e selecione **Instant Rollback**.
- **Observações técnicas da execução serverless:** a Vercel executa a aplicação no runtime Python 3.12 nativo (**Vercel Functions**) e **não** executa o `Dockerfile` em produção. Além disso, os contadores de rate limit em memória são mantidos por instância efêmera da função (não compartilhados entre instâncias concorrentes).

---

## Opção 2: Contêiner Docker (execução reprodutível e portabilidade)

Para ambientes locais padronizados ou qualquer provedor compatível com contêineres OCI/Docker, o projeto mantém um artefato único e imutável definido pelo [`Dockerfile`](Dockerfile) multi-stage:

- **Estágio `builder` (`python:3.12-slim`):** cria o ambiente virtual isolado `/opt/venv`, atualiza o `pip`, instala as dependências fixadas de [`requirements.txt`](requirements.txt) e remove o `pip` ao final.
- **Estágio `runtime` (`python:3.12-slim`):** copia somente `/opt/venv` e `app/`, executa como usuário de sistema não-root (`appuser`), expõe a porta dinâmica configurada por `PORT` (padrão `8000`) e configura `HEALTHCHECK` HTTP em `/api/v1/health`.

### Execução local reprodutível (Docker Compose)

```bash
cp .env.example .env   # opcional; sem .env usa modo determinístico por regras
docker compose up --build
```

Verifique a saúde do contêiner em execução:

```bash
docker compose ps
curl --fail --silent http://127.0.0.1:8000/api/v1/health
```

### Requisitos para qualquer provedor de contêineres Docker

Ao publicar a imagem gerada pelo [`Dockerfile`](Dockerfile) em qualquer plataforma de contêineres:

- **Porta de escuta:** defina a variável `PORT` (o processo Uvicorn e o `HEALTHCHECK` leem `PORT` dinamicamente).
- **Verificação de integridade:** configure sondas HTTP (*healthcheck* / *liveness* / *readiness*) apontando para `/api/v1/health`.
- **Variáveis e segredos:** informe `ENV=production`, ajuste `TRUST_PROXY` e `TRUSTED_PROXY_HOPS` conforme o proxy reverso da plataforma e injete `GEMINI_API_KEY` sempre pelo gerenciador de segredos do provedor (nunca em arquivo versionado).

---

## Checklist pós-deploy

Substitua `<URL_DO_SERVICO>` pela URL pública obtida após a publicação:

- [ ] Abrir `<URL_DO_SERVICO>/` e confirmar que os recursos da interface carregam corretamente nos temas Claro e Escuro.
- [ ] Consultar `<URL_DO_SERVICO>/api/v1/health` e confirmar `status: "healthy"`, `persistence: "stateless"`, `ai_enabled`, `ai_model` e `ai_fallback_models`.
- [ ] Enviar um diagnóstico e confirmar que a resposta apresenta o perfil de herói, orientação de carreira e próximo passo prático.
- [ ] Conferir os cabeçalhos de segurança:

  ```bash
  curl -I <URL_DO_SERVICO>/
  ```

  Em produção (`ENV=production`), a resposta deve incluir `Strict-Transport-Security: max-age=31536000`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Permissions-Policy` restritiva e `Content-Security-Policy`. A documentação interativa (`/api/docs`) deve retornar `404` em produção.
- [ ] Confirmar que a URL usa HTTPS e que conexões HTTP são redirecionadas para HTTPS pela plataforma.
- [ ] Consultar os logs da plataforma e confirmar que não contêm os dados pessoais digitados no diagnóstico nem a chave da API.

## Fluxo de branches e CI/CD

Trabalhe sempre na branch `Developer`, abra um pull request para `main` e faça merge somente após todas as verificações do CI (`.github/workflows/ci.yml`) passarem (`ruff`, `pytest`, `pip-audit`, verificação de contraste WCAG, sintaxe JS/JSON, `docker compose config` e `docker build`). Após o merge em `main`, o workflow `.github/workflows/deploy-check.yml` executa o smoke test completo da imagem Docker (usuário não-root, `HEALTHCHECK`, rate limit `429` e simulação de produção em porta dinâmica `PORT=8080`).
