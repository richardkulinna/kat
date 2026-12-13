import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
await build({
  absWorkingDir:fileURLToPath(new URL('.',import.meta.url)),
  entryPoints:['index.ts'],bundle:true,format:'iife',globalName:'ToolkitEditors82',
  target:'es2022',minify:true,outfile:'embedded.js'
});
