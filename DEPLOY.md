# Implantação do UCM - Ultimate Carreira Marvel

Este guia documenta a implantação do **UCM - Ultimate Carreira Marvel** em produção utilizando a mesma imagem Docker multi-stage validada no CI (artefato único e imutável). O caminho principal recomendado é o **Google Cloud Run** com **Artifact Registry** e **Google Cloud Secret Manager**. O repositório também mantém compatibilidade completa com a **Render** via [`render.yaml`](render.yaml).

## Publicação no Google Cloud Run (recomendado)

O Google Cloud Run executa o contêiner sob demanda com HTTPS gerenciado, sem telas intersticiais da plataforma, escala automática até zero instâncias e camada gratuita mensal. O [`Dockerfile`](Dockerfile) respeita dinamicamente a variável `PORT` injetada pelo Cloud Run (`8080` por padrão) e executa o processo com usuário não-root (`appuser`).

### Pré-requisitos

- Conta no [Google Cloud](https://cloud.google.com/) com um projeto ativo e faturamento habilitado.
- [Google Cloud CLI (`gcloud`)](https://cloud.google.com/sdk/docs/install) instalado e autenticado (`gcloud auth login`).
- Chave de API opcional gerada no [Google AI Studio](https://aistudio.google.com/apikey). Sem a chave, a aplicação opera automaticamente no modo determinístico por regras.

### 1. Definir variáveis de sessão

Ajuste `PROJECT_ID` e `REGION` conforme o seu ambiente. A região `us-central1` participa do nível Tier 1 (elegível à camada gratuita do Cloud Run); para menor latência no Brasil, utilize `southamerica-east1`.

```bash
export PROJECT_ID="seu-projeto-gcp"
export REGION="us-central1"
export SERVICE_NAME="ucm-ultimate-carreira-marvel"
export REPO_NAME="ucm-containers"
export IMAGE_TAG="v2.2.0"
export IMAGE_URI="${REGION}-docker.pkg.dev/${PROJECT_ID}/${REPO_NAME}/${SERVICE_NAME}:${IMAGE_TAG}"
export RUNTIME_SA_NAME="ucm-cloudrun-runtime"
export RUNTIME_SA_EMAIL="${RUNTIME_SA_NAME}@${PROJECT_ID}.iam.gserviceaccount.com"

gcloud config set project "${PROJECT_ID}"
```

### 2. Habilitar APIs necessárias

```bash
gcloud services enable \
  run.googleapis.com \
  artifactregistry.googleapis.com \
  cloudbuild.googleapis.com \
  secretmanager.googleapis.com
```

### 3. Criar repositório de imagens e conta de serviço de menor privilégio

```bash
gcloud artifacts repositories create "${REPO_NAME}" \
  --repository-format=docker \
  --location="${REGION}" \
  --description="Imagens Docker do UCM - Ultimate Carreira Marvel"

gcloud iam service-accounts create "${RUNTIME_SA_NAME}" \
  --display-name="Conta de execução Cloud Run - UCM"
```

### 4. Armazenar `GEMINI_API_KEY` no Secret Manager (opcional)

Para ativar as análises assistidas por IA sem gravar credenciais em arquivos versionados nem expô-las em texto plano nos comandos de deploy, armazene a chave no **Secret Manager** e conceda acesso de leitura somente à conta de serviço de execução:

```bash
printf '%s' "SUA_CHAVE_DO_GOOGLE_AI_STUDIO" | \
  gcloud secrets create gemini-api-key \
    --data-file=- \
    --replication-policy="automatic"

gcloud secrets add-iam-policy-binding gemini-api-key \
  --member="serviceAccount:${RUNTIME_SA_EMAIL}" \
  --role="roles/secretmanager.secretAccessor"
```

Se preferir operar inicialmente sem chave de IA (modo por regras), pule esta etapa e omita a flag `--set-secrets` no comando de deploy abaixo.

### 5. Construir e publicar a imagem imutável no Artifact Registry

O comando abaixo compila o [`Dockerfile`](Dockerfile) multi-stage no Cloud Build e registra a imagem versionada no Artifact Registry:

```bash
gcloud builds submit --tag "${IMAGE_URI}" .
```

### 6. Implantar no Google Cloud Run

Como `GEMINI_FALLBACK_MODELS` contém vírgulas, o comando utiliza o delimitador customizado `^;^` em `--set-env-vars` (sintaxe oficial de escape do `gcloud`). O Cloud Run acrescenta o endereço do cliente ao cabeçalho `X-Forwarded-For` no Google Front End; portanto, `TRUST_PROXY=true` e `TRUSTED_PROXY_HOPS=1` identificam corretamente o IP para o limite de consultas.

```bash
gcloud run deploy "${SERVICE_NAME}" \
  --image "${IMAGE_URI}" \
  --region "${REGION}" \
  --service-account "${RUNTIME_SA_EMAIL}" \
  --allow-unauthenticated \
  --port 8080 \
  --cpu 1 \
  --memory 512Mi \
  --min-instances 0 \
  --max-instances 3 \
  --set-env-vars "^;^ENV=production;TRUST_PROXY=true;TRUSTED_PROXY_HOPS=1;GEMINI_MODEL=gemini-3.5-flash-lite;GEMINI_FALLBACK_MODELS=gemini-3.6-flash,gemini-3.8-flash;RATE_LIMIT_WINDOW_SECONDS=60;MAX_REQUESTS_PER_WINDOW=10;GLOBAL_MAX_REQUESTS_PER_WINDOW=60" \
  --set-secrets "GEMINI_API_KEY=gemini-api-key:latest"
```

Ao final da execução, o `gcloud` retorna a URL pública HTTPS do serviço (`https://<servico>-<hash>.<regiao>.run.app`). Atualize o link da aplicação no [`README.md`](README.md) quando a publicação estiver confirmada.

### 7. Verificar healthcheck e sondas HTTP

Confirme o endpoint de saúde da aplicação após a implantação:

```bash
SERVICE_URL="$(gcloud run services describe "${SERVICE_NAME}" --region "${REGION}" --format='value(status.url)')"
curl --fail --silent "${SERVICE_URL}/api/v1/health"
```

A resposta esperada retorna `status: "healthy"`, `persistence: "stateless"`, `ai_enabled`, `ai_model` e `ai_fallback_models`. Caso deseje configurar sondas HTTP dedicadas (*startup* e *liveness probes*) apontando explicitamente para `/api/v1/health` na porta `8080`, habilite-as no console do Cloud Run (aba **Contêineres > Verificações de integridade**) ou via manifesto YAML com `gcloud run services replace`.

## Checklist pós-deploy

Substitua `<URL_DO_SERVICO>` pela URL pública obtida após o deploy (Cloud Run ou Render):

- [ ] Abrir `<URL_DO_SERVICO>/` e confirmar que os recursos da interface carregam corretamente nos temas Claro e Escuro.
- [ ] Consultar `<URL_DO_SERVICO>/api/v1/health` e confirmar `status: "healthy"`, `persistence: "stateless"` e `ai_enabled` conforme esperado.
- [ ] Enviar um diagnóstico e confirmar que a resposta apresenta o perfil de herói, orientação de carreira e próximo passo prático.
- [ ] Conferir os cabeçalhos de segurança:

  ```bash
  curl -I <URL_DO_SERVICO>/
  ```

  Em produção (`ENV=production`), a resposta deve incluir `Strict-Transport-Security: max-age=31536000`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Permissions-Policy` restritiva e `Content-Security-Policy`. A documentação interativa (`/api/docs`) deve ficar desabilitada em produção.
- [ ] Confirmar que a URL usa HTTPS e que conexões HTTP são redirecionadas para HTTPS pela plataforma.
- [ ] Fazer 11 requisições válidas a `/api/v1/match` dentro de 60 segundos, usando o mesmo IP, e confirmar que a última recebe `429` com mensagem em português indicando o limite de consultas.
- [ ] Consultar os logs da aplicação (Cloud Logging no GCP ou painel de logs na Render) e confirmar que não contêm os dados pessoais digitados no diagnóstico nem a chave da API.

## Operação, rotação de segredos e rollback

- **Rotação da chave no Secret Manager (Cloud Run):** gere uma chave substituta no Google AI Studio, adicione uma nova versão ao segredo e publique uma nova revisão do serviço para recarregar o valor; em seguida, desative ou destrua a versão anterior e revogue a chave antiga no provedor:

  ```bash
  printf '%s' "NOVA_CHAVE_DO_GOOGLE_AI_STUDIO" | \
    gcloud secrets versions add gemini-api-key --data-file=-

  gcloud run services update "${SERVICE_NAME}" \
    --region "${REGION}" \
    --update-secrets "GEMINI_API_KEY=gemini-api-key:latest"
  ```

- **Rollback no Cloud Run:** liste as revisões imutáveis do serviço e redirecione 100% do tráfego para a última revisão estável:

  ```bash
  gcloud run revisions list --service "${SERVICE_NAME}" --region "${REGION}"

  gcloud run services update-traffic "${SERVICE_NAME}" \
    --region "${REGION}" \
    --to-revisions "<NOME_DA_REVISAO_ESTAVEL>=100"
  ```

- **Escala a zero e cold start:** com `--min-instances 0`, o Cloud Run encerra instâncias ociosas para manter o custo próximo de zero; a primeira requisição após inatividade sofre um breve tempo de inicialização enquanto o contêiner enxuto sobe.
- **Rate limit:** os limites por IP e global são mantidos em memória por instância. Reiniciar ou escalar horizontalmente o serviço reinicia ou isola os contadores por réplica; não substitui uma proteção distribuída de borda (como Cloud Armor ou Redis).
- **Fluxo de branches e CI:** trabalhe em `Developer`, abra um pull request para `main` e faça merge somente após o CI (`ci.yml`) passar integralmente. Após o merge em `main`, o workflow `deploy-check.yml` executa o build Docker e o smoke test automatizado do contêiner.

## Alternativa: publicar na Render (Blueprint)

O repositório mantém o arquivo [`render.yaml`](render.yaml) compatível com o mesmo [`Dockerfile`](Dockerfile) multi-stage.

1. No painel da [Render](https://render.com/), escolha **New** e depois **Blueprint**.
2. Conecte o repositório do UCM - Ultimate Carreira Marvel e selecione a branch `main`.
3. A Render localizará o `render.yaml` e exibirá o serviço web Docker no plano gratuito. Revise e aplique o Blueprint.
4. No painel do serviço, abra **Environment** e informe a chave em `GEMINI_API_KEY` (marcada como `sync: false`, portanto fora do repositório). Sem ela, a análise usa o modo determinístico por regras.
5. O Blueprint ativa `TRUST_PROXY=true` e configura `TRUSTED_PROXY_HOPS=3` para a cadeia de proxies da Render. Não habilite `TRUST_PROXY` ao expor a aplicação diretamente na Internet sem proxy reverso confiável.
6. Aguarde o deploy e a aprovação do health check em `/api/v1/health`.
7. Para rotação de chave na Render, atualize `GEMINI_API_KEY` no painel e reimplante o serviço; para rollback, selecione um deploy anterior estável no histórico do serviço. Serviços no plano gratuito da Render podem hibernar após inatividade.

## Outras plataformas

As instruções abaixo são equivalências de configuração; os nomes exatos dos menus podem variar conforme a plataforma:

- **Fly.io:** construa e publique a imagem Docker; configure `PORT` para a porta de escuta do processo e um health check HTTP em `/api/v1/health`. Cadastre `GEMINI_API_KEY` como segredo com `fly secrets set`, nunca em arquivo versionado.
- **Azure Container Apps:** implante a imagem e configure a porta de destino conforme `PORT`; defina sondas HTTP de inicialização e liveness em `/api/v1/health`. Armazene a chave em um segredo do Container Apps ou no Azure Key Vault e referencie-a em `GEMINI_API_KEY`.
