import {mkdir,copyFile,cp,rm} from 'node:fs/promises';
await import('./build-tutor-catalog.mjs');
await import('./build-tutor-edge.mjs');
await import('./build-essay-edge.mjs');
await rm(new URL('../dist/routine-steps.js',import.meta.url),{force:true});
// Only ship browser assets. Functions are built by Cloudflare from /functions.
await mkdir(new URL('../dist/',import.meta.url),{recursive:true});
for(const file of ['index.html','beta.css','splash.css','splash.js','theme.js','island-life.js','island-avatar.js','avatar-figure.js','reward-look.js','reward-motion.js','rewards-ui.js','rewards.css','mission-rewards.js','mission-rewards-admin.js','mission-rewards.css','island-life.css','brand.css','brand.js','home.css','home-dashboard.js','mobile.css','mobile.js','adaptive.js','journey-engine.mjs','journey-ui.js','stellar-map.js','journey.css','study-content.js','imported-questions.js','study-ui.js','study-focus.js','study-focus.css','account.js','community-navigation.js','auth-callback.mjs','pedagogy-api.mjs','pedagogy-ui.js','school-continuity.js','pedagogy.css','profile.css','routine.css','essay.css','essay-catalog.mjs','essay-ui.js','cloud-api.mjs','progress-sync.mjs','social.js','social-art.js','avatar-catalog.mjs','avatar-studio.js','social.css','accessibility.css','tutor-bootstrap.js','tutor.css','tutor-ui.js','tutor-context.mjs','_routes.json']) {

 await copyFile(new URL('../'+file,import.meta.url),new URL('../dist/'+file,import.meta.url));
}
await rm(new URL('../dist/assets/',import.meta.url),{recursive:true,force:true});
await cp(new URL('../redefinir-senha/',import.meta.url),new URL('../dist/redefinir-senha/',import.meta.url),{recursive:true});
await cp(new URL('../assets/',import.meta.url),new URL('../dist/assets/',import.meta.url),{recursive:true,filter:source=>!(/\.(png|ttf)$/.test(source))});
await mkdir(new URL('../dist/assets/katex/',import.meta.url),{recursive:true});
for(const file of ['katex.min.js','katex.min.css'])await copyFile(new URL('../node_modules/katex/dist/'+file,import.meta.url),new URL('../dist/assets/katex/'+file,import.meta.url));
await copyFile(new URL('../node_modules/katex/LICENSE',import.meta.url),new URL('../dist/assets/katex/LICENSE',import.meta.url));
await cp(new URL('../node_modules/katex/dist/fonts/',import.meta.url),new URL('../dist/assets/katex/fonts/',import.meta.url),{recursive:true});
console.log('Site estático preparado em dist/. A API permanece em functions/.');
