import {build} from 'esbuild';
import fs from 'node:fs';
const media={};
for(const file of fs.readdirSync('assets')){
  if(!/\.(webp|bin)$/.test(file))continue;
  const data=fs.readFileSync('assets/'+file).toString('base64');
  media[file.split('.')[0]]=file.endsWith('.bin')?data:'data:image/webp;base64,'+data;
}
const {outputFiles}=await build({entryPoints:['src/viewer.js'],bundle:true,minify:true,legalComments:'inline',format:'iife',write:false,target:'es2021'});
const license=['three','lucide'].map(id=>fs.readFileSync('node_modules/'+id+'/LICENSE','utf8')).join('\n')+fs.readFileSync('assets/OFL.txt','utf8');
const fonts='@font-face{font-family:Nanting;src:url(data:font/ttf;base64,'+fs.readFileSync('assets/cjk.ttf').toString('base64')+') format("truetype");font-weight:100 900;unicode-range:U+4E00-9FFF}';
const js='/*!\n'+license+'\n*/\nconst MEDIA='+JSON.stringify(media)+';\n'+outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
const html=fs.readFileSync('index.html','utf8').replace('/*STYLE*/',()=>fonts+fs.readFileSync('style.css','utf8')).replace('/*SCRIPT*/',()=>js);
fs.mkdirSync('dist',{recursive:true});fs.writeFileSync('dist/Nanting.html',html);console.log('Self-contained HTML',Buffer.byteLength(html));
