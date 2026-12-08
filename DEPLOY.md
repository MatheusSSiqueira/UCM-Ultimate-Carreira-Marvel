# Implantação do UCM - Ultimate Carreira Marvel

Este guia publica o UCM - Ultimate Carreira Marvel na Render com Docker. O Blueprint em [`render.yaml`](render.yaml) define o serviço, a verificação de saúde, as variáveis de ambiente e a implantação automática após as verificações de CI passarem na branch `main`.

## Pré-requisitos

- Uma conta na [Render](https://render.com/).
- O repositório conectado à Render e acessível no GitHub.
- Uma chave de API criada no [Google AI Studio](https://aistudio.google.com/apikey). A chave é opcional: sem ela, a análise usa regras locais.

## Publicar na Render

1. No painel da Render, escolha **New** e depois **Blueprint**.
2. Conecte o repositório do UCM - Ultimate Carreira Marvel e selecione a branch `main`.
3. A Render localizará o `render.yaml` e mostrará o serviço web Docker no plano gratuito. Revise e aplique o Blueprint.
4. No painel do serviço, abra **Environment** e informe a chave em `GEMINI_API_KEY`. A variável está marcada como `sync: false`, portanto o valor é cadastrado no painel e não no repositório. Se preferir análise por regras, mantenha-a sem valor. O modelo principal configurado por `GEMINI_MODEL` é `gemini-3.5-flash-lite`, com fallback automático via `GEMINI_FALLBACK_MODELS` (`gemini-3.6-flash,gemini-3.8-flash`).
5. O Blueprint ativa `TRUST_PROXY` e configura `TRUSTED_PROXY_HOPS=3` para a cadeia de proxies da Render. Não habilite a confiança em `X-Forwarded-For` ao executar a aplicação diretamente na Internet.
6. Aguarde o primeiro deploy e a aprovação do health check em `/api/v1/health`.
7. Abra o serviço no painel para obter a URL pública, normalmente `https://<nome-do-servico>.onrender.com`. Atualize o link provisório no README quando a publicação estiver confirmada.

## Checklist pós-deploy

- [ ] Abrir a página inicial e confirmar que os recursos da interface carregam.
- [ ] Enviar um diagnóstico e confirmar que a resposta apresenta um plano de carreira.
- [ ] Conferir os cabeçalhos de segurança:

  ```bash
  curl -I https://<url-do-servico>.onrender.com/
  ```

  Em produção, a resposta deve incluir `Strict-Transport-Security: max-age=31536000` e uma `Permissions-Policy` restritiva.
- [ ] Confirmar que a URL usa HTTPS e que uma conexão HTTP é redirecionada para HTTPS pela plataforma.
- [ ] Fazer 11 requisições válidas a `/api/v1/match` dentro de 60 segundos, usando o mesmo IP, e confirmar que a última recebe `429`. O corpo deve conter uma mensagem em português indicando o limite de consultas.
- [ ] Consultar os logs da aplicação e confirmar que não contêm os dados pessoais digitados no diagnóstico nem a chave da API.

## Operação e limitações

- **Plano gratuito:** serviços web gratuitos podem hibernar após um período sem tráfego. A primeira requisição depois da hibernação pode demorar enquanto a instância inicia.
- **Rate limit:** os limites por IP e global são mantidos em memória e configurados por instância. Reiniciar ou escalar o serviço pode reiniciar ou não compartilhar os contadores; não é uma proteção distribuída.
- **Rotação da chave:** gere uma chave substituta no Google AI Studio, atualize `GEMINI_API_KEY` no painel da Render e aplique a alteração para reiniciar/reimplantar o serviço. Depois, revogue a chave antiga no provedor. Nunca grave chaves em arquivos do repositório.
- **Rollback:** na página do serviço, selecione um deploy correspondente ao commit anterior conhecido como estável e faça o redeploy desse commit.
- **Branches:** trabalhe em `Developer`, abra um pull request para `main` e faça merge somente depois que o CI estiver verde. Após o CI passar em `main`, o fluxo de verificação Docker executa o smoke test; o Blueprint configura deploy automático quando as verificações passam.

## Outras plataformas

As instruções abaixo são equivalências de configuração; os nomes exatos dos menus podem variar conforme a plataforma e sua interface atual.

- **Fly.io:** construa e publique a imagem Docker; configure `PORT` para a porta de escuta do processo e um health check HTTP em `/api/v1/health`. Cadastre `GEMINI_API_KEY` como segredo com `fly secrets set`, nunca no arquivo de configuração versionado.
- **Google Cloud Run:** implante a imagem de contêiner e escute na porta indicada pela variável `PORT` fornecida pelo serviço. Configure um health check HTTP para `/api/v1/health` e armazene a chave no Secret Manager, injetando-a como variável de ambiente no serviço.
- **Azure Container Apps:** implante a imagem e configure a porta de destino conforme `PORT`; defina uma sonda HTTP de inicialização/liveness em `/api/v1/health`. Armazene a chave em um segredo do Container Apps ou no Azure Key Vault e faça referência a ela na variável `GEMINI_API_KEY`.
