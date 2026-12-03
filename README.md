# UCM - Ultimate Carreira Marvel

[![CI](https://github.com/MatheusSSiqueira/UCM-Ultimate-Carreira-Marvel/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/MatheusSSiqueira/UCM-Ultimate-Carreira-Marvel/actions/workflows/ci.yml)

Aplicação web que relaciona o perfil profissional informado por você a um arquétipo de herói da Marvel e apresenta sugestões para sua carreira. O projeto usa Python 3.12, FastAPI e, quando configurado, Google Gemini. A interface é estática, sem frameworks e sem CDN de scripts.

[Abrir aplicação publicada](https://URL-DA-APLICACAO.onrender.com) (link provisório; será atualizado após a confirmação da publicação).

## Funcionalidades

- Formulário de perfil profissional com validação no navegador e na API.
- Análise por IA com Google Gemini ou análise por regras quando a chave não está configurada ou o serviço não pode ser usado.
- Recomendações estruturadas: compatibilidade, análise do perfil, orientação de carreira e próximo passo.
- Indicação da origem da análise no resultado.
- Interface responsiva com os temas HQ e Escuro, quadros de personagens em SVG original e fundos ilustrados sem imagens externas no tema Escuro.
- Limites de consultas em memória por IP e globais para reduzir solicitações excessivas.

## Como executar localmente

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

Edite `.env` se quiser configurar uma chave do Google Gemini. Sem uma chave válida, a aplicação usa o modo de análise por regras. Inicie o servidor:

```bash
uvicorn app.main:app --reload
```

A aplicação fica disponível em `http://127.0.0.1:8000`. A documentação interativa da API fica em `http://127.0.0.1:8000/api/docs`; a verificação de saúde está em `/api/v1/health`.

## Publicação

Consulte o [guia de implantação](DEPLOY.md) para publicar o projeto na Render usando Docker.

## Variáveis de ambiente

| Variável | Finalidade | Valor padrão |
| --- | --- | --- |
| `GEMINI_API_KEY` | Chave para solicitar análises ao Google Gemini. Deixe vazia para usar o modo por regras. | Vazia no arquivo de exemplo |
| `GEMINI_MODEL` | Nome do modelo usado nas análises do Google Gemini. | `gemini-3.8-flash` |
| `TRUST_PROXY` | Permite usar `X-Forwarded-For` para identificar o IP quando a aplicação está atrás de proxy confiável. | `false` |
| `TRUSTED_PROXY_HOPS` | Saltos confiáveis contados a partir do fim de `X-Forwarded-For`, quando `TRUST_PROXY=true`. | `1` |
| `RATE_LIMIT_WINDOW_SECONDS` | Duração da janela do limite de consultas, em segundos. | `60` |
| `MAX_REQUESTS_PER_WINDOW` | Número máximo de consultas por IP durante a janela. | `10` |
| `GLOBAL_MAX_REQUESTS_PER_WINDOW` | Número máximo global de consultas durante a janela, somando todos os IPs. | `60` |
| `PORT` | Porta usada pelo comando de inicialização do contêiner. | `8000` |

## Testes e verificações

Com as dependências de desenvolvimento instaladas, execute:

```bash
ruff check app tests && pytest -q
```

O roteiro de verificação manual da interface está em [`tests/frontend_smoke.md`](tests/frontend_smoke.md). A integração contínua também executa verificações de qualidade e testes.

## Estrutura de diretórios

```text
.
├── .devcontainer/
│   └── devcontainer.json
├── .github/
│   ├── copilot-instructions.md
│   ├── pull_request_template.md
│   └── workflows/ci.yml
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
│           ├── heroes/          # Símbolos originais em SVG
│           │   └── LEIAME.md   # Orientações para símbolos
│           └── hq/LEIAME.md     # Orientações para imagens opcionais
├── tests/
│   ├── __init__.py
│   ├── frontend_smoke.md
│   └── test_main.py
├── .env.example
├── .gitignore
├── CHANGELOG.md
├── CONTRIBUTING.md
├── Dockerfile
├── LICENSE
├── pyproject.toml
├── README.md
├── requirements-dev.txt
├── requirements.txt
└── SECURITY.md
```

## Limitações conhecidas

- Os limites de consultas por IP e global são mantidos em memória no processo. Eles são reiniciados quando o servidor reinicia e não são compartilhados entre várias instâncias.
- Sem uma chave Gemini válida, ou quando uma solicitação ao serviço falha, a aplicação usa regras locais para gerar o resultado.
- As fontes Bangers, Chakra Petch e Inter são carregadas pelo Google Fonts; precisam de conexão externa e têm fontes de contingência locais do sistema. A política CSP permite apenas a folha de estilos do Google Fonts e seus arquivos de fonte.
- O projeto não inclui imagens de quadrinhos ou logotipos protegidos. Consulte [`app/static/img/hq/LEIAME.md`](app/static/img/hq/LEIAME.md) antes de adicionar imagens aos painéis.

## Segurança e privacidade

O projeto é **projetado com princípios de privacidade (LGPD): sem persistência própria; os dados enviados ao Google Gemini seguem a política do provedor**. A verificação `/api/v1/health` informa `persistence: stateless`. A aplicação não mantém banco de dados ou histórico e não registra o conteúdo digitado nos próprios logs.

A API valida os campos e seus limites de tamanho; a entrada tem caracteres de controle removidos e espaços normalizados. A interface insere o conteúdo recebido como texto, sem interpretar dados externos como HTML. A política CSP permite scripts apenas da própria aplicação (`script-src 'self'`) e não permite scripts inline. O limite de consultas em memória é uma medida básica de controle, não um serviço de proteção distribuído.

## Licença

O código é distribuído sob a licença MIT. Este é um projeto independente, sem vínculo com a Marvel ou a Disney. Os nomes de personagens e as marcas pertencem aos seus respectivos titulares. O uso é demonstrativo e não comercial.

## Roadmap

- Substituir o limite de consultas em memória por uma solução compartilhada entre instâncias.
- Criar testes automatizados para os fluxos e a validação do formulário no navegador.
- Ampliar a verificação de acessibilidade por teclado e leitores de tela.
- Melhorar o tratamento de indisponibilidade do Gemini sem registrar dados enviados.
