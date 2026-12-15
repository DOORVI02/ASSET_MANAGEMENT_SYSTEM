import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const output = new URL('../previews/', import.meta.url);
const escapeHtml = (value) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

export async function writeDiagram(name, title, diagram) {
  await mkdir(output, { recursive: true });
  await writeFile(new URL(`${name}.mmd`, output), `${diagram}\n`);
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>
body{font-family:Arial,sans-serif;color:#172e46;background:white;margin:32px}
h1{font-size:26px}main{margin:32px auto;max-width:1600px;text-align:center}
main svg{max-width:100%;height:auto}button{padding:10px 18px;cursor:pointer}
#status{color:#526479}#status.error{color:#a32020}
@media print{button,#status{display:none}body{margin:8px}}
</style></head><body>
<h1>${escapeHtml(title)}</h1>
<button id="download" disabled>Download SVG</button><p id="status">Rendering diagram...</p>
<main id="diagram"></main>
<script src="../vendor/mermaid.min.js"></script>
<script type="application/json" id="source">${JSON.stringify(diagram).replaceAll('<', '\\u003c')}</script>
<script>
(async()=>{
  const status=document.getElementById('status');
  try {
    mermaid.initialize({startOnLoad:false,securityLevel:'strict',theme:'neutral',
      flowchart:{htmlLabels:false,curve:'linear'},themeVariables:{fontSize:'20px',fontFamily:'Arial'}});
    const source=JSON.parse(document.getElementById('source').textContent);
    const result=await mermaid.render('figure',source);
    document.getElementById('diagram').innerHTML=result.svg;
    const download=document.getElementById('download');
    download.disabled=false;
    download.onclick=()=>{
      const blob=new Blob([result.svg],{type:'image/svg+xml;charset=utf-8'});
      const url=URL.createObjectURL(blob),link=document.createElement('a');
      link.href=url;link.download='${name}.svg';link.click();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
    };
    status.textContent='Editable Mermaid diagram. Download SVG for a sharp presentation image.';
  } catch(error) {status.className='error';status.textContent='Rendering failed: '+error.message;}
})();
</script></body></html>`;
  const target = new URL(`${name}.html`, output);
  await writeFile(target, html);
  console.log(fileURLToPath(target));
}
