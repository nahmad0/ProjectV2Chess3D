import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { Chess } from 'chess.js'
const dir=mkdtempSync(join(tmpdir(),'gambit-smoke-'))
const base='http://127.0.0.1:5378'
const server=spawn(process.execPath,['dist-server/server/index.js'],{env:{...process.env,PORT:'5378',ROOM_DB:join(dir,'db.sqlite'),ROOM_FILE:join(dir,'legacy.json')},stdio:['ignore','pipe','inherit']})
let b
try{
 await once(server.stdout,'data')
 for(const path of ['/healthz','/readyz','/chess/'])assert.equal((await fetch(base+path)).status,200)
 b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const p=await b.newPage({viewport:{width:1280,height:720}})
 p.setDefaultTimeout(18000)
 const errors=[]
 p.on('pageerror',err=>errors.push(err.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 await p.addInitScript(()=>{
   window.contexts=[];window.plays=[];window.notes=0
   const Original=window.AudioContext
   window.AudioContext=class extends Original{
     constructor(...args){super(...args);window.contexts.push(this)}
     createOscillator(){window.notes++;return super.createOscillator()}
   }
   const play=HTMLMediaElement.prototype.play
   HTMLMediaElement.prototype.play=async function(){
     await play.call(this);window.plays.push(this)
   }
 })
 await p.goto(base+'/chess/')
 await p.getByText('Pass & play',{exact:true}).click()
 await p.getByLabel('Camera',{exact:true}).selectOption('0')
 const square=async s=>{
   const box=await p.locator('[data-square='+s+']').boundingBox()
   await p.mouse.click(box.x+box.width/2,box.y+box.height/2)
 }
 const move=async s=>{await square(s.slice(0,2));await square(s.slice(2))}
 const expectMove=async san=>p.getByText(san,{exact:true}).first().waitFor()
 await move('e2e4');await expectMove('e4')
 await p.waitForFunction(()=>window.plays.length&&window.notes>0)
 await p.locator('[title="Mute sound"]').click()
 await p.waitForFunction(()=>window.contexts.every(c=>c.state==='closed')&&window.plays.every(a=>a.paused))
 const initial=await p.evaluate(()=>[window.notes,window.plays.length])
 await move('e7e5');await expectMove('e5')
 await p.waitForTimeout(1000)
 assert.deepEqual(await p.evaluate(()=>[window.notes,window.plays.length]),initial)
 console.log('Audio sample playback, soundtrack nodes and master mute passed',initial)
 await p.locator('[title="Unmute sound"]').click()
 await p.locator('[title="Focus mode"]').click()
 assert.equal(await p.locator('aside').isVisible(),false)
 await p.keyboard.press('Escape')
 await p.locator('[title="Toggle sidebar"]').click()
 await p.locator('[title="Customize scene"]').click()
 await p.getByRole('combobox',{name:'Pieces'}).selectOption('marble')
 await p.getByRole('combobox',{name:'Effects'}).selectOption('off')
 await p.locator('[title="Customize scene"]').click()
 await p.reload()
 await p.locator('[title="Customize scene"]').click()
 assert.equal(await p.getByRole('combobox',{name:'Pieces'}).inputValue(),'marble')
 assert.equal(await p.getByRole('combobox',{name:'Effects'}).inputValue(),'off')
 await p.locator('[title="Customize scene"]').click()
 await expectMove('e5')
 console.log('Settings, focus, navigation and local recovery passed')
 await p.locator('.study summary').first().click()
 const pgn='[Event "Smoke"]\n[Result "1-0"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bb5 1-0'
 const upload=text=>p.locator('input[type=file]').setInputFiles({name:'example.pgn',mimeType:'application/x-chess-pgn',buffer:Buffer.from(text)})
 await upload(pgn)
 await p.getByText(/Ply 5 · Bb5/).waitFor()
 await p.getByLabel('Review position').press('Home')
 await p.getByText(/Initial position/).first().waitFor()
 const download=p.waitForEvent('download')
 await p.getByText('Export PGN',{exact:true}).click()
 const game=new Chess()
 game.loadPgn(readFileSync(await (await download).path(),'utf8'))
 assert.equal(game.history().length,5);assert.equal(game.getHeaders().Result,'1-0')
 await upload('1. e4 e5 2. Kh8')
 await p.getByText(/Cannot import/).waitFor()
 console.log('PGN import, replay, export, invalid input passed')
 await p.locator('.study summary').first().click()
 await p.getByLabel('Gambits',{exact:true}).click()
 await p.getByPlaceholder(/Search gambit/).fill('Halloween')
 await p.locator('button').filter({hasText:/Halloween Gambit/}).last().click()
 await p.getByText('Practice It',{exact:true}).click()
 for(const s of ['e2e4','g1f3','b1c3','f3e5']){
   await move(s);await p.waitForTimeout(760)
 }
 await p.getByText(/Awesome!|Line complete/).first().waitFor()
 console.log('Halloween practice completed')
 assert.deepEqual(errors,[])
}finally{await b?.close();server.kill()}

