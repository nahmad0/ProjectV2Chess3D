// A continuous filtered noise bed. Smoothly retune the filters as the room
// changes, avoiding a second long-lived context or network dependency.
export function ambience(c:AudioContext){
 const length=c.sampleRate*9
 const buffer=c.createBuffer(2,length,c.sampleRate)
 const crackle=c.createBuffer(2,length,c.sampleRate)
 for(let channel=0;channel<2;channel++){
   const a=buffer.getChannelData(channel),b=crackle.getChannelData(channel)
   let pulse=0
   for(let i=0;i<length;i++){
     const noise=Math.random()*2-1
     const wave=2*Math.PI*i/length
     a[i]=noise*(.56+.25*Math.sin(2*wave+channel)+.15*Math.sin(5*wave))
     pulse=Math.random()<.00036?Math.random()**2:pulse*.989
     b[i]=noise*pulse
   }
 }
 function layer(data:AudioBuffer,type:BiquadFilterType){
   const source=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain()
   source.buffer=data;source.loop=true;filter.type=type
   gain.gain.value=0;source.connect(filter).connect(gain).connect(c.destination);source.start()
   return (hz:number,q:number,level:number)=>{
     filter.frequency.setTargetAtTime(hz,c.currentTime,.35)
     filter.Q.setTargetAtTime(q,c.currentTime,.35)
     gain.gain.setTargetAtTime(level,c.currentTime,.22)
   }
 }
 const wind=layer(buffer,'bandpass'),fire=layer(crackle,'lowpass')
 const rooms:Record<string,number[]>={
   Classic:[180,.7,.095,2900,.38],Royal:[310,2,.065,900,0],Wizard:[622,16,.32,3400,.12],
   Halloween:[164,6,.48,400,.22],Medieval:[245,1.8,.25,1450,.29],
   Glacier:[860,7,.21,5200,.04],Inferno:[115,1,.58,3500,.58]
 }
 return (theme:string,volume:number)=>{
   const [hz,q,warm,high,amount]=rooms[theme]??rooms.Classic
   wind(hz,q,warm*volume);fire(high,-2,amount*volume)
 }
}
