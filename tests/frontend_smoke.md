# Roteiro manual de verificação do frontend

1. Abra a aplicação no navegador e confirme que a página carrega sem erros no console e exibe o formulário de diagnóstico em destaque.
2. Confirme que o tema inicial acompanha a preferência do sistema; alterne entre **Claro** e **Escuro** por clique e teclado, recarregue a página e confirme que a escolha permanece sem flash do tema incorreto.
3. Clique em **Heróis** no cabeçalho e confirme que o modal de catálogo carrega os seis arquétipos com renders WebP de fundo transparente, fecha por botão, clique fora e tecla `Escape` e devolve o foco ao botão acionador.
4. No tema Escuro, confirme que os cartões, o formulário, as opções, os renders dos heróis e o foco por teclado permanecem legíveis e sem filtros destrutivos de cor.
5. Selecione o momento de carreira, o estilo de atuação, preencha competências técnicas, desafio atual e objetivo profissional com textos válidos e marque a autorização LGPD.
6. Envie o formulário usando a API real; confirme que o resultado aparece, o foco vai para o título do herói, o selo informa a origem da análise (`Análise assistida por IA` ou `Análise estruturada`), o botão **Copiar resumo para o LinkedIn** copia o texto com confirmação visual e é possível iniciar uma nova consulta.
7. Simule uma resposta HTTP 422 com erros `detail` do FastAPI para campos diferentes; confirme as mensagens em português, o destaque dos campos e o vínculo acessível com a mensagem de erro.
8. Simule uma resposta HTTP 429; confirme a orientação em português para aguardar e tentar novamente depois.
9. Desmarque a autorização ou deixe um campo curto; confirme a validação acessível no navegador e que a consulta não é enviada.
10. Desconecte a rede durante uma consulta e, separadamente, simule uma resposta HTML 502; confirme que cada falha apresenta uma mensagem amigável e permite nova tentativa.
11. Em 360 px, 768 px e 1280 px de largura, confirme que não há estouro horizontal, o formulário e o modal de heróis se adaptam adequadamente e textos e resultados continuam legíveis nos dois temas.
12. Use a função de impressão do navegador e confirme que o conteúdo principal permanece legível na visualização de impressão.
