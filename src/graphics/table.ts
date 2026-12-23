import * as T from 'three'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {grain,sculpture} from '../Sculpture'
import {SQUARES,type Square,type PieceSymbol,type Color} from 'chess.js'
import type {BoardTheme,MoveRecord} from '../types/chess'

type Figure={square:Square,type:PieceSymbol,color:Color}
export interface Frame {
 pieces:Figure[]
 turn:Color
 angle:number
 selected:Square|null
 targets:Map<Square,boolean>
 check:Square|null
 queued:Square[]
 last:MoveRecord|null
 drag:{from:Square,clientX:number,clientY:number}|null
 arrow?:{from:Square,to:Square,color?:string}|null
 slide:number
 intensity:"full"|"subtle"|"off"
 coords:boolean
}
export type Finish='wood'|'ivory'|'glass'|'metal'|'marble'
export type Quality='low'|'medium'|'high'
const tiles={
 green:[0xfff5cc,0x60846c],wood:[0xe1bd93,0x7f4225],
 ice:[0xe7f7ff,0x5684ac],slate:[0xdfe4f2,0x545866]
}
const accents:Record<string,number>={Classic:0xffcd8b,Wizard:0xa284ff,Halloween:0xff7625,Royal:0xffda74,Inferno:0xff4a10,Glacier:0x72e4ff,Medieval:0xefa25a}
function position(sq:Square){
 return new T.Vector3(sq.charCodeAt(0)-100.5,0,4.5-Number(sq[1]))
}
export function table(canvas:HTMLCanvasElement,theme:string,finish:Finish,quality:Quality,board:BoardTheme){
 const renderer=new T.WebGLRenderer({canvas,antialias:quality!=='low',alpha:true})
 renderer.toneMapping=T.AgXToneMapping
 renderer.toneMappingExposure=1.02
 const scene=new T.Scene(),cam=new T.OrthographicCamera(-4.6,4.6,4.4,-4.4,.1,80)
 const mats=new Set<T.Material>(),geos=new Set<T.BufferGeometry>(),maps=new Set<T.Texture>()
 const objects=new T.Group()
 scene.add(objects)
 function add<G extends T.BufferGeometry,M extends T.Material>(g:G,m:M,parent:T.Object3D=objects){
   mats.add(m);geos.add(g)
   const mesh=new T.Mesh(g,m)
   parent.add(mesh)
   return mesh
 }
 const pmrem=new T.PMREMGenerator(renderer)
 const room=new RoomEnvironment()
 const env=pmrem.fromScene(room,.045)
 room.dispose();pmrem.dispose()
 scene.environment=env.texture
 scene.environmentIntensity=.53
 renderer.shadowMap.enabled=quality!=='low'
 renderer.shadowMap.type=T.PCFShadowMap
 const key=new T.DirectionalLight(0xffe8ce,1.85)
 key.position.set(-4,10,5)
 key.castShadow=true
 const res=quality==='high'?2048:1024
 key.shadow.mapSize.set(res,res)
 Object.assign(key.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.1,far:25})
 key.shadow.normalBias=.013
 key.shadow.bias=-.0003
 key.shadow.radius=2
 const rim=new T.DirectionalLight(accents[theme]??0xffddaa,1.5)
 rim.position.set(3,3,-7)
 scene.add(key,rim,new T.HemisphereLight(0xfff8ed,0x666179,.65))
 const wood=grain(false)
 const stone=board==='wood'&&finish!=='marble'?wood:grain(true)
 maps.add(wood);maps.add(stone)
 const metal=new T.MeshStandardMaterial({color:0xeeb966,roughness:.27,metalness:.86})
 const frame=new T.MeshStandardMaterial({color:0x512a1e,map:wood,roughness:.32})
 const edge=new T.MeshStandardMaterial({color:0x241819,roughness:.3})
 function slab(size:number,h:number,y:number,mat:T.MeshStandardMaterial){
   add(new RoundedBoxGeometry(size,h,size,3,Math.min(.075,h*.35)),mat).position.y=y
 }
 slab(8.64,.32,-.23,frame)
 slab(8.6,.041,-.098,metal)
 slab(8.56,.104,-.058,edge)
 slab(8.1,.036,-.018,metal)
 const grainMap=board==='wood'?wood:stone
 const cells=tiles[board].map(color=>new T.MeshStandardMaterial({map:grainMap,color,roughness:board==='wood'?.46:.29,bumpMap:grainMap,bumpScale:.006}))
 const cell=new T.PlaneGeometry(.999,.999).rotateX(-Math.PI/2)
 geos.add(cell)
 const raycasts:T.Mesh[]=[],labels=new T.Group()
 objects.add(labels)
 for(const [i,sq] of SQUARES.entries()){
   const tile=cell.clone()
   const uv=tile.getAttribute('uv')
   const offset=(i*0.61803398875)%1
   for(let v=0;v<uv.count;v++){
     uv.setXY(v,offset+.72*uv.getX(v),((i*17)%61)/61+.4*uv.getY(v))
   }
   const m=add(tile,cells[(i+Math.floor(i/8))%2])
   m.position.copy(position(sq));m.position.y=.002
   m.rotation.y=(i%3===0?Math.PI:0)
   m.receiveShadow=true
   m.userData.square=sq
   raycasts.push(m)
 }
 function label(value:string,x:number,z:number,reverse:boolean){
   const c=document.createElement('canvas')
   c.width=c.height=64
   const ctx=c.getContext('2d')!
   ctx.fillStyle='#f0c785';ctx.font='bold 58px Georgia';ctx.textAlign='center';ctx.fillText(value,32,51)
   const map=new T.CanvasTexture(c);maps.add(map)
   const mesh=add(new T.PlaneGeometry(.21,.21).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map,transparent:true}),labels)
   mesh.position.set(x,.001,z);mesh.rotation.y=reverse?Math.PI:0
 }
 for(let i=0;i<8;i++)for(const sign of [-1,1]){
   label('abcdefgh'[i],i-3.5,sign*4.15,sign<0)
   label(String(8-i),-sign*4.15,i-3.5,sign<0)
 }
 const tones={ivory:[0xf7deba,0x191826],wood:[0xffcf94,0x41211c],metal:[0xf6f2e1,0x334566],glass:[0xbafffa,0x294361],marble:[0xfff9ea,0x222831]}
 const polished=finish==='glass'||finish==='metal'
 const looks=tones[finish].map(color=>new T.MeshPhysicalMaterial({
   color,map:finish==='wood'?wood:finish==='marble'?stone:null,roughness:polished?.14:.29,
   metalness:finish==='metal'?.86:.1,clearcoat:polished?.95:.38,clearcoatRoughness:.22,
   transmission:finish==='glass'?.28:0,thickness:.36,ior:1.54
 }))
 const geometries=new Map<PieceSymbol,T.BufferGeometry[]>()
 const shadowCanvas=document.createElement('canvas')
 shadowCanvas.width=shadowCanvas.height=128
 const ctx=shadowCanvas.getContext('2d')!,gradient=ctx.createRadialGradient(64,64,0,64,64,64)
 gradient.addColorStop(0,'#100908e0');gradient.addColorStop(.6,'#110808a8');gradient.addColorStop(1,'#15090000')
 ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128)
 const ao=new T.CanvasTexture(shadowCanvas);maps.add(ao)
 const contact=new T.MeshBasicMaterial({map:ao,transparent:true,depthWrite:false})
 const shade=new T.PlaneGeometry(1.18,1.18).rotateX(-Math.PI/2)
 const figures=new Map<Square,T.Group>()
 function create(p:Figure){
   const group=new T.Group()
   if(!geometries.has(p.type))geometries.set(p.type,sculpture(p.type,quality==='low'?24:quality==='high'?56:36,theme==='Medieval'))
   geometries.get(p.type)!.forEach((geometry,i)=>{
     const mesh=add(geometry,i?metal:looks[p.color==='w'?0:1],group)
     mesh.castShadow=true
     if(p.type==='n')mesh.rotation.y=p.color==='w'?-.4:Math.PI-.4
   })
   const shadow=add(shade,contact,group)
   shadow.position.set(.035,.008,-.03)
   group.userData.kind=p.type+p.color
   objects.add(group)
   return group
 }
 const marks=new T.Group();objects.add(marks)
 const markMat=new Map<number,T.MeshBasicMaterial>()
 const dot=new T.CircleGeometry(.14,36).rotateX(-Math.PI/2)
 const ring=new T.RingGeometry(.381,.46,48).rotateX(-Math.PI/2)
 function mark(sq:Square,color:number,geo:T.BufferGeometry=cell){
   if(!markMat.has(color))markMat.set(color,new T.MeshBasicMaterial({color,transparent:true,opacity:geo===cell?.55:.93,depthWrite:false}))
   const mesh=add(geo,markMat.get(color)!,marks)
   mesh.position.copy(position(sq));mesh.position.y=geo===cell?.004:.013
 }
 const arrow=new T.ArrowHelper(new T.Vector3(0,0,1),new T.Vector3(),1,0xffc15c)
 objects.add(arrow)
 const ray=new T.Raycaster(),mouse=new T.Vector2(),plane=new T.Plane(new T.Vector3(0,1,0),0)
 function cast(x:number,y:number){
   const box=canvas.getBoundingClientRect()
   mouse.set(2*(x-box.left)/box.width-1,1-2*(y-box.top)/box.height)
   ray.setFromCamera(mouse,cam)
 }
 function pick(x:number,y:number,tilesOnly=false):Square|null{
   cast(x,y)
   if(!tilesOnly){
     const hits=ray.intersectObjects([...figures.values()],true)
     const hit=hits.find(h=>(h.object as T.Mesh).material!==contact)
     if(hit)return hit.object.parent!.userData.square
   }
   return ray.intersectObjects(raycasts,false)[0]?.object.userData.square??null
 }
 let data:Frame,az=0,tilt=0,zoom=1,goal=0,requested=1,offset=0,initial=true,raf=0
 let focus:{start:number,duration:number,at:T.Vector3,swing:number,zoom:number}|null=null
 let flight:{start:number,duration:number,from:T.Vector3,to:T.Vector3,object:T.Group}|null=null
 // World-space capture fragments follow the board even during camera sweeps.
 const crystal=theme==='Glacier',magic=theme==='Wizard',ember=theme==='Inferno'||theme==='Halloween'
 const debris=new T.Group()
 scene.add(debris)
 const shard=crystal?new T.OctahedronGeometry(.071):magic?new T.TetrahedronGeometry(.084):new T.BoxGeometry(.062,.099,.044)
 const spark=new T.MeshBasicMaterial({color:accents[theme]??0xffbe66,transparent:true,depthWrite:false,toneMapped:false})
 const haloMaterial=new T.MeshBasicMaterial({color:accents[theme]??0xffbe66,transparent:true,depthWrite:false,toneMapped:false})
 const halo=add(new T.RingGeometry(.96,1,64).rotateX(-Math.PI/2),haloMaterial,debris)
 const fragments=Array.from({length:quality==='low'?10:26},()=>add(shard,spark,debris))
 let burstStart=-Infinity
 debris.visible=false
 const still=matchMedia('(prefers-reduced-motion: reduce)').matches
 function invalidate(){if(!raf)raf=requestAnimationFrame(render)}
 function render(now:number){
   raf=0;if(!data)return
   const target=goal+(data.turn==='b'?Math.PI:0)
   const elevation=T.MathUtils.clamp(data.angle+offset,8,57)
   const ease=initial||still?1:.24
   const delta=Math.atan2(Math.sin(target-az),Math.cos(target-az))
   az+=delta*ease;tilt+=(elevation-tilt)*ease;zoom+=(requested-zoom)*ease
   initial=false
   if(!still&&(Math.abs(delta)>.001||Math.abs(elevation-tilt)>.02||Math.abs(requested-zoom)>.001))invalidate()
   let bearing=az
   const t=tilt*Math.PI/180
   const center=new T.Vector3(0,.23,0)
   let punch=0
   if(focus){
     const progress=Math.min(1,Math.max(0,(now-focus.start)/focus.duration))
     const arc=Math.sin(progress*Math.PI)**2
     punch=arc*focus.zoom
     bearing+=focus.swing*arc*Math.sin(progress*Math.PI*2)
     center.lerp(focus.at,punch*.48)
     if(progress===1)focus=null;else invalidate()
   }
   const time=(now-burstStart)/(data.intensity==='full'?640:330)
   debris.visible=time>=0&&time<1
   if(time<1)invalidate()
   if(debris.visible){
     const radius=(data.intensity==='full'?1:.55)*(1-(1-time)**3)
     halo.scale.setScalar(.18+radius*1.35)
     haloMaterial.opacity=.85*(1-time)
     spark.opacity=1-time*time
     fragments.forEach((fragment,i)=>{
       const angle=i*2.4+(magic?time*4:0)
       const d=radius*(.36+((i*13)%19)/16)
       const h=ember?time*1.9:Math.sin(Math.PI*time)*(crystal?1.25:.82)
       fragment.position.set(d*Math.sin(angle),h*(.5+(i%8)/9),d*Math.cos(angle))
       fragment.rotation.set(time*8+i,time*4+i,time*6)
       fragment.scale.set(1,crystal?2.7:ember?1.8:1,1)
     })
   }
   if(flight){
     const p=Math.min(1,Math.max(0,(now-flight.start)/flight.duration))
     flight.object.position.lerpVectors(flight.from,flight.to,1-(1-p)**3)
     flight.object.position.y=.2*Math.sin(Math.PI*p)
     if(p===1)flight=null;else invalidate()
   }
   const flash=debris.visible?Math.pow(1-time,3):0
   rim.intensity=1.5+flash*4+punch*1.15
   key.intensity=1.85-.4*punch+flash
   cam.position.set(Math.sin(bearing)*Math.sin(t),Math.cos(t),Math.cos(bearing)*Math.sin(t)).multiplyScalar(17).add(center)
   cam.up.set(-Math.sin(bearing)*Math.cos(t),Math.sin(t),-Math.cos(bearing)*Math.cos(t))
   cam.lookAt(center)
   const extent=Math.abs(Math.sin(az))+Math.abs(Math.cos(az))
   cam.zoom=zoom*(1+punch*.39)/Math.max(extent,(extent*Math.cos(t)+.195*Math.sin(t))*1.054)
   cam.updateProjectionMatrix();cam.updateMatrixWorld()
   if(data.drag){
     cast(data.drag.clientX,data.drag.clientY)
     const pos=ray.ray.intersectPlane(plane,new T.Vector3())
     const group=figures.get(data.drag.from)
     if(pos&&group){group.position.copy(pos);group.position.y=.19}
   }
   renderer.render(scene,cam)
 }
 function update(next:Frame){
   const prev=data
   if(prev&&prev.pieces===next.pieces&&prev.turn===next.turn&&prev.angle===next.angle&&
     prev.selected===next.selected&&prev.targets===next.targets&&prev.drag===next.drag&&
     prev.arrow===next.arrow&&prev.last===next.last&&prev.coords===next.coords&&
     prev.queued.join()===next.queued.join()&&prev.intensity===next.intensity)return
   data=next
   labels.visible=data.coords
   const old=new Map(figures);figures.clear()
   if(prev?.drag!==data.drag&&data.drag){flight=null;focus=null}
   if(data.selected||data.intensity!=='full')focus=null
   const move=data.last
   const animate=move&&!still&&prev&&move.fen!==prev.last?.fen&&old.has(move.from)&&data.pieces.some(p=>p.square===move.to&&p.color===move.color)
   if(animate&&move.captured&&data.intensity!=='off'){
     debris.position.copy(position(move.to));debris.position.y=.05
     burstStart=performance.now()+(prev.drag?0:data.slide*.44)
   }
   if(prev?.last?.fen!==data.last?.fen)flight=null
   for(const p of data.pieces){
     const moving=animate&&p.square===move.to
     let group=old.get(moving?move.from:p.square)
     if(group?.userData.kind!==p.type+p.color)group=create(p)
     else old.delete(moving?move.from:p.square)
     figures.set(p.square,group);group.userData.square=p.square
     if(moving&&!prev.drag)flight={start:performance.now(),duration:data.slide>120&&move.captured?(move.piece==='n'&&move.to==='e5'?625:385):data.slide,from:position(move.from),to:position(p.square),object:group}
     if(group!==flight?.object)group.position.copy(position(p.square))
   }
   for(const group of old.values())objects.remove(group)
   canvas.dataset.pieces=String(figures.size)
   marks.clear()
   if(move){mark(move.from,0xcad73d);mark(move.to,0xcad73d)}
   for(const sq of data.queued)mark(sq,0xf13587)
   if(data.selected)mark(data.selected,0x42d8ba)
   if(data.check)mark(data.check,0xff2416)
   for(const [sq,capture] of data.targets)mark(sq,capture?0xff5138:0x176759,capture?ring:dot)
   arrow.visible=!!data.arrow
   if(data.arrow){
     arrow.position.copy(position(data.arrow.from));arrow.position.y=.17
     const dir=position(data.arrow.to).sub(position(data.arrow.from))
     arrow.setLength(dir.length(),.44,.35);arrow.setDirection(dir.normalize())
   }
   invalidate()
 }
 function size(){
   renderer.setPixelRatio(Math.min(devicePixelRatio,quality==='low'?1:quality==='medium'?1.5:2))
   renderer.setSize(canvas.clientWidth||1,canvas.clientHeight||1,false);invalidate()
 }
 const observer=new ResizeObserver(size);observer.observe(canvas);size()
 function cue(e:Event){
   const {square,duration,swing=0,zoom=1}=(e as CustomEvent).detail
   if(!still&&data?.intensity==='full'&&SQUARES.includes(square)&&!data.drag&&!data.selected){
     focus={start:performance.now(),duration:duration||1400,swing,zoom,at:position(square)};invalidate()
   }
 }
 window.addEventListener('chess-focus',cue)
 function camera(dx=0,dy=0,dz=0,reset=false){
   goal=reset?0:goal+dx
   offset=reset?0:T.MathUtils.clamp(offset+dy,-data.angle+8,57-data.angle)
   requested=reset?1:T.MathUtils.clamp(requested+dz,.76,1.55)
   focus=null;invalidate()
 }
 function dispose(){
   observer.disconnect();cancelAnimationFrame(raf);window.removeEventListener('chess-focus',cue)
   arrow.dispose();key.shadow.dispose()
   for(const resource of [...geos,...mats,...maps,env,renderer])resource.dispose()
 }
 function project(square:Square,size:number){
   const point=position(square)
   point.y=.1
   point.project(cam)
   return {x:(point.x+1)*size/2,y:(1-point.y)*size/2}
 }
 return {pick,update,camera,project,dispose}
}

