import {readFile,writeFile,access} from 'node:fs/promises';
for(const f of ['index.html','app.js','style.css','experience.js','story-data.js','social-preview.png'])await access(new URL('./public/'+f,import.meta.url));
const html=await readFile(new URL('./public/index.html',import.meta.url),'utf8');
await writeFile(new URL('./lib/shell.js',import.meta.url),'export const shell = '+JSON.stringify(html)+';\n');
console.log('Static frontend and share page shell ready');
