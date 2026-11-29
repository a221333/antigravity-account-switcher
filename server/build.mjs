import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const entry = path.join(__dirname, 'ui-src', 'app.js');
const templatePath = path.join(__dirname, 'ui-src', 'template.html');
const outHtmlPath = path.join(__dirname, 'app.html');

const result = await esbuild.build({
  entryPoints: [entry],
  bundle: true,
  minify: true,
  format: 'iife',
  target: ['es2020'],
  write: false,
});

const jsCode = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const tpl = fs.readFileSync(templatePath, 'utf8');
// Use a replacer function so `$&` / `$'` / `` $` `` in minified JS are never expanded.
const finalHtml = tpl.replace('<!--INLINE_BUNDLE-->', () => `<script>${jsCode}</script>`);

fs.writeFileSync(outHtmlPath, finalHtml, 'utf8');
console.log(`Built ${outHtmlPath} (${Buffer.byteLength(finalHtml, 'utf8')} bytes)`);
