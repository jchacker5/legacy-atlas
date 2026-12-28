// One-file, offline handoff for this fixed set of dependency-free browser modules.
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

function read(file) {
  return readFileSync(new URL('./public/'+file, import.meta.url),'utf8');
}
export function buildPreview() {
  const script=['data.mjs','conflicts.mjs','review.mjs','app.mjs']
    .map(file => read(file).replace(/^import .*;$/gm,'').replace(/^export /gm,'')).join('\n');
  const img='data:image/svg+xml;base64,'+Buffer.from(read('atlas.svg')).toString('base64');
  return read('index.html')
    .replace('href="/" class="brand"', 'href="#archive" class="brand"')
    .replace('src="/atlas.svg"', 'src="'+img+'"')
    .replace('<link rel="stylesheet" href="/style.css">',()=>'<style>'+read('style.css')+'</style>')
    .replace('<script type="module" src="/app.mjs"></script>',()=>'<script>"use strict";\n(()=>{\n'+script+'\n})();</script>');
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  writeFileSync(new URL('./Legacy-Atlas-offline.html',import.meta.url),buildPreview());
}
