# Imagens dos heróis e símbolos oficiais

Esta pasta armazena as imagens exibidas no resultado do diagnóstico e no catálogo de arquétipos.

## Nomes de arquivo esperados

- `IRON_MAN` (Homem de Ferro)
- `CAPTAIN_AMERICA` (Capitão América)
- `BLACK_PANTHER` (Pantera Negra)
- `DOCTOR_STRANGE` (Doutor Estranho)
- `BLACK_WIDOW` (Viúva Negra)
- `SPIDER_MAN` (Homem-Aranha)

## Formatos aceitos e prioridade automática

A aplicação detecta automaticamente o melhor arquivo disponível para cada herói nesta ordem de prioridade:

1. `.webp` (recomendado pelo menor peso e alta qualidade)
2. `.png`
3. `.jpg` / `.jpeg`
4. `.svg` (fallback atual)

Para substituir qualquer emblema atual por uma imagem oficial do herói ou símbolo aprovado, basta adicionar o arquivo correspondente (por exemplo, `IRON_MAN.webp` ou `IRON_MAN.png`) nesta pasta. Não é necessário alterar o código.

## Recomendações técnicas

- Proporção **1:1** (ex.: `512x512` px) e tamanho recomendado de até **150 KB** por arquivo.
- Imagens raster (`.webp`, `.png`, `.jpg`) são renderizadas em cores originais nos temas Claro e Escuro, sem inversão de cor.
- Utilize apenas imagens devidamente aprovadas ou licenciadas para uso no projeto.
