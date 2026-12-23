import {ambience} from './audio/ambience'
let room:ReturnType<typeof ambience>|undefined,scene='Classic',air=.25
let ctx:AudioContext|undefined
let music:GainNode|undefined,level=.6,muted=false,ducked=false
function refresh(){
 room?.(scene,air*(ducked?.3:1))
 if(music&&ctx)music.gain.setTargetAtTime(level*(ducked?.24:1),ctx.currentTime,.12)
}
export function duck(value:boolean){ducked=value;refresh()}
export function mix(enabled:boolean,gain:number,theme:string,ambient:number){
 scene=theme;air=ambient;level=gain;muted=!enabled
 if(muted&&ctx){void ctx.close();ctx=undefined;music=undefined;room=undefined}
 refresh()
}
export function unlock(){
 if(muted||!window.AudioContext)return
 ctx??=new AudioContext()
 if(!music){room=ambience(ctx);music=ctx.createGain();music.connect(ctx.destination);refresh()}
 if(ctx.state==='suspended')void ctx.resume()
}
export function heartbeat(volume:number){
 const c=ctx
 if(!c||muted||!volume)return
 for(const offset of [0,.19]){
   const o=c.createOscillator(),gain=c.createGain(),now=c.currentTime+offset
   o.frequency.setValueAtTime(offset?83:96,now)
   o.frequency.exponentialRampToValueAtTime(34,now+.16)
   gain.gain.setValueAtTime(.00001,now)
   gain.gain.linearRampToValueAtTime(volume*(offset?.26:.45),now+.017)
   gain.gain.exponentialRampToValueAtTime(.00001,now+.17)
   o.connect(gain).connect(c.destination);o.start(now);o.stop(now+.18)
 }
}
export function beat(theme:string,vol:number,i:number,impact=false,tactical=false){
 const c=ctx
 if(muted||!c||!vol||c.state!=='running')return
 const freq:Record<string,number>={Classic:110,Wizard:147,Halloween:82,Glacier:165,Royal:131,Inferno:73,Medieval:98}
 const root=freq[theme]||110
 function note(f:number,t:number,d:number,g:number,w:OscillatorType='sine',end=f){
  const o=c!.createOscillator(),a=c!.createGain(),at=c!.currentTime+t
  o.type=w;o.frequency.setValueAtTime(f,at);o.frequency.exponentialRampToValueAtTime(end,at+d)
  a.gain.setValueAtTime(.00001,at);a.gain.exponentialRampToValueAtTime(g*vol,at+.014);a.gain.exponentialRampToValueAtTime(.00001,at+d)
  o.connect(a).connect(impact?c!.destination:music!);o.start(at);o.stop(at+d+.02)
 }
 if(impact){
  if(theme==='Halloween'){
   const len=Math.floor(c.sampleRate*1.6)
   const noise=c.createBuffer(1,len,c.sampleRate)
   const samples=noise.getChannelData(0)
   let rumble=0
   for(let n=0;n<len;n++){
     rumble=rumble*.975+.025*(Math.random()*2-1)
     samples[n]=rumble*(1-n/len)**2
   }
   const src=c.createBufferSource(),gain=c.createGain()
   src.buffer=noise;gain.gain.value=vol*1.5
   src.connect(gain).connect(c.destination);src.start(c.currentTime+.36)
  }
  note(122,0,.26,.28,'sine',39);note(115,.18,.25,.23,'sine',45)
  note(root,.12,.38,.09,'triangle',root*4)
  note(165,.49,1.3,.5,'sine',28);note(root*1.5,.49,1.8,.17,'triangle')
  for(let j=0;j<7;j++)note(root*(3+j),.5+j*.029,.38,.04)
 }else{
  const dark=['Inferno','Halloween'].includes(theme)
  const f=root*2**((dark?[0,0,1,7,0,6,3,1]:[0,7,12,15,10,7,3,7])[i%8]/12)
  note(f*2,0,1.65,.066,dark?'triangle':'sine');note(f*3,.04,.92,.025)
  if(i%4===0){note(root/2,0,3,.12);note(root*.75,0,2,.053,'triangle')}
  if(tactical||dark||theme==='Medieval')note(104,.08,.36,.14,'sine',38)
 }
}

