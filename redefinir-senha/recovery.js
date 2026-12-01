import {readPasswordRecovery} from '../auth-callback.mjs';
import {isInvalidAuthSession, passwordRecoverySendError, request, requestPasswordRecovery} from '../cloud-api.mjs';

const recoveryUrl = new URL(location.href);
const receivedLink = Boolean(recoveryUrl.search || recoveryUrl.hash);
const credentials = readPasswordRecovery(recoveryUrl.href);
recoveryUrl.search = '';
recoveryUrl.hash = '';
if (receivedLink) history.replaceState(null, '', recoveryUrl.href);
window.addEventListener('hashchange', () => {
  if (location.hash) location.reload();
});

const status = document.getElementById('recovery-status');
const passwordForm = document.getElementById('password-form');
const resendForm = document.getElementById('resend-form');
const retry = document.getElementById('retry-verification');
const invalidLink = 'Este link expirou, já foi usado ou é inválido. Solicite um novo abaixo.';
let accessToken = credentials?.accessToken;
let tokenHash = credentials?.tokenHash;

function invalidRecovery(error) {
  return error.code === 'otp_expired' || isInvalidAuthSession(error.status, error.code);
}

function showStatus(message, error = false) {
  status.textContent = message;
  status.toggleAttribute('data-error', error);
}

function requestNewLink(message, error = false) {
  accessToken = undefined;
  tokenHash = undefined;
  passwordForm.reset();
  passwordForm.hidden = true;
  resendForm.hidden = false;
  showStatus(message, error);
}

async function verifyLink() {
  if (tokenHash) {
    // Opening the email link must never consume its one-time token.
    passwordForm.hidden = false;
    showStatus('Escolha e confirme a nova senha da sua conta.');
    return;
  }
  if (!accessToken) {
    requestNewLink(receivedLink ? invalidLink : 'Informe o e-mail da sua conta para receber um link de recuperação.', receivedLink);
    return;
  }

  retry.hidden = true;
  showStatus('Verificando o link de recuperação…');
  try {
    const user = await request('/auth/v1/user', {token: accessToken});
    if (!user?.email) throw Error('Invalid user response');
    passwordForm.hidden = false;
    showStatus(`Escolha uma nova senha para ${user.email}.`);
  } catch (error) {
    if (invalidRecovery(error)) {
      requestNewLink(invalidLink, true);
      return;
    }
    showStatus('Não foi possível verificar o link agora. Tente novamente.', true);
    retry.hidden = false;
  }
}

retry.addEventListener('click', verifyLink);

passwordForm.addEventListener('submit', async event => {
  event.preventDefault();
  const fields = new FormData(passwordForm);
  const password = fields.get('password');
  const fieldset = passwordForm.querySelector('fieldset');
  if ((!accessToken && !tokenHash) || fieldset.disabled) return;
  if (password !== fields.get('password_confirm')) {
    showStatus('As senhas precisam ser iguais.', true);
    passwordForm.elements.password_confirm.focus();
    return;
  }

  fieldset.disabled = true;
  showStatus('Salvando sua nova senha…');
  try {
    if (tokenHash) {
      const session = await request('/auth/v1/verify', {method: 'POST', body: {type: 'recovery', token_hash: tokenHash}});
      accessToken = session.access_token;
      if (!accessToken) throw Error('Invalid recovery session');
      tokenHash = undefined;
    }
    await request('/auth/v1/user', {token: accessToken, method: 'PUT', body: {password}});
    void request('/auth/v1/logout?scope=local', {token: accessToken, method: 'POST', allowNoContent: true}).catch(() => {});
    accessToken = undefined;
    passwordForm.reset();
    document.querySelector('.account-link').textContent = 'Ir para Minha conta';
    passwordForm.hidden = true;
    showStatus('Senha atualizada. Use sua nova senha para entrar.');
  } catch (error) {
    if (invalidRecovery(error)) {
      requestNewLink(invalidLink, true);
      resendForm.elements.email.focus();
    }
    else if (error.code === 'same_password') showStatus('Escolha uma senha diferente da anterior.', true);
    else if (error.code === 'weak_password') showStatus('Escolha uma senha mais forte, usando uma combinação de letras, números e símbolos.', true);
    else showStatus('Não foi possível salvar a senha agora. Tente novamente.', true);
  } finally {
    fieldset.disabled = false;
  }
});

resendForm.addEventListener('submit', async event => {
  event.preventDefault();
  const email = new FormData(resendForm).get('email').trim();
  const fieldset = resendForm.querySelector('fieldset');
  if (fieldset.disabled) return;
  fieldset.disabled = true;
  showStatus('Enviando o link de recuperação…');
  try {
    await requestPasswordRecovery(email, recoveryUrl.href);
    resendForm.reset();
    resendForm.hidden = true;
    showStatus('Se existir uma conta para este e-mail, você receberá um novo link de recuperação.');
  } catch (error) {
    showStatus(passwordRecoverySendError(error), true);
  } finally {
    fieldset.disabled = false;
  }
});

void verifyLink();
