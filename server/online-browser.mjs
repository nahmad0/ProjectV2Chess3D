import {chromium} from 'playwright';
import {createServer} from 'vite';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtempSync, mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {setTimeout as pause} from 'node:timers/promises';
import assert from 'node:assert/strict';

const dir = mkdtempSync(join(tmpdir(), 'gambit-web-'));
const output = process.env.SHOTS || 'online-evidence';
mkdirSync(output, {recursive:true});
const backend = 49721;
const production=process.argv.includes('--production');
const frontend = production?backend:49722;
const url = 'http://127.0.0.1:'+frontend+'/chess/';
const ws = 'ws://127.0.0.1:'+backend;
let child, vite, white, black;
const errors = [];
async function start() {
  child=spawn(process.execPath,['dist-server/server/index.js'],{
    env:{...process.env, PORT:String(backend),ROOM_FILE:join(dir,'legacy.json'), ROOM_DB:join(dir,'rooms.sqlite')},
    windowsHide:true, stdio:['ignore','pipe','inherit']
  });
  await Promise.race([once(child.stdout,'data'), once(child,'exit').then(()=>{throw Error('server exited')})]);
}
async function stop(){
  if(child?.exitCode===null && !child.killed) {
    const done=once(child,'exit');
    child.kill('SIGKILL');
    await done;
  }
}
async function profile(name) {
  const ctx=await chromium.launchPersistentContext(join(dir,name),{
    channel:process.env.CHROME_CHANNEL||'chrome',headless:true,viewport:{width:1366,height:850}
  });
  ctx.setDefaultTimeout(8000);
  await ctx.addInitScript(()=> localStorage.setItem('v2:arena',JSON.stringify({angle:0,music:false})));
  const p=ctx.pages()[0];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='error')console.log(name,m.text().slice(0,200))});
  return p;
}
const button=(p,name)=>p.getByRole('button',{name,exact:true});
const move=async(p,...squares)=>{for(const sq of squares) {
  const target = p.locator('[data-square="'+sq+'"]');
  await target.scrollIntoViewIfNeeded();
  const box = await target.boundingBox();
  await p.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
}};
const seen=(p,san)=>p.getByText(san,{exact:true}).first().waitFor();
try {
  await start();
  if(!production)vite=await createServer({cacheDir:join(dir,'cache'),server:{host:'127.0.0.1',port:frontend,strictPort:true,hmr:false,proxy:{'/chess/ws':{target:ws,ws:true}}}});
  await vite?.listen();
  white=await profile('White');
  await white.goto(url);
  await button(white,'Online room').click();
  await white.getByPlaceholder('Your name...').fill('Jules');
  await button(white,'♔ White').click();
  await white.getByRole('button',{name:/List in Public Lobby/}).click();
  await pause(350);
  await white.screenshot({path:join(output,'lobby.png')});
  await button(white,'Create Room & Wait for Opponent').click();
  await seen(white,'Waiting for opponent…');
  const code=await white.evaluate(()=>JSON.parse(localStorage.getItem('v2:room')));
  assert.match(code,/^[A-F0-9]{32}$/);
  black=await profile('Black');
  await black.goto(url+'?room='+code);
  await black.getByPlaceholder('Your name...').fill('Remi');
  await button(black,'Join').click();
  await seen(white,'Remi');
  await seen(black,'Jules');
  await white.locator('.study summary').nth(1).click();
  await seen(white,'Analysis is disabled during online play.');
  await white.locator('.study summary').nth(1).click();
  await move(white,'e2','e4');
  await seen(black,'e4');
  await move(white,'g1','f3');
  await white.locator('.queue').waitFor();
  await white.keyboard.press('Escape');
  await white.locator('.queue').waitFor({state:'hidden'});
  await move(white,'g1','f3');
  await white.locator('.queue').waitFor();
  await move(black,'e7','e5');
  await seen(black,'Nf3');
  console.log('PASS two players, private invitation, moves and premove cancellation/execution');
  await white.getByTitle('Offer Draw').click();
  await seen(black,'Opponent offered a draw');
  await white.context().close();
  white=await profile('White');
  await white.goto(url);
  await white.getByText(/Resume online/).first().click();
  await seen(white,'Nf3');
  await seen(white,'Sent…');
  console.log('PASS persistent profile after full browser restart');
  await stop();
  await pause(350);
  await start();
  await white.locator('.lucide-wifi').first().waitFor();
  await seen(black,'Opponent offered a draw');
  await black.screenshot({path:join(output,'restored.png')});
  await move(black,'b8','c6');
  await seen(white,'Nc6');
  await move(black,'b7','a6');
  await black.locator('.queue').waitFor();
  await move(white,'f1','b5');
  await seen(black,'Bb5');
  await black.locator('.queue').waitFor({state:'hidden'});
  await move(black,'a7','a6');
  await seen(white,'a6');
  console.log('PASS illegal premove discarded, analysis locked');
  assert.deepEqual(errors,[]);
  console.log('PASS server restart, restored draw offer, move history and seats');
} catch(e){
  for(const p of [white,black]) if(p && !p.isClosed()){
    console.log((await p.locator('body').innerText()).slice(0,900));
    await p.screenshot({path:join(output,p===white?'white-error.png':'black-error.png')});
  }
  console.error(errors);
  throw e;
} finally {
  await white?.context().close();
  await black?.context().close();
  await vite?.close();
  await stop();
}


