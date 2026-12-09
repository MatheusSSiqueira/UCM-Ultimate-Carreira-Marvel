Projeto: UCM - Ultimate Carreira Marvel.
Aplicação web em Python 3.12 + FastAPI + Google Gemini (google-genai) voltada ao público jovem
e a usuários do LinkedIn, oferecendo um teste vocacional de empregabilidade e competências técnicas
conectado a arquétipos da Marvel com conselhos práticos de carreira.
Frontend estático em app/static (index.html, styles.css, app.js), sem frameworks e sem CDN de scripts.

Regras fixas:
- Todo texto visível ao usuário, mensagens de erro, prompts do Gemini, README e docstrings
  em português do Brasil, COM acentuação correta (UTF-8). Nunca usar emojis.
- Tom de voz profissional, contemporâneo e inspirador, adequado para jovens profissionais e LinkedIn
  (evitar gírias infantis, onomatopeias de gibi ou tom excessivamente informal).
- Manter o formulário de diagnóstico focado e limpo, sem exibir o catálogo de arquétipos ao lado
  da consulta do usuário (arquétipos devem permanecer em acesso opcional sob demanda).
- Use sempre o nome oficial do produto: "UCM - Ultimate Carreira Marvel".
- Sem scripts inline (CSP script-src 'self'). Usar textContent, nunca innerHTML com dados externos.
- Não persistir dados pessoais. Não registrar em log o conteúdo digitado pelo usuário.
- Imagens dos heróis em app/static/img/heroes devem suportar arquivos aprovados pelo autor em
  .webp, .png, .jpg/.jpeg ou .svg sem filtros destrutivos de cor no tema escuro.
- Não adicionar dependências sem necessidade; fixar versões em requirements.txt.
- Alterações pequenas e revisáveis; após cada tarefa rodar: ruff check app tests scripts && python scripts/check_contrast.py && pytest -q.
- Não mencionar dados biográficos ou situação pessoal do autor em nenhum arquivo. O projeto é
  apresentado como projeto pessoal de portfólio.
- Não reescreva arquivos inteiros quando o pedido for de ajuste: edite só os trechos necessários.
- Nunca invente nomes de modelos, versões ou opções de plataforma: consulte a documentação oficial citada na tarefa e, se não puder confirmar, pergunte.
- O nome e o link público do autor (portfólio) podem aparecer em LICENSE e README. Não inclua dados biográficos nem situação pessoal.