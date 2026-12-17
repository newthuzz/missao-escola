# Missão Escola — Jornada de permanência

Nenhum aluno deve ficar para trás.

## Auditoria e continuidade

A jornada existente avança um nível a cada 100 XP e uma ilha a cada 300 XP. A meta diária é de 20 pontos. Os eventos de estudo, as missões diárias, os ranks, as oito conquistas anteriores e o recorde de constância foram mantidos. A sequência atual continua contando dias consecutivos. Pausas não retiram XP, níveis ou itens. A carteira de MP continua no Missão Rewards. O mapa não concede créditos nem altera os preços.

A ilha continua no topo de Minha jornada. O mapa lê o mesmo plano adaptativo e o histórico de até 30 planos. A nave representa o nível do aluno. A barra de progresso conta o exemplo e as questões respondidas, sem limitar o acesso. Os planetas funcionam também como lista, padrão no modo econômico e disponível em qualquer tela. A visualização ilustrada ajusta os seis planetas à largura do painel e identifica a rota ativa com um anel e um rótulo destacado.

- **Retomada** permite continuar o estudo pendente, rever o planejamento ou pedir ajuda. Também recupera planos iniciados do mesmo ano escolar que continuam no histórico. Antes de trocar um estudo em andamento, o aluno pode confirmar que deseja guardá-lo.
- **Descobertas** abre os resumos das unidades concluídas.
- **Objetivos** usa a próxima recomendação da jornada e as missões existentes.
- **Recuperação** oferece uma prática gradual. Se não houver recomendação específica, oferece revisão de uma unidade disponível.
- **Estação de apoio** leva à rede de apoio, ao diretório de educadores e às oportunidades.
- **Conquistas** abre a coleção pessoal ou o Missão Rewards.

## Critérios privados

Os cinco novos marcos reconhecem a conclusão de uma recuperação, de todas as questões de um plano, do exemplo com prática, de um plano iniciado em dia anterior e o acerto sem pista após erro em outro dia. O histórico disponível permite reconhecer marcos anteriores. Planos antigos sem marca de recuperação não são classificados retroativamente como recuperação. As conquistas não publicam dificuldades nem dão pontos por pedir ajuda.

A confirmação de projeto é consultada separadamente nas campanhas reais retornadas pelo Missão Rewards. Somente projetos com conclusão registrada aparecem como confirmados. A exibição depende da sessão e das campanhas que o serviço ainda disponibiliza. A interface não grava dados de projetos no aparelho.

## Gráficos e testes locais

O modo automático respeita economia de dados e preferências de conexão. O econômico reduz o movimento e os efeitos, o padrão usa a ilha compacta e o elevado permite os efeitos completos. A escolha manual fica no navegador. A preferência de movimento reduzido permanece prioritária. A ilha pausa fora da tela. O mapa usa CSS e SVG sem novas imagens rasterizadas, bibliotecas ou downloads de mídia. A troca de planeta atualiza apenas a seleção e seus detalhes.

O build e npm test passaram, com 105 testes contabilizados pelo executor Node. Os testes de navegador usaram Chromium local e dados fictícios.

- journey.cjs verificou isolamento, preferências, retomada e conclusão.
- stellar.cjs simulou 12 dias de pausa, 730 XP, nível 8 e traje de astronauta. A questão pendente foi retomada e concluída. Foram verificados quatro marcos, teclado, apoio, coleção pessoal, leitura, recuperação, lista e largura da página. O teste também confere o alinhamento das setas da ilha, os dias da semana, o espaço do Tutor IA e os rótulos dos destinos em cinco larguras.
- reward-motion.cjs verificou 25 personagens, seis acessórios e três poses dentro do quadro, respiração, gestos, pausa, movimento reduzido, três larguras, dois temas e interação com CPU simulada quatro vezes mais lenta.
- mission-rewards.cjs usa banco local para a carteira e uma resposta simulada para distinguir projeto confirmado de projeto pendente.

### Tempo de seleção de uma rota

Mediana de 12 trocas por configuração em Chromium sem interface, em milissegundos. A medição vai do clique programático à leitura do layout atualizado. Não mede pintura completa, rede, FPS ou desempenho de celulares físicos.

| Largura em px | Econômico | Padrão | Elevado |
| --- | ---: | ---: | ---: |
| 320 | 0,80 | 1,05 | 0,90 |
| 390 | 1,00 | 0,95 | 0,95 |
| 768 | 0,70 | 0,70 | 0,70 |
| 1051 | 0,70 | 0,70 | 1,15 |
| 1440 | 1,05 | 0,90 | 0,85 |
