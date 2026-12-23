// Inline the recordings in the offline build too. Keep one active voice and one
// transient per channel to avoid stacking samples after fast premoves.
const tracks=import.meta.glob<string>('./clips/*.ogg',{eager:true,query:'?inline',import:'default'})
export type Channel='wood'|'accent'|'impact'|'voice'
const playing=new Map<Channel,HTMLAudioElement>()
export function silence(channel:Channel){
 const old=playing.get(channel)
 if(old){playing.delete(channel);old.pause()}
}
export function sample(channel:Channel,name:string,volume:number,rate=1,done?:()=>void){
 const url=tracks['./clips/'+name+'.ogg']
 if(!url||!volume||typeof Audio==='undefined')return false
 const clip=new Audio(url)
 if(!clip.canPlayType('audio/ogg; codecs="vorbis"'))return false
 silence(channel)
 playing.set(channel,clip)
 clip.volume=Math.min(1,volume)
 clip.playbackRate=rate
 clip.preservesPitch=false
 const finish=()=>{
   if(playing.get(channel)!==clip)return
   playing.delete(channel)
   done?.()
 }
 clip.onended=finish
 clip.onerror=finish
 void clip.play().catch(finish)
 return true
}
