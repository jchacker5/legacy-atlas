// One-file, offline handoff for this fixed set of dependency-free browser modules.
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

function read(file) {
  return readFileSync(new URL('./public/'+file, import.meta.url),'utf8');
}
export function buildPreview() {
  const script=['data.mjs','conflicts.mjs','review.mjs','local.mjs','study.mjs','app.mjs']
    .map(file => read(file).replace(/^import .*;$/gm,'').replace(/^export /gm,'')).join('\n');
  const img='data:image/svg+xml;base64,'+Buffer.from(read('atlas.svg')).toString('base64');
  const bundle='"use strict";\n(()=>{\n'+script+'\n})();';
  const hash=createHash('sha256').update(bundle.replace(/\r\n?/g,'\n')).digest('base64');
  const policy="default-src 'none'; base-uri 'none'; form-action 'none'; connect-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'sha256-"+hash+"'";
  return read('index.html')
    .replace('<head>', '<head><meta http-equiv="Content-Security-Policy" content="'+policy+'">')
    .replace('<link rel="stylesheet" href="/study.css">',()=>'<style>'+read('study.css')+'</style>')
    .replace('href="/" class="brand"', 'href="#archive" class="brand"')
    .replace('src="/atlas.svg"', 'src="'+img+'"')
    .replace('<link rel="stylesheet" href="/style.css">',()=>'<style>'+read('style.css')+'</style>')
    .replace('<script type="module" src="/app.mjs"></script>',()=>'<script>'+bundle+'</script>');
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  writeFileSync(new URL('./Legacy-Atlas-offline.html',import.meta.url),buildPreview());
}
