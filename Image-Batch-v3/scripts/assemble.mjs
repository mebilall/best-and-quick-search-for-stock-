import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs'
const src = f=>readFileSync(new URL('../src/'+f,import.meta.url),'utf8')
const combine = (...files)=>files.map(f=>src(f+'.js')).join('\n')
const assets = {
 '/':['text/html; charset=utf-8',src('index.html')],
 '/ui.css':['text/css',src('ui.css')],
 '/mark.svg':['image/svg+xml',src('mark.svg')],
 '/app.js':['application/javascript',combine('base','shared','open-images','restore','samples','controls','connection','output')]
}
const saved = JSON.parse(src('saved.json'))
assets['/saved.json']=['application/json',JSON.stringify(saved)]
const folder=new URL('../src/samples/',import.meta.url)
for(const file of readdirSync(folder).filter(f=>f.endsWith('.jpg'))){
 assets['/samples/'+file]=['image/jpeg',readFileSync(new URL(file,folder),'base64'),true]
}
mkdirSync(new URL('../worker/',import.meta.url),{recursive:true})
writeFileSync(new URL('../worker/index.js',import.meta.url), combine('shared','open-images','restore','catalog','server')+'\nconst assets='+JSON.stringify(assets)+';\n')
