import {build} from 'esbuild';
import {mkdir,readFile} from 'node:fs/promises';
import {gzipSync} from 'node:zlib';

// Keep the single-file function small. Decode once per isolate, before serving requests.
const catalog=gzipSync(await readFile(new URL('../server/tutor-catalog.json',import.meta.url)),{level:9}).toString('base64');
const embeddedCatalog={
  name:'exercise-bank',
  setup(builder){
    builder.onLoad({filter:/tutor-catalog\.json$/},()=>({loader:'js',contents:`
      const bytes=Uint8Array.from(atob('${catalog}'),c=>c.charCodeAt(0));
      const stream=new Response(bytes).body.pipeThrough(new DecompressionStream('gzip'));
      export default await new Response(stream).json();
    `}));
  }
};
await mkdir(new URL('../supabase/functions/quick-endpoint/',import.meta.url),{recursive:true});
await build({entryPoints:[new URL('../server/tutor-edge.mjs',import.meta.url).pathname],
  outfile:new URL('../supabase/functions/quick-endpoint/index.ts',import.meta.url).pathname,
  plugins:[embeddedCatalog],bundle:true,platform:'neutral',format:'esm',target:'es2022',legalComments:'eof',
  banner:{js:'// @ts-nocheck\n// GENERATED: npm run build. Paste this whole file into Supabase quick-endpoint/index.ts.\n// Contains the public exercise bank; all private keys are read from runtime secrets.'}});
