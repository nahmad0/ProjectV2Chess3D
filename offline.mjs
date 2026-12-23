import fs from 'node:fs'
import {build} from 'vite'
await build({base:'/chess/',build:{outDir:'.offline',rollupOptions:{output:{inlineDynamicImports:true}}}})
const dir='.offline/assets/'
function asset(prefix,ext){
 const file=fs.readdirSync(dir).find(x=>x.startsWith(prefix)&&x.endsWith(ext))
 return fs.readFileSync(dir+file,'utf8')
}
const worker=asset('botWorker-','.js')
const css=asset('index-','.css')
const js=asset('index-','.js').replace(/new URL\("[^"]*botWorker[^"]*",import.meta.url\),\{type:"module"\}/,()=> 'URL.createObjectURL(new Blob(['+JSON.stringify(worker)+'],{type:"text/javascript"}))')
if(!js.includes('URL.createObjectURL(new Blob(['))throw Error('Worker embedding failed')
fs.writeFileSync('Play-Offline.html','<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Gambit Chess II · Offline</title><style>'+css+'</style><body><div id="root"></div><script type="module">'+js.replaceAll('</script','<\\/script')+'</script></body></html>')


