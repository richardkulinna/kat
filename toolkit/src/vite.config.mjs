import {defineConfig} from 'vite';
export default defineConfig({build:{lib:{entry:'shell.ts',name:'ToolkitShell',formats:['iife'],fileName:()=> 'shell.js'},minify:'esbuild',target:'es2022',outDir:'compiled'}});
