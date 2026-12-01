export const URL = 'https://pxnvttqsgjnakeukttdr.supabase.co';
export const KEY = 'sb_publishable_v3EJ6JyxoqHS6Jk75oXhOQ_lFS7KYsJ';
const invalidSessionCodes = new Set(['session_not_found', 'user_not_found', 'refresh_token_not_found', 'refresh_token_already_used', 'bad_jwt']);
export function isInvalidAuthSession(status, code) {
  return status === 401 || invalidSessionCodes.has(code);
}
export async function request(path, {token, method = 'GET', body, timeout = 15000, allowNoContent = false} = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
  const response = await fetch(URL + path, {
    method,
    cache: 'no-store',
    signal: controller.signal,
    headers: {apikey: KEY, ...(token ? {Authorization: `Bearer ${token}`} : {}), ...(body !== undefined ? {'Content-Type': 'application/json'} : {})},
    ...(body !== undefined ? {body: JSON.stringify(body)} : {})
  });
  if (allowNoContent && response.status === 204) return null;
  const data = await response.json().catch(error => {if(error.name === 'AbortError')throw error;return null;});
  if (!response.ok) {
    const error = new Error(data?.code === '40001' ? 'A cópia mudou em outro aparelho. Atualize a cópia antes de salvar.' : data?.msg || data?.message || data?.error_description || 'Não foi possível conectar ao Supabase.');
    error.status = response.status;
    error.code = data?.error_code || data?.code;
    throw error;
  }
  if(data === null)throw Error('A conta enviou uma resposta inválida. Tente novamente; seus estudos locais foram mantidos.');
  return data;
  } catch(error) {
    if(error.name === 'AbortError')throw Error('A conexão demorou. Tente novamente; seus estudos locais foram mantidos.');
    throw error;
  } finally {clearTimeout(timer);}
}
export function saveBackup(token, snapshot, revision) {
  return request('/rest/v1/rpc/save_learner_backup', {token, method: 'POST', body: {p_snapshot: snapshot, p_revision: revision}});
}
export function requestPasswordRecovery(email, redirectTo) {
  const query = new URLSearchParams({redirect_to: redirectTo});
  return request('/auth/v1/recover?' + query, {method: 'POST', body: {email}});
}

export function passwordRecoverySendError(error) {
  if (error.code === 'over_email_send_rate_limit' || error.message === 'email rate limit exceeded') {
    return 'O serviço de e-mail atingiu o limite de envios. Nenhum novo link foi enviado. Tente novamente mais tarde.';
  }
  if (error.status === 429) return 'Um novo link ainda não pôde ser enviado. Aguarde um pouco antes de tentar novamente.';
  return 'Não foi possível enviar o link agora. Tente novamente.';
}
