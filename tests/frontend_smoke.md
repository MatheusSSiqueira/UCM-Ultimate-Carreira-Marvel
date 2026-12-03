# Roteiro manual de verificação do frontend

1. Abra a aplicação no navegador e confirme que a página e a prévia dos perfis carregam sem erros no console.
2. Confirme que o tema inicial acompanha a preferência do sistema; alterne entre HQ e Escuro por clique e teclado, recarregue a página e confirme que a escolha permanece sem flash do tema incorreto.
3. No tema Escuro, confirme que a cena ilustrada aparece sem imagens externas e que os cartões, o formulário, as opções e o foco por teclado permanecem legíveis.
4. Preencha os campos de especialidade, desafio e meta com textos válidos e marque a autorização.
5. Envie o formulário usando a API real; confirme que o resultado aparece, o foco vai para o título do herói, o selo informa a origem da análise e é possível enviar uma nova consulta.
6. Simule uma resposta HTTP 422 com erros `detail` do FastAPI para campos diferentes; confirme as mensagens em português, o destaque dos campos e o vínculo com a mensagem de erro.
7. Simule uma resposta HTTP 429; confirme a orientação para aguardar e tente novamente depois.
8. Desmarque a autorização ou deixe um campo curto; confirme a validação acessível no navegador e que a consulta não é enviada.
9. Desconecte a rede durante uma consulta e, separadamente, simule uma resposta HTML 502; confirme que cada falha apresenta uma mensagem amigável e permite nova tentativa.
10. Em 360 px, 768 px e 1280 px de largura, confirme que os textos dos painéis não são cortados, os seis quadros de personagens ficam em duas colunas no celular e três no desktop e mensagens e resultado continuam legíveis nos dois temas.
11. Use a função de impressão do navegador e confirme que o conteúdo principal permanece legível na visualização de impressão.
