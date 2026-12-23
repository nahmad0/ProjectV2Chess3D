import {chromium} from 'playwright'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
try{
 const p=await b.newPage({viewport:{width:1280,height:800}})
 const errors=[]
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,260))})
 p.on('pageerror',err=>errors.push(err.message))
 await p.addInitScript(()=>{
   window.soundClips=[]
   const play=HTMLMediaElement.prototype.play
   HTMLMediaElement.prototype.play=async function(){
     await play.call(this)
     this.addEventListener('loadedmetadata',()=>window.soundClips.push(this.duration),{once:true})
     if(this.readyState>=1)window.soundClips.push(this.duration)
   }
 })
 await p.goto(pathToFileURL(resolve('Play-Offline.html')).href)
 await p.getByText('Pass & play',{exact:true}).click()
 const customize=()=>p.getByTitle('Customize scene').click()
 const select=(name,value)=>p.getByRole('combobox',{name,exact:true}).selectOption(value)
 mkdirSync('screenshots',{recursive:true})
 for(const [pieces,board] of [['metal','slate'],['glass','ice'],['wood','green'],['marble','wood'],['ivory','wood']]){
   await customize()
   await select('Pieces',pieces);await select('Board',board)
   await customize()
   await p.locator('canvas[data-pieces="32"]').waitFor()
   await p.waitForTimeout(850)
   await p.screenshot({path:'screenshots/finish-'+pieces+'.png'})
   console.log(pieces,board)
 }
 await p.setViewportSize({width:820,height:1050})
 await p.screenshot({path:'screenshots/tablet.png'})
 await p.setViewportSize({width:1366,height:768})
 await select('Environment','Halloween')
 await p.getByTitle('Gambits',{exact:true}).click()
 await p.getByPlaceholder(/Search gambit/).fill('Halloween')
 await p.locator('button').filter({hasText:/Halloween Gambit/}).last().click()
 await p.locator('.count').filter({hasText:'Three'}).waitFor()
 await p.waitForTimeout(275)
 await p.screenshot({path:'screenshots/countdown.png'})
 await p.locator('.cutscene-title-slam').filter({hasText:/Halloween/i}).waitFor()
 const countdown=await p.evaluate(()=>window.soundClips.filter(n=>n>.9&&n<1.1))
 console.log('Loaded countdown samples',countdown)
 assert.ok(countdown.length>=4)
 assert.deepEqual(errors,[])
}finally{await b.close()}
