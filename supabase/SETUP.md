# Ativar o banco e publicar

Esta versão é um site estático, com Supabase Auth e backup privado de progresso, perfil de aprendizagem e rotina. Ao entrar, a conta carrega o progresso mais recente e passa a sincronizar alterações automaticamente. Consulte `docs/SINCRONIZACAO.md` para conflitos e uso offline. Para habilitar amigos, ligas e prática competitiva no backend próprio, siga `supabase/SOCIAL-SETUP.md`. A loja e as equipes do servidor original não foram migradas. Não existe importação automática de dados do servidor antigo. Os dados locais de outro domínio precisam ser migrados separadamente.

1. No projeto Supabase `pxnvttqsgjnakeukttdr`, abra o **SQL Editor** e execute `supabase/schema.sql`. O SQL cria a tabela, políticas de acesso por usuário e função de salvamento com controle de versão.
2. Em **Authentication → Providers**, habilite e-mail e senha. Em **URL Configuration**, configure **Site URL** com o domínio final do site e os redirecionamentos necessários. A confirmação de e-mail deve voltar ao site publicado. Configure SMTP próprio para envio de e-mails em produção.
3. Publique a pasta do repositório no GitHub e conecte-a ao **Cloudflare Pages**. Selecione framework **None**, comando de build `npm run build` e diretório de saída `dist`. Não são necessárias variáveis secretas no Cloudflare. A chave `sb_publishable_…` é pública por definição; a proteção dos dados depende das políticas SQL. Nunca adicione uma chave `service_role` ao site.
4. Abra o site por HTTPS, vá a **Minha conta**, crie a conta, confirme o e-mail e entre. O progresso online será carregado automaticamente. Acompanhe o estado em **Minha conta**. Use **Sincronizar agora** para conferir uma atualização imediatamente; as opções de escolher cópias ficam disponíveis para resolver conflitos.
5. Para validar: salve o progresso de uma conta, entre na mesma conta em outro navegador e carregue o backup. Entre com uma segunda conta e confirme que ela não vê o backup da primeira. Em dois aparelhos com a mesma revisão, salve no primeiro e confirme que o segundo informa conflito ao salvar. Atualize a cópia antes de decidir qual versão manter.

## Desenvolvimento local

Use o checkout existente, sem criar worktrees. Em `/workspace/missao-escola`, execute `python3 -m http.server 8000 --bind 127.0.0.1` e acesse pelo navegador local. Não abra o HTML por `file://`, pois ele usa um módulo JavaScript externo.

Execute `node --test tests/cloud-api.test.mjs` para os testes do transporte HTTP. Esses testes usam respostas simuladas; não validam a aplicação do SQL, as políticas reais nem o envio de e-mails. A restauração pede confirmação e guarda uma cópia anterior em `missao-escola-before-restore` no armazenamento local.

## Recuperar senha

Em **Authentication → URL Configuration**, use `https://missao-escola.arthur-m2602.workers.dev` como **Site URL**, sem a barra final, e permita `https://missao-escola.arthur-m2602.workers.dev/redefinir-senha/` em **Redirect URLs**.

Depois de publicar o site, em **Authentication → Emails → Reset Password**, copie o conteúdo de [`templates/recovery.html`](templates/recovery.html) para o corpo do e-mail. Esse modelo abre o formulário da Missão Escola e só valida `{{ .TokenHash }}` quando o usuário salva a nova senha. Assim, verificadores de e-mail podem abrir a página sem consumir o link de uso único. A aplicação também aceita os links antigos emitidos com `{{ .ConfirmationURL }}` enquanto estiverem válidos.

O erro `over_email_send_rate_limit` indica que o envio foi recusado. Se o projeto usar o serviço de e-mail padrão, configure SMTP próprio em **Authentication → Emails → SMTP Settings** e revise o limite de e-mails em **Authentication → Rate Limits**. O limite é compartilhado com os outros e-mails de autenticação. Mantenha a confirmação de e-mail habilitada. [Documentação do Supabase](https://supabase.com/docs/guides/auth/auth-smtp)

Para conferir o fluxo publicado, abra **Minha conta**, informe o e-mail de uma conta de teste e clique em **Esqueci minha senha**. Abra o e-mail, salve a nova senha e entre com ela.
