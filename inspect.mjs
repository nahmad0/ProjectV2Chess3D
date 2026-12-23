import {chromium} from 'playwright'
import {spawn} from 'node:child_process'
import {mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const dir=process.argv.includes('file')?'.qa/offline/':'screenshots/'
mkdirSync(dir,{recursive:true})
const server=spawn(process.execPath,['dist-server/server/index.js'],{env:{...process.env,PORT:'5284',ROOM_DB:resolve('.qa/'+Date.now()+'.sqlite'),ROOM_FILE:resolve('.qa/empty.json')},stdio:'inherit'})
let b
try{
 b=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']})
 const p=await b.newPage({viewport:{width:1366,height:768}})
 p.setDefaultTimeout(22000)
 p.on('pageerror',err=>console.error(err))
 p.on('console',m=>{if(m.type()==='error')console.error(m.text())})
 const wait=n=>p.waitForTimeout(n),click=s=>p.locator(s).first().click(),shot=async(name,n=650)=>{await wait(n);await p.screenshot({path:dir+name+'.png'});console.log(name)}
 const url='http://127.0.0.1:5284/chess/'
 await p.goto(process.argv.includes('file')?pathToFileURL(resolve('Play-Offline.html')).href:url)
 await p.locator('[data-arena] canvas[aria-label]').waitFor()
 await p.locator('text=Preparing table…').waitFor({state:'hidden'})
 await shot('menu',1300)
 await click('.home button')
 await shot('classic',1000)
 if(await p.locator('canvas[data-pieces="32"]').count()!==1)throw Error('Expected 32 pieces')
 console.log((await p.locator('body').innerText()).slice(0,450))
 if(process.argv.includes('file')){
 await p.getByLabel('Camera',{exact:true}).selectOption('0')
 for(const sq of ['e2','e4']){const box=await p.locator('[data-square='+sq+']').boundingBox();await p.mouse.click(box.x+box.width/2,box.y+box.height/2)}
 await p.getByText('White to move',{exact:false}).first().waitFor({timeout:15000})
 console.log('offline bot', (await p.locator('body').innerText()).slice(-200))
 await shot('offline')
 }else if(process.argv.includes('quick'))process.exitCode=0
 else{
 const choose=(label,value)=>p.getByLabel(label,{exact:true}).selectOption(value)
 await click('[title="Rotate left"]');await click('[title="Zoom in"]');await shot('camera',1100)
 await click('[title="Reset camera"]')
 for(const t of ['Wizard','Halloween','Medieval','Inferno','Glacier','Royal','Classic']){
 await choose('Environment',t);await shot(t,1200)}
 await p.setViewportSize({width:390,height:844});await shot('mobile',1100)
 await p.setViewportSize({width:1366,height:768})
 await click('[title="Online"]');await shot('lobby')
 await p.reload();await click('.home button')
 await click('[title="Local 2P"]');await wait(1000)
 const board=p.locator('[data-arena] canvas[aria-label]')
 async function point(s){
 const box=await board.boundingBox()
 return [box.x+box.width*(.5+(s.charCodeAt(0)-100.5)/9.2),box.y+box.height*(.5+((4.5-Number(s[1]))*.848+.1)/8.8)]
 }
 async function move(a,z,drag=false){
 const [x,y]=await point(a),[u,v]=await point(z)
 if(drag){await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(u,v,{steps:6});await p.mouse.up()}
 else{await p.mouse.click(x,y);await wait(150);await p.mouse.click(u,v)}
 await wait(600)
 }
 await move('e2','e4');await move('e7','e5',true)
 await shot('moves');console.log((await p.locator('body').innerText()).slice(0,340))
 await click('.study summary:last-of-type >> nth=1').catch(()=>{})
 await shot('analysis')
 await p.locator('.study summary').nth(1).click()
 await move('g1','f3');await move('b8','c6')
 await move('f1','c4');await move('c6','b4')
 await move('a2','a3');await move('a7','a6')
 await move('a3','b4')
 await shot('knockout',40)
 console.log('material',await p.locator('.study summary').nth(1).innerText())
 await wait(1250)
 await choose('Environment','Halloween');await click('[title="Gambits"]')
 await p.getByPlaceholder(/Search gambit/).fill('Halloween')
 await p.locator('button').filter({hasText:/Halloween Gambit/}).last().click()
 await p.locator('.count').filter({hasText:'Three'}).waitFor();await shot('countdown',275)
 await p.locator('.cutscene-title-slam').filter({hasText:/Halloween/i}).waitFor()
 await shot('cinematic',780)
 await p.getByText('Practice It',{exact:true}).click()
 await wait(1000)
 await move('e2','e4')
 await shot('practice',800)
 console.log('practice',await p.locator('canvas[data-pieces]').getAttribute('data-pieces'))
 await p.reload()
 await wait(1200)
 console.log('persisted',await p.getByLabel('Environment',{exact:true}).inputValue())
 await shot('resume')
 }
}finally{await b?.close();server.kill()}

