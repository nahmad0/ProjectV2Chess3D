import {useEffect,useRef} from 'react'
export function Scene({theme,low,motion}:{theme:string,low:boolean,motion:boolean}){
 const ref=useRef<HTMLCanvasElement>(null),dust=useRef<HTMLCanvasElement>(null)
 useEffect(()=>{
  let active=true,dispose:(()=>void)|undefined
  if(ref.current?.getContext('webgl2',{antialias:true})){
    import('./graphics/stage').then(({stage})=>{
      if(active&&ref.current)dispose=stage(ref.current,theme,low,!still)
    }).catch(error=>console.warn('Scene unavailable',error))
  }
  const el=dust.current!,c=el.getContext('2d')!
  const cold=theme==='Glacier',haunted=theme==='Halloween',hot=theme==='Inferno'
  const color=getComputedStyle(el).getPropertyValue('--a').trim()
  const rand=(n:number)=>Math.abs(Math.sin(n*325.4+7)*4096)%1
  const still=!motion||matchMedia('(prefers-reduced-motion: reduce)').matches
  function frame(){
   if(document.hidden)return
   const w=el.width,h=el.height,t=still?0:performance.now()/1000
   c.globalAlpha=1;c.clearRect(0,0,w,h)
   if(haunted||theme==='Wizard'){
     for(let i=0;i<5;i++){
       const x=w*(.5+.48*Math.sin(t*.11+i*1.26)),y=h*(.77+.15*Math.cos(t*.18+i))
       const mist=c.createRadialGradient(x,y,0,x,y,w*.35)
       mist.addColorStop(0,haunted?'#8099e222':'#be89fa22');mist.addColorStop(1,'transparent')
       c.fillStyle=mist;c.fillRect(0,0,w,h)
     }
   }
   if(haunted&&t%11>10.35){
     const fade=Math.exp(-7*(t%11-10.35))
     c.globalAlpha=fade
     c.fillStyle='#aaaaff70';c.fillRect(0,0,w,h)
     c.strokeStyle='#f3edff';c.lineWidth=2;c.beginPath()
     const base=rand(Math.floor(t/11)+53)*w
     c.moveTo(base,0)
     for(let i=1;i<13;i++)c.lineTo(base+i*7+rand(i)*41,h*i/25)
     c.stroke()
   }
   c.fillStyle=color
   for(let i=0;i<(cold?190:78);i++){
    const x=rand(i)*w+14*Math.sin(i+t*.55),y=((rand(i+88)*h+t*(cold?42:hot?-53:-9))%h+h)%h
    c.globalAlpha=.38+.27*Math.sin(t+i)
    c.beginPath();c.arc(x,y,rand(i+5)*2+.35,0,Math.PI*2);c.fill()
   }
  }
  const resize=()=>{el.width=innerWidth;el.height=innerHeight;frame()}
  resize();window.addEventListener('resize',resize)
  const timer=still?undefined:setInterval(frame,low?150:72)
  return ()=>{active=false;dispose?.();clearInterval(timer);window.removeEventListener('resize',resize)}
 },[theme,low,motion])
 return <>
   <canvas ref={ref} className="scenery" style={{filter:'brightness(.59) blur(1.4px)'}} aria-hidden="true"/>
   <canvas ref={dust} className="scenery" style={{background:'radial-gradient(ellipse at 50% 30%, transparent 12%, #0b081042 60%, #030208ad)'}} aria-hidden="true"/>
 </>
}
