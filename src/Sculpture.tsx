import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import type {PieceSymbol} from 'chess.js'

// Profiles inherited from V2, now revolved in world space.
type Ring=[number,number,number?,number?]
const foot:Ring[]=[[0,0],[0,34],[2,38],[5,39],[8,37],[10,33],[12,35],[15,34],[20,28],[22,22],[24,21],[26,23],[28,21]]
const forms:Record<PieceSymbol,Ring[]>={
 p:[[34,16],[40,14],[44,14],[45,20],[48,21],[51,13],[53,11]],
 r:[[32,22],[55,21],[57,24],[60,24],[63,29],[66,30],[72,30],[72,19],[68,18],[68,0]],
 b:[[33,17],[46,13],[56,12],[58,20],[60,24],[63,22],[65,15],[67,19],[69,15],[72,12],[76,17],[82,19],[88,18],[95,13],[104,3],[105,0]],
 n:[[30,26],[34,28],[37,24],[42,22,5,.83],[54,20,9,.81],[68,17,11,.78],[80,15,5,.78],[92,13,-3,.74],[96,0,-3]],
 q:[[33,18],[48,14],[66,11],[69,17],[71,24],[74,24],[76,16],[79,19],[82,13],[86,14],[97,21],[101,23],[103,17],[106,13],[109,0]],
 k:[[36,17],[57,13],[70,13],[72,20],[74,25],[77,24],[79,17],[81,20],[84,14],[87,17],[97,22],[100,23],[103,21],[106,10],[108,0]]
}
export function sculpture(type:PieceSymbol,detail:number,armored=false) {
 const body:T.BufferGeometry[]=[], trim:T.BufferGeometry[]=[]
 function part(g:T.BufferGeometry,x=0,y=0,z=0,gold=false){
   const mesh=g.index?g.toNonIndexed():g
   mesh.deleteAttribute('uv')
   ;(gold?trim:body).push(mesh.translate(x,y,z))
 }
 function lathe(profile: Ring[],gold=false){
   part(new T.LatheGeometry(profile.map(([y,r])=>new T.Vector2(r,y)),detail),0,0,0,gold)
 }
 function oval(x:number,y:number,z:number,w:number,h=w,d=w,gold=false,angle=0){
   part(new T.SphereGeometry(1,detail/2,detail/3|0).scale(w,h,d).rotateZ(angle),x,y,z,gold)
 }
 function band(y:number,r:number,w:number){
   part(new T.TorusGeometry(r,w,6,detail).rotateX(Math.PI/2),0,y,0,true)
 }
 lathe([...foot,...(type==='n'?forms.n.slice(0,3):forms[type])])
 band(12,34,1.5)
 band(26,22,1.15)
 if(armored)band(19,28,2)
 if(type==='p')oval(0,67,0,18)
 if(type==='k'){
   part(new RoundedBoxGeometry(9,31,8,2,2),0,119,0,true)
   part(new RoundedBoxGeometry(29,8,8,2,2),0,122,0,true)
   band(78,23,1.4)
 }
 if(type==='b'){
   oval(0,106,0,5,6,5,true)
   part(new T.TorusGeometry(17.6,1.8,6,32).rotateX(Math.PI/2).rotateZ(-.59),0,86,0,true)
 }
 if(type==='r'){
   for(let i=0;i<6;i++){
     const a=i*Math.PI/3
     part(new RoundedBoxGeometry(16,14,11,1,1.4).rotateY(a),24*Math.sin(a),77,24*Math.cos(a))
   }
   band(62,27,1.5)
 }
 if(type==='q'){
   for(let i=0;i<9;i++){
     const a=i*2*Math.PI/9
     oval(20*Math.sin(a),105,20*Math.cos(a),3.6,5,3.6,true)
   }
   oval(0,112,0,7)
   band(74,23,1.4)
 }
 if(type==='n'){
   // Swept neck, jaw, tapering muzzle and paired ears with a fluted mane.
   const neck=new T.Shape()
   neck.moveTo(-22,36)
   neck.bezierCurveTo(-22,49,4,62,-9,76)
   neck.lineTo(-20,93)
   neck.bezierCurveTo(10,105,27,72,23,36)
   neck.closePath()
   part(new T.ExtrudeGeometry(neck,{depth:17,bevelThickness:5,bevelSize:3,bevelSegments:4}),0,0,-8.5)
   oval(-11,84,0,17,16,14)
   oval(-24,79,0,22,11,11,false,.65)
   oval(-38,69,0,9,8,10)
   for(const sign of [-1,1]){
     part(new T.ConeGeometry(5,19,10).rotateZ(.28),-10,103,sign*7)
     oval(-19,88,sign*12,3,2.6,2.4,true)
     oval(-40,71,sign*9,2.1,1.5,1,true)
     oval(-10,80,sign*11,9,10,4)
   }
   for(let i=0;i<10;i++){
     oval(3+23*Math.sin(i*.17),95-i*5.3,0,7,6,5,true,-.46)
   }
   band(34,27,1.6)
 }
 return [body,trim].map(parts=>{
   const result=mergeGeometries(parts).scale(.00945,.0093,.00945)
   // Project a continuous grain through the turned solid. All component
   // meshes share the same coordinates, including the mane and crown.
   const points=result.getAttribute('position')
   const uv=new Float32Array(points.count*2)
   for(let i=0;i<points.count;i++){
     const x=points.getX(i),y=points.getY(i),z=points.getZ(i)
     uv[i*2]=.5+.84*x-.34*z
     uv[i*2+1]=.75*y+.14*z+.035*x
   }
   result.setAttribute('uv',new T.BufferAttribute(uv,2))
   return result
 })
}

// Retain only two source canvases. Each renderer owns and disposes its GPU texture.
const patterns=new Map<boolean,HTMLCanvasElement>()
function texture(canvas:HTMLCanvasElement){
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 map.wrapS=map.wrapT=T.MirroredRepeatWrapping
 map.anisotropy=4
 return map
}
export function grain(marble:boolean){
 const cached=patterns.get(marble)
 if(cached)return texture(cached)
 const size=1024
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=size
 const ctx=canvas.getContext('2d')!,pixels=ctx.createImageData(size,size)
 let seed=783
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let y=0;y<size;y++){
   const streak=random()*8
   for(let x=0;x<size;x++){
     const i=(y*size+x)*4
     const wave=y+13*Math.sin(x*.011+y*.012)+6*Math.sin(x*.019-y*.034)+1.5*Math.sin(x*.039+y*.071)
     const vein=Math.abs(Math.sin((wave+x*.58+5*Math.sin(wave*.16))*.036))
     const value=marble?241-65*Math.exp(-vein*15)-random()*9:
       224+streak+11*Math.sin(wave*.44)+6*Math.sin(wave*1.34)-19*Math.pow(Math.abs(Math.cos(wave*.08)),16)+random()*16
     pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=value
     pixels.data[i+3]=255
   }
 }
 ctx.putImageData(pixels,0,0)
 patterns.set(marble,canvas)
 return texture(canvas)
}
