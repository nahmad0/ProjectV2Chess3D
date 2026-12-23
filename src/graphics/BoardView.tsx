import {useEffect,useRef,useState} from 'react'
import type {Frame,Finish,Quality,table} from './table'
import type {BoardTheme} from '../types/chess'
import type {Square} from 'chess.js'

export type View=ReturnType<typeof table>
type Props={
 frame:Frame
 theme:string
 finish:Finish
 quality:Quality
 board:BoardTheme
 view:React.MutableRefObject<View|null>
 onSelect:(e:React.PointerEvent,square:Square)=>void
 onClick:(square:Square)=>void
 onFailed:()=>void
}
export function BoardView({frame,theme,finish,quality,board,view,onSelect,onClick,onFailed}:Props){
 const canvas=useRef<HTMLCanvasElement>(null)
 const latest=useRef(frame)
 const [ready,setReady]=useState(false)
 const orbit=useRef<{x:number,y:number}|null>(null)
 const down=useRef<{x:number,y:number,sq:Square}|null>(null)
 useEffect(()=>{
   latest.current=frame
   view.current?.update(frame)
 },[view,frame])
 useEffect(()=>{
   const el=canvas.current!
   let active=true
   setReady(false)
   const fail=(error:unknown)=>{
     if(!active)return
     console.warn('3D unavailable. Switching to flat board.',error)
     onFailed()
   }
   const wheel=(e:WheelEvent)=>{
     e.preventDefault();view.current?.camera(0,0,Math.sign(e.deltaY)*-.065)
   }
   el.addEventListener('webglcontextlost',fail)
   el.addEventListener('wheel',wheel,{passive:false})
   import('./table').then(({table})=>{
     if(!active)return
     view.current=table(el,theme,finish,quality,board)
     view.current.update(latest.current);setReady(true)
   }).catch(fail)
   return ()=>{
     active=false;view.current?.dispose();view.current=null
     el.removeEventListener('webglcontextlost',fail)
     el.removeEventListener('wheel',wheel)
   }
 },[view,theme,finish,quality,board])
 return <>
   <canvas ref={canvas} className="absolute inset-0 h-full w-full cursor-pointer touch-none" aria-label="3D chessboard. Shift-drag to orbit. Scroll to zoom."
    onPointerDown={e=>{
      down.current=null
      const sq=view.current?.pick(e.clientX,e.clientY)
      if(e.shiftKey||e.button===1||(!sq&&e.button===0)){
        orbit.current={x:e.clientX,y:e.clientY};e.currentTarget.setPointerCapture(e.pointerId)
      }else if(sq&&e.button===0){
        down.current={x:e.clientX,y:e.clientY,sq};onSelect(e,sq)
      }
    }}
    onPointerMove={e=>{
      const start=orbit.current
      if(start){
        view.current?.camera((start.x-e.clientX)*.009,(start.y-e.clientY)*.2)
        orbit.current={x:e.clientX,y:e.clientY}
      }
    }}
    onPointerUp={e=>{
      const start=down.current
      down.current=null;orbit.current=null
      if(start&&Math.hypot(start.x-e.clientX,start.y-e.clientY)<6)onClick(start.sq)
    }}
    onPointerCancel={()=>{orbit.current=null;down.current=null}}
   />
   {!ready&&<div role="status" className="absolute inset-0 grid place-content-center text-sm">Preparing table…</div>}
   <div style={{position:'absolute',right:0,bottom:1,zIndex:29,display:'flex',borderRadius:8,background:'#100f13ca',color:'#f4d9ab',fontSize:15}}>
    {([['↶','Rotate left',-.26,0],['−','Zoom out',0,-.1],['◎','Reset camera',0,0],['+','Zoom in',0,.1],['↷','Rotate right',.26,0]] as const).map(([icon,title,x,z])=>
      <button key={title} type="button" title={title} aria-label={title} style={{width:29,height:26,cursor:'pointer'}} onClick={()=>view.current?.camera(x,0,z,!x&&!z)}>{icon}</button>
    )}
   </div>
 </>
}

