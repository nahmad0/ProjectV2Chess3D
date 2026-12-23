import * as T from 'three'

// Independent stage camera keeps the horizon fixed as players orbit the board.
export function stage(el:HTMLCanvasElement,theme:string,low:boolean,motion:boolean){
 const renderer=new T.WebGLRenderer({canvas:el,antialias:true})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(49,1,.1,80)
 const wizard=theme==='Wizard',ice=theme==='Glacier',haunted=theme==='Halloween',fire=theme==='Inferno',royal=theme==='Royal',medieval=theme==='Medieval'
 const floaters:{object:T.Object3D,y:number,phase:number}[]=[]
 const rand=(i:number)=>Math.abs(Math.sin(7+i*499.31)*328.411)%1
 const sky=wizard?0x221344:ice?0x164873:haunted?0x151224:fire?0x551605:royal?0x11332d:medieval?0x2e3443:0x291716
 const accent=wizard?0xae83ff:ice?0x90dbff:fire?0xff4e00:0xffb155
 camera.position.set(0,4.4,12)
 camera.lookAt(0,4,0)
 scene.background=new T.Color(sky)
 scene.fog=new T.FogExp2(sky,.044)
 scene.add(new T.HemisphereLight(ice?0x96d9ff:haunted||wizard?0x7866cc:0xffddad,sky,1.05))
 const sun=new T.DirectionalLight(ice?0xc5e9ff:haunted?0xaeb7ff:0xffcf98,1.4)
 sun.position.set(-5,12,6);scene.add(sun)
 const box=new T.BoxGeometry(),round=new T.SphereGeometry(1,20,12),cylinder=new T.CylinderGeometry(1,1,1,20),spire=new T.ConeGeometry(1,1,6)
 const materials=new Map<string,T.Material>()
 const geos=new Set<T.BufferGeometry>([box,round,cylinder,spire])
 function shape(g:T.BufferGeometry,x:number,y:number,z:number,w:number,h:number,d:number,color:number,lit=false){
   const k=color+'/'+lit
   if(!materials.has(k))materials.set(k,lit?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color,roughness:ice?.21:.67,metalness:royal?.22:.03}))
   const mesh=new T.Mesh(g,materials.get(k))
   geos.add(g);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);scene.add(mesh)
   return mesh
 }
 const glowCanvas=document.createElement('canvas')
 glowCanvas.width=glowCanvas.height=128
 const ctx=glowCanvas.getContext('2d')!,grad=ctx.createRadialGradient(64,64,0,64,64,64)
 grad.addColorStop(0,'#fff');grad.addColorStop(.24,'#ffffff5a');grad.addColorStop(1,'#ffffff00')
 ctx.fillStyle=grad;ctx.fillRect(0,0,128,128)
 const map=new T.CanvasTexture(glowCanvas)
 function glow(x:number,y:number,z:number,color:number,r:number,light=0){
   const material=new T.SpriteMaterial({map,color,blending:T.AdditiveBlending,depthWrite:false,opacity:.84})
   materials.set(material.uuid,material)
   const sprite=new T.Sprite(material)
   sprite.scale.set(r,r,r);sprite.position.set(x,y,z);scene.add(sprite)
   if(light){const bulb=new T.PointLight(color,light,9);bulb.position.set(x,y,z);scene.add(bulb)}
 }
 function flame(x:number,y:number,z:number,s:number){
   shape(round,x,y,z,.085*s,.22*s,.085*s,0xffeb95,true)
   glow(x,y,z,0xff8b22,1.9*s)
 }
 const floor=shape(box,0,-.12,0,52,.24,35,fire?0xd33a03:ice?0x487597:royal?0x526e66:0x38231b,fire)
 const clock={value:0}
 if(fire){
   const molten=new T.ShaderMaterial({
     uniforms:{time:clock},
     vertexShader:`varying vec2 plane;
       void main(){plane=position.xz*vec2(38.,27.);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
     fragmentShader:`varying vec2 plane;uniform float time;
       void main(){
         vec2 p=plane+vec2(0.,time*.17);
         for(int i=1;i<=4;i++){
           float j=float(i);
           p+=.44/j*vec2(sin(p.y*j*2.+time*.24),cos(p.x*j*2.-time*.25));
         }
         float vein=abs(sin(3.*p.x)+cos(p.y*4.));
         vec3 rock=mix(vec3(.18,.026,.017),vec3(.98,.18,.014),exp(-vein*2.1));
         gl_FragColor=vec4(mix(rock,vec3(1.,.82,.24),exp(-vein*10.)),1.);
       }`
   })
   materials.set('lava',molten);floor.material=molten
 }
 if(haunted||wizard){
   shape(round,-8.3,8.3,-5,1.25,1.25,1.25,0xffefe4,true)
   glow(-8.3,8.3,-3.6,0xa6acff,6)
 }
 for(const side of [-1,1]){
   const x=side*6.8
   if(fire){
     for(let i=0;i<60;i++){
       const h=2+rand(i)*11
       const rock=shape(spire,side*(2+rand(i+1)*14),0,-9+rand(i+3)*6,1.8,h*2,2,0x291916)
       rock.rotation.z=rand(i+43)*.59-.29
       shape(new T.DodecahedronGeometry(),side*rand(i+14)*13,.12,rand(i+74)*9,1.15,.3,1.55,0x2c2220)
     }
     for(let i=0;i<5;i++)glow(x+side*rand(i)*4,1.3,i-2,0xff4005,5,i===2?32:0)
   }else if(theme==='Classic'){
     for(let n=0;n<4;n++){
       const cx=side*(2.2+n*4.1)
       shape(box,cx,5,-1,4.1,11,.65,0x24130c)
       for(let i=0;i<8;i++){
         shape(box,cx,i*1.35,-.18,4.1,.14,1.2,0x794020)
         if(n===1&&i<4)continue
         for(let j=0;j<14;j++){
           const bx=cx+(j-6.5)*.25,h=.68+rand(i*22+j+n)*.49
           const color=[0x512719,0x794330,0x3f2620,0x28362b,0x553539,0x263646][Math.floor(rand(43*i+j)*6)]
           shape(box,bx,i*1.35+.1+h/2,-.21,.237,h,.8,color)
           shape(box,bx,i*1.35+.24,.199,.22,.04,.01,0xba823d)
         }
       }
       shape(box,cx+side*1.98,5,.15,.26,11,.85,0x66351c)
     }
     const hearth=6.3*side
     shape(box,hearth,2,.4,3.8,3.9,1,0x583124)
     shape(box,hearth,1.6,1,2.8,3.1,.3,0x180f0e)
     shape(box,hearth,4,1,4.25,.29,1.7,0x925128)
     for(let j=0;j<12;j++){
       const bx=hearth+j*.19-1
       shape(spire,bx,.83,1.26,.25,.8+rand(j)*1.4,.18,0xd94f0f,true).rotation.z=.24* Math.sin(j)
       flame(bx,.64,1.39,2)
     }
     glow(hearth,1.5,2,0xff7a19,6,35)
     glow(hearth,6,1.8,0xffb961,3,18)
   }else{
     const wall=royal?0x78978a:ice?0x5d99c1:wizard?0x302252:haunted?0x281d24:0x56505a
     for(let i=0;i<6;i++){
       const bx=side*(1.65+3.3*i)
       shape(cylinder,bx,5,-1,.44,12,.44,wall)
       for(const y of [.45,.88,7,7.45,9.8]){
         shape(cylinder,bx,y,-1,.58,.22,.58,royal?0xd1a151:wall)
       }
       const arc=new T.TorusGeometry(1.65,.32,8,24,Math.PI)
       shape(arc,bx+side*1.65,7.58,-1,1,1,1,wall)
       if(medieval||haunted){
         for(let j=0;j<9;j++){
           shape(box,bx+side*1.65,j+.5,-1.8,3.28,.97,.66,wall)
         }
         shape(box,bx+side*1.65,5,-1.2,1.1,4.1,.11,medieval?0x872427:0x222340)
         shape(box,bx+side*1.65,5,-1.1,.08,4.2,.15,medieval?0xd99d49:0x121116)
         shape(box,bx+side*1.65,5,-1.1,1.1,.11,.15,medieval?0xd99d49:0x121116)
       }
       if(royal){
         shape(box,bx+side*1.65,5,-4,3.3,11,.5,0x175344)
         for(let j=0;j<7;j++)shape(box,bx+side*(j*.45+.25),5,-3.6,.036,10,.12,0xdbb35c)
       }
     }
     if(ice){
       for(let j=0;j<35;j++){
         const h=.4+rand(j)*5.4
         shape(spire,side*(3+rand(j+17)*8),h/2,rand(j+33)*5,.36,h,.36,0x76c8ef).rotation.z=rand(j)*.75-.375
       }
       glow(x,3.5,1,accent,5,48)
     }else if(haunted){
       for(let j=0;j<3;j++){
         const px=side*(5.05+j*.92),py=.81+rand(j),pz=3-j
         for(let k=0;k<10;k++){
           const a=k*Math.PI/5
           shape(round,px+.46*Math.sin(a),py,pz+.46*Math.cos(a),.34,.72,.34,0xc34209)
         }
         shape(cylinder,px,py+.75,pz,.09,.26,.09,0x4d3418)
         for(const s of [-1,1])shape(spire,px+s*.28,py+.12,pz+.78,.145,.28,.07,0xffbd31,true).rotation.z=-s*.4
         shape(box,px,py-.22,pz+.79,.47,.093,.1,0xffac12,true)
         glow(px,py,pz+1,0xff7809,2,j===1?6:0)
       }
       glow(x,6,1,0x6a6fff,4,29)
     }else if(wizard){
       for(let j=0;j<17;j++){
         const cx=side*(3.9+rand(j+4)*4.2),cy=2+rand(j+63)*7,cz=rand(j+52)*3
         const start=scene.children.length
         shape(cylinder,cx,cy,cz,.065,.57,.065,0xffda9f)
         flame(cx,cy+.44,cz,.73)
         for(const object of scene.children.slice(start))floaters.push({object,y:object.position.y,phase:j*2+side})
       }
       for(const r of [1.28,1.52]){
         shape(new T.TorusGeometry(r,.018,6,80),x,4.1,1,1,1,1,0xc79aff,true)
         shape(new T.TorusGeometry(r,.018,6,3),x,4.1,1,1,1,1,0xb385ff,true).rotation.z=r===1.28?Math.PI/2:-Math.PI/2
       }
       glow(x,4.1,1.3,accent,5,26)
     }else{
       shape(cylinder,x,3.4,1,.14,3,.14,0x975d24)
       shape(cylinder,x,4.86,1,.36,.24,.36,0x8e6949)
       flame(x,5.4,1,2.2)
       glow(x,5.4,1,accent,4,38)
     }
   }
 }
 function resize(){
   camera.aspect=innerWidth/innerHeight
   camera.updateProjectionMatrix()
   renderer.setPixelRatio(Math.min(low?.5:1,1350/innerWidth))
   renderer.setSize(innerWidth,innerHeight,false);renderer.render(scene,camera)
 }
 resize();window.addEventListener('resize',resize)
 // Render the static architecture only on resize. The two animated stages
 // use their own budget, independent of board and input updates.
 const timer=motion&&!low&&(fire||wizard)?setInterval(()=>{
   if(document.hidden)return
   clock.value=performance.now()/1000
   for(const {object,y,phase} of floaters)object.position.y=y+.18*Math.sin(clock.value*1.2+phase)
   renderer.render(scene,camera)
 },100):undefined
 return ()=>{
   clearInterval(timer);window.removeEventListener('resize',resize)
   for(const resource of [...materials.values(),...geos,map,renderer])resource.dispose()
 }
}
