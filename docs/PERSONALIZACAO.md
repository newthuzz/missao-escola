# Personalização e inclusão no Missão Escola

## Caminho do estudante

O Início oferece **Vamos conhecer sua jornada** em um convite que permite continuar usando o site sem responder. A primeira etapa trata do tempo e das matérias. A segunda reúne as dificuldades, os formatos de aprendizagem e a autorização facultativa para o Tutor. A opção “Prefiro não responder” desmarca as respostas do grupo. Não há campos livres sobre renda, família ou saúde.

Também é possível abrir as preferências em **Minha jornada**, **Meu perfil** ou **Minha conta → Configurações da conta**. Se faltar o ano escolar, a jornada utiliza o seletor existente de Estudos e volta ao plano. As demais funções continuam abertas mesmo sem personalização.

## Como as sugestões são escolhidas

As regras são determinísticas e ficam em `journey-engine.mjs`. A lista ordenada `rules` associa condições, destinos e explicações. A primeira regra aplicável por destino vence. A interface verifica as páginas disponíveis. O código não cria pedidos, compromissos nem inscrições automaticamente.

| Escolha ou situação | Efeito |
| --- | --- |
| 5, 10 ou 15 minutos | Um exemplo e até uma, duas ou três questões, respectivamente. O tempo restante é sugerido para revisão. A estimativa pode mudar conforme o acervo. |
| Trabalho ou recuperação sem tempo definido | Sugere 5 minutos. Se a frequência estiver vazia, sugere dois estudos semanais, o que também vale para quem escolhe 5 minutos. |
| Meta de 1 a 7 estudos | Mostra a disponibilidade semanal e conta estudos terminados desde segunda-feira. É independente dos blocos da Rotina. Não há desconto de pontos ou exigência de dias consecutivos. |
| Várias matérias | Prioriza as escolhidas que tenham conteúdo para o ano, alternando pelas menos praticadas na semana. Sem seleção válida, usa a ordenação adaptativa do perfil. |
| Reforço ou recuperação | Prioriza unidades essenciais, bases pendentes e questões em dificuldade crescente. Permite pedir ajuda na Rede de Apoio. O término é um marco de prática sem valor de aprovação escolar. |
| Passos curtos, exemplos ou mais prática | Abre o resumo da unidade e ordena a dificuldade, apresenta uma prévia de exemplo textual quando disponível ou inclui uma questão extra até o limite de três. |
| Internet limitada | Suspende a rotação automática, reduz animações e elementos decorativos e abre o resumo textual. Os banners secundários usam carregamento sob demanda. O arquivo TXT baixado pode ser lido sem rede. A plataforma inteira ainda requer conexão para carregar e sincronizar. |
| Frequência, materiais ou transporte | Explica como buscar orientação humana. Para recursos e oportunidades, abre a Central com referências oficiais. Não presume elegibilidade nem concessão de benefício. |

O plano de **Minha jornada** e a ação principal do Início usam a mesma seleção com personalização ativa. Uma sessão iniciada tem precedência. Para trocar, o estudante confirma o arquivamento no histórico. A prévia usa uma cópia do estado. Somente ao iniciar uma atividade são gravadas as questões escolhidas.

`adaptive.js` e `study-focus.js` continuam cuidando do exemplo, da prática, da conclusão e da retomada. As missões, o XP e as regras de pontuação seguem o fluxo original. O indicador semanal utiliza o plano atual e os 30 anteriores preservados pelo aplicativo. Para registros antigos sem data de conclusão, usa a data de criação. O histórico recente mostra até cinco conclusões.

## Dados e privacidade

A migração `20261216145358_student_preferences.sql` associa uma linha por conta à identidade existente em `auth.users`. Os campos aceitam apenas minutos, frequência, listas de códigos permitidos e consentimento. RLS restringe leitura, inserção e atualização ao titular. A função `save_student_preferences` usa a identidade da sessão, executa com privilégios do chamador e verifica a revisão para impedir gravações desatualizadas.

Redefinir remove todas as respostas, a meta e a autorização. Ficam o identificador e a revisão com campos vazios para recordar a dispensa e evitar que uma aba antiga recupere escolhas excluídas. O fluxo preserva o perfil anterior, o histórico de estudos, as mensagens, os pedidos pedagógicos e os registros institucionais sujeitos a suas próprias regras de retenção. As respostas ficam fora do backup do progresso, das exportações e do painel do professor. Não se guarda histórico de barreiras ou de sugestões.

Sem login as respostas valem só para a aba em uso, em `sessionStorage`, e são descartadas ao conectar a conta. Um erro de rede não apaga escolhas remotas. O estudante pode continuar os estudos locais e tentar carregar as preferências novamente. Alterações em outra aba sinalizam uma releitura autenticada, sem transmitir respostas entre abas.

A função Supabase `quick-endpoint` consulta exclusivamente os formatos autorizados com o token do próprio estudante ao preparar a resposta. Apenas instruções pré-definidas de estilo são adicionadas à chamada do modelo. Se a consulta falhar ou faltar consentimento, usa o estilo padrão. O contexto escolar já existente continua em uso. O Tutor orienta a procurar ajuda humana e tem um atalho em **Conversas**. As instruções proíbem diagnósticos clínicos, punições, classificações definitivas de evasão e benefícios inventados. A IA pode errar.

## Verificação

- `npm run build` gera o site e recompila a função do Tutor.
- `npm test` inclui testes do motor em todos os anos e matérias, perfis antigos, metas, regras sem destinos, retomada, consentimento do Tutor e isolamento no PostgreSQL local com PGlite. Os testes do provedor de IA usam respostas simuladas.
- `npm run test:browser:journey` executa o site compilado no Chromium com contas fictícias e PGlite. Cobre primeiro acesso, dispensa, seleção múltipla, ano escolar, plano, download, apoio, oportunidades, conclusão, mudança de conta, edição e exclusão. As capturas ficam em `work/journey-captures`.
- `node tests/browser/home.cjs` e `npm run test:browser:beta` verificam navegação, carrossel, rotina, estudos e acessibilidade. Os testes de navegador usam o Chromium e o Playwright do ambiente do projeto.

Na validação da entrega, o fluxo de jornada passou em 320 e 1440 px. A suíte beta passou nos temas claro e escuro e com texto ampliado. No Supabase, foram confirmadas as três políticas, a ausência de acesso anônimo, a execução sem elevação de privilégios e a versão 18 ativa do Tutor. Nenhum dado de estudante real foi necessário.
