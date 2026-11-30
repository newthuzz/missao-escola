# Padrões de design do Missão Escola

Referências para organizar telas do site. Cada padrão resolve um tipo diferente de navegação ou densidade de informação.

| Padrão | Quando usar | Aplicação no Missão Escola |
| --- | --- | --- |
| Seções por tarefa | Quando há várias ações independentes que precisam permanecer fáceis de encontrar. Mostre rótulos curtos e um painel por vez. | Missão Rewards reúne Catálogo, Ganhar MP, Meus resgates, Carteira e Guia do programa em botões com ícones. Em telas estreitas, eles se reorganizam em uma grade compacta. |
| Abas acessíveis | Quando o usuário alterna entre visões relacionadas com frequência. Indique a aba ativa e ofereça navegação por teclado. | Benefícios em MP e Ateliê visual compartilham o saldo no topo. [GOV.UK](https://design-system.service.gov.uk/components/tabs/) · [W3C](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/) |
| Cartões com uma ação principal | Quando cada item tem uma imagem, um nome e uma ação própria. Mantenha preço, disponibilidade ou status com o item a que se referem. | Catálogo de recompensas e Central de Oportunidades. [USWDS](https://designsystem.digital.gov/components/card/) · [Nielsen Norman Group](https://www.nngroup.com/articles/cards-component/) |
| Detalhes sob demanda | Quando informações complementares ajudam a tomar uma decisão, mas ocupam espaço na leitura inicial. | Mostrar as condições de entrega e elegibilidade dentro de cada benefício. [Nielsen Norman Group](https://www.nngroup.com/articles/progressive-disclosure/) · [GOV.UK](https://design-system.service.gov.uk/components/accordion/) |
| Lista e detalhe adaptáveis | Quando uma coleção grande tem informações densas por item. Telas largas podem mostrar lista e detalhe lado a lado. Em telas estreitas, cada etapa ganha a largura disponível. | Opção para acompanhar muitos resgates ou pedidos de apoio. [Material 3 Adaptive](https://developer.android.com/develop/adaptive-apps/guides/canonical-layouts) |
| Resumo de dados | Quando o conteúdo é composto de pares de rótulo e valor. Deixe os valores alinhados para facilitar a leitura. | Saldos, custos e condições em telas de conferência. [GOV.UK](https://design-system.service.gov.uk/components/summary-list/) |

## Identidade e leitura

Use as cores de superfície, texto e destaque do tema ativo. Prefira os ícones já presentes no site e acompanhe cada um de um rótulo. Reserve o verde e o dourado do Missão Rewards para o emblema, o saldo e os destaques do programa.

Teste a ordem de leitura, o foco do teclado, o estado selecionado, o contraste dos dois temas e o comportamento em 320 px com texto ampliado. Valide também os estados de carregamento, lista vazia e ausência de sessão.
