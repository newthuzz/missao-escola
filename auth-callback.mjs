function authFragment(url) {
 const fragment=url.hash.slice(1).replace(/^social[?&]/,'');
 return new URLSearchParams(fragment);
}

export function passwordRecoveryPage(appUrl) {
 return new URL('./redefinir-senha/',appUrl);
}

function recoveryParams(url) {
 const hash=authFragment(url);
 if(hash.get('type')==='recovery')return hash;
 if(url.searchParams.get('type')==='recovery')return url.searchParams;
 return null;
}

export function readPasswordRecovery(url) {
 const params=recoveryParams(new URL(url));
 if(!params||params.has('error')||params.has('error_code')||params.has('error_description'))return null;
 const tokenHash=params.get('token_hash');
 if(tokenHash)return {tokenHash};
 const accessToken=params.get('access_token');
 return accessToken?{accessToken}:null;
}

// Handles older emails and the Site URL fallback when Supabase redirects to the app.
export function passwordRecoveryRedirect(url) {
 const appUrl=new URL(url);
 if(!['http:','https:'].includes(appUrl.protocol)||!recoveryParams(appUrl))return null;
 const target=passwordRecoveryPage(appUrl);
 const credentials=readPasswordRecovery(url);
 const fragment=new URLSearchParams({type:'recovery'});
 if(credentials?.tokenHash)fragment.set('token_hash',credentials.tokenHash);
 if(credentials?.accessToken)fragment.set('access_token',credentials.accessToken);
 target.hash=fragment.toString();
 return target;
}

// Account callbacks are scrubbed from the URL and remotely verified by account.js.
export function readAuthCallback(url){
 const parsed=new URL(url),hash=authFragment(parsed);
 if(recoveryParams(parsed))return null;
 if(hash.get('error_code')==='otp_expired'||parsed.searchParams.get('error_code')==='otp_expired'){
  return {error:'Este link expirou ou já foi usado. Para redefinir a senha, use “Esqueci minha senha” e solicite outro.'};
 }
 if(!hash.has('access_token')&&!hash.has('error_description'))return null;
 if(hash.has('error_description'))return {error:'Este link não pôde ser utilizado. Solicite outro link de acesso ou recuperação.'};
 const access_token=hash.get('access_token'),refresh_token=hash.get('refresh_token');
 if(!access_token||!refresh_token)return {error:'Link de acesso incompleto. Solicite um novo link.'};
 return {session:{access_token,refresh_token,expires_at:Date.now()/1000+Math.min(86400,Math.max(60,Number(hash.get('expires_in'))||3600)),user:null}};
}
