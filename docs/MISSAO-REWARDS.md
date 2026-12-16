# Missão Rewards

A carteira de Mission Points usa a conta existente do Supabase. O mesmo saldo paga os benefícios do programa e os itens permanentes do **Ateliê visual**. O XP acompanha a evolução na jornada. Os itens comprados com estrelas continuam na coleção existente. Os créditos históricos ficam no backup de estudos e não são convertidos em MP, porque o saldo antigo era calculado no navegador. Os escudos já guardados continuam protegendo a sequência. O novo catálogo usa itens permanentes.

Na aba de benefícios, use **Catálogo**, **Ganhar MP**, **Meus resgates**, **Carteira** e **Guia do programa**. Cada botão troca o painel abaixo. O guia inclui as regras e instituições parceiras. [Padrões de design](PADROES-DE-DESIGN.md)

O resgate do Ateliê é validado pelo servidor e aparece no histórico da mesma carteira dos benefícios. Cada item só é debitado uma vez por conta. A coleção de resgates em MP é consultada ao abrir a conta e ao entrar nas recompensas.

## Como os pontos são registrados

| Atividade | Valor inicial | Evidência |
| --- | --- | --- |
| Atividade educacional | 20 MP | Atividade corrigida no servidor ou prática das ligas concluída e gravada no servidor |
| Recuperação | 40 MP | Atividade de revisão corrigida no servidor, com novas tentativas |
| Meta personalizada | 50 MP | Atividades verificadas e concluídas após a escolha da meta |
| Projeto escolar | 30 MP | Vínculo escolar ativo e participação registrada pela administração |
| Missão especial | 50 MP | Atividade de campanha validada no servidor |

Uma atividade verificada rende crédito uma vez por conta, por ambiente. Uma prática das ligas pode ser registrada por dia de conclusão nos últimos sete dias, independentemente do placar. A meta é semanal, mede atividades concluídas após sua definição e tem crédito único. A administração pode publicar novas atividades elegíveis por campanha, ajustar valores, definir o mínimo da meta e configurar limites diários.

## Benefícios e operação

- **Programa** usa os registros operacionais. A migração inicial instala atividades, mas começa com um catálogo operacional vazio.
- **Demonstração** usa saldo, regras, campanhas, estoque, pedidos e auditoria separados. Os exemplos simulam o fluxo e não correspondem a ofertas ou parcerias reais.

O painel fica em **Administração institucional → Missão Rewards → Administrar programa** e usa a permissão da conta proprietária já cadastrada. Para disponibilizar um benefício real, cadastre e confirme a instituição, documente a disponibilidade, informe estoque e condições de entrega e publique o item. O programa admite apenas incentivos complementares. O acesso à assistência escolar essencial independe de MP.

A escola pode vincular a elegibilidade a uma turma ativa da instituição escolhida. Cada item admite uma entrega por conta. Organize aprovação, entrega e eventuais cancelamentos com a instituição parceira. A carteira utiliza o identificador da conta. Endereços, documentos e dados de pagamento ficam fora do fluxo do aplicativo.

## Dados e verificação

A migração adiciona o esquema privado `mission_rewards` e o RPC autenticado `public.mission_rewards_action`. O papel do navegador não escreve nas tabelas. O RPC verifica a sessão, utiliza os vínculos institucionais existentes e limita operações administrativas à conta proprietária. Saldo, estoque e movimentação de resgate são gravados na mesma transação. O painel compara saldos e estoque com os registros de movimentação.

```sh
npm run build
npm test
bash tests/mission-rewards-concurrency.sh
node tests/browser/mission-rewards.cjs
node tests/browser/rewards.cjs
```

O teste de concorrência inicia um PostgreSQL isolado no Docker. Os testes de navegador usam contas fictícias e não fazem resgates no banco de produção.

## Preços de referência em MP

A migração `20261216161812_rewards_prices.sql` usa a atividade de 20 MP como referência. O primeiro acessório custa meia atividade, o primeiro personagem custa uma e o mais caro custa quatro. Acessórios custam de 10 a 40 MP, auras de 20 a 40 MP e personagens de 20 a 80 MP. O escudo de sequência é um consumível legado fora do Ateliê.

A demonstração tem carteira separada. O emblema custa 20 MP, a oficina 100 MP e o kit 120 MP. A administração recebe essas referências ao cadastrar benefícios e pode definir os preços reais conforme as condições de cada parceria. A assistência essencial segue gratuita.

O servidor valida a cotação antes de debitar. O teste do banco compara os 17 preços com a vitrine. Compras anteriores preservam o custo original e a propriedade. Não há conversão de saldo nem alteração de ganhos.
