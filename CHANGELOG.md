# Registro de alterações

Este arquivo registra as mudanças relevantes do UCM - Ultimate Carreira Marvel.
O formato segue as convenções do Keep a Changelog e o versionamento semântico.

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
