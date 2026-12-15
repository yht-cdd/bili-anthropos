import {build} from 'esbuild';
import fs from 'node:fs';
const media={};
for(const file of fs.readdirSync('assets')){
  if(!/\.(webp|bin)$/.test(file))continue;
  const data=fs.readFileSync('assets/'+file).toString('base64');
  media[file.split('.')[0]]=file.endsWith('.bin')?data:'data:image/webp;base64,'+data;
}
const {outputFiles}=await build({entryPoints:['src/viewer.js'],bundle:true,minify:true,legalComments:'inline',format:'iife',write:false,target:'es2021'});
const js='const MEDIA='+JSON.stringify(media)+';\n'+outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
const html=fs.readFileSync('index.html','utf8').replace('/*STYLE*/',()=>fs.readFileSync('style.css','utf8')).replace('/*SCRIPT*/',()=>js);
fs.mkdirSync('dist',{recursive:true});fs.writeFileSync('dist/Nanting.html',html);console.log('Self-contained HTML',Buffer.byteLength(html));
