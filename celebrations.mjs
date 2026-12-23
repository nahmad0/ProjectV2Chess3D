import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import {Chess} from 'chess.js'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',args:['--disable-webgl']})
try{
 for(const [line,title] of [
   ['e4 Nc6 d4 Nxd4 Qxd4','DOMINATING'],
   ['e4 Nc6 d4 Nb4 a3 a6 axb4','K.O.!'],
   ['e4 a5 d4 Ra6 Bxa6','UNSTOPPABLE'],
   ['e4 d5 Nc3 Qd6 Nb5 Qg3 hxg3','ANNIHILATION'],
   ['f3 e5 g4 Qh4#','CHECKMATE']
 ]){
   const p=await b.newPage()
   p.setDefaultTimeout(8000)
   const errors=[]
   p.on('pageerror',err=>errors.push(err.message))
   const g=new Chess(),moves=line.split(' '),san=moves.pop()
   for(const m of moves)g.move(m)
   const last=g.move(san)
   // Resume an ordinary local game one move before each event.
   await p.addInitScript(moves=>{
     localStorage.setItem('v2:game',JSON.stringify({mode:'local',moves,playerColor:'w',botDifficulty:'casual',botLovesGambits:true,timeControl:{label:'Untimed',initialSeconds:0,incrementSeconds:0},clock:{w:0,b:0,active:null,enabled:false}}))
   },moves)
   await p.goto(pathToFileURL(resolve('Play-Offline.html')).href)
   await p.getByText(/WebGL unavailable/).waitFor()
   assert.equal(await p.locator('[data-square]').count(),64)
   for(const sq of [last.from,last.to]){
     const box=await p.locator('[data-square='+sq+']').boundingBox()
     await p.mouse.click(box.x+box.width/2,box.y+box.height/2)
   }
   await p.getByText(title,{exact:true}).first().waitFor()
   if(title!=='CHECKMATE'){
     assert.equal(g.isGameOver(),false)
     await p.getByText(/Black to move/).first().waitFor()
   }
   assert.deepEqual(errors,[])
   console.log('PASS',title,line)
   await p.close()
 }
}finally{await b.close()}
