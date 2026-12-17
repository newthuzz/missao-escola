# Ilhas vivas

Em **Minha jornada**, cada ilha mantém sua trilha, seus sete marcos de XP e o personagem escolhido pelo aluno. Os animais fazem parte da paisagem e não mudam o progresso.

| Ilha | Cenário | Animais e movimentos |
| --- | --- | --- |
| Ilha da Aurora | Arco de flores, jardim, lago e cascata | O coelho salta e mexe as orelhas. O beija-flor bate as asas sobre o jardim. |
| Bosque Celeste | Pinheiros, cogumelos e uma casa na árvore | A raposa balança a cauda e a coruja voa sobre as copas. |
| Vale dos Cristais | Geodos turquesa, montanhas lilás e lago | O axolote mexe a cauda e as asas da libélula vibram. |
| Arquipélago Lunar | Crateras, antena e estação orbital | O cão de capacete abana o rabo e a abelha robótica sobrevoa a estação. |
| Picos do Saber | Neve, barraca e coníferas | A cabra montesa inclina a cabeça e a águia abre e fecha as asas. |
| Observatório Estelar | Planeta com anel, jardins cósmicos, satélite e telescópio | O gato move a estrela na ponta da cauda e a baleia cósmica flutua pelo céu. |

## Implementação

As ilustrações vetoriais em `island-life.js` são montadas ao abrir a jornada. O cenário de fundo fica atrás do terreno. A dupla de cada ilha fica dentro de `.world-island`, atrás da trilha e dos alvos interativos. A descrição acessível do SVG informa os nomes dos animais. Os desenhos decorativos não recebem foco nem cliques.

A animação usa transformações e opacidade em CSS, sem temporizador de JavaScript. A flutuação da ilha e a movimentação dos animais usam grupos separados. Cada ilha mantém sua fase e duração próprias. O modo compacto preserva a dupla e reduz efeitos secundários.

O modo econômico e a preferência de movimento reduzido deixam a paisagem estática. O mapa pausa ao sair da área visível ou ao ocultar a página. Em navegadores sem `IntersectionObserver`, a pausa acompanha a troca de página.

## Verificação

```sh
npm run build
node tests/browser/island-life.cjs
node tests/browser/stellar.cjs
npm test
```

O teste das ilhas usa Chromium e Playwright com dados fictícios. Compara a geometria, os nomes, os marcos e o estado educacional com a versão anterior do HTML no commit `a6d4bec`. Verifica o movimento dos animais independentemente da flutuação da ilha, a interação por mouse e teclado, a pausa fora da tela, o modo compacto e a redução de movimento.

As capturas e as medições ficam em `/tmp/missao-islands/`. A amostra de dois segundos com CPU limitada em 4× verifica se as animações provocam recálculos de layout. A medição não estima consumo de bateria em aparelhos físicos.
