import * as T from 'three'
import {OrbitControls} from './lib/OrbitControls.js'
const $=id=>document.getElementById(id), view=$('view')
const renderer=new T.WebGLRenderer({antialias:true,alpha:true})
const compact=matchMedia('(max-width:780px), (max-height:480px)')
renderer.setPixelRatio(Math.min(devicePixelRatio,compact.matches?1.5:2))
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
view.append(renderer.domElement)
const scene=new T.Scene(), camera=new T.OrthographicCamera(-1,1,1,-1,.1,80)
const controls=new OrbitControls(camera,renderer.domElement)
Object.assign(controls,{enablePan:false,enableZoom:false,minZoom:1,maxZoom:1,maxPolarAngle:1.43})
const V=(...p)=>new T.Vector3(...p)
function texture(color,wood=false){
 const c=document.createElement('canvas');c.width=c.height=512
 const ctx=c.getContext('2d')
 ctx.fillStyle=color;ctx.fillRect(0,0,512,512)
 for(let i=0;i<36000;i++){
 ctx.fillStyle=Math.random()<.5?'#54270411':'#ffffff19'
 ctx.fillRect(Math.random()*512,Math.random()*512,wood?14:2,1.5)
 }
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 map.wrapS=map.wrapT=T.RepeatWrapping
 return map
}
function material(map){return new T.MeshStandardMaterial({map,roughness:.9})}
const w=1.65,d=2.95,h=1.9,n=.40,k=.75
const plinth=.05,baseH=.08,finish=.032
const area=w*k+(w-n)*(d-k)
const points=[[0,0],[w,0],[w,d],[n,d],[n,k],[0,k]]
const mat=(color,wood)=>material(texture(color,wood))
const white=mat('#efe7dd'),green=mat('#84965f'),wood=mat('#99613b',true),stone=mat('#a39789'),dark=mat('#164432'),frame=mat('#d1c6b5'),paper=mat('#bd9568'),metal=mat('#27272b'),glass=mat('#4f5550'),clean=mat('#f8f4ea'),oak=mat('#d3ae80',true),gray=mat('#aea8a2')
const group=(parent=scene)=>{const g=new T.Group();parent.add(g);return g}
const ceiling=group(),storage=group(),marks=group()
function box(parent,material,x,y,z,X,Y,Z){
 const m=new T.Mesh(new T.BoxGeometry(X,Y,Z),material)
 parent.add(m);m.position.set(x,y,z);m.receiveShadow=true
 m.castShadow=parent===storage
 return m
}
const slab=.08, wallDepth=.064
// Use a single texture coordinate system across the L and the wall footprints.
function floorPiece(parent,x,z,width,depth){
 const part=box(parent,stone,x,-slab/2,z,width,slab,depth)
 const {position,uv}=part.geometry.attributes
 for(let j=0;j<position.count;j++){
  if(part.geometry.attributes.normal.getY(j)!==1)continue
  uv.setXY(j,(x+position.getX(j))/w,1-(z+position.getZ(j))/d)
 }
 return part
}
const walls=points.map(([x,z],i)=>{
 const [X,Z]=points[(i+1)%6],len=Math.hypot(X-x,Z-z)
 const g=group();g.position.set(x,0,z);g.rotation.y=-Math.atan2(Z-z,X-x)
 const piece=(l,r,low,high,m)=>box(g,m,(l+r)/2,(low+high)/2,-wallDepth/2,r-l,high-low,wallDepth)
 // The existing wall sits outside the measured interior. Cut its base with it.
 floorPiece(g,len/2,-wallDepth/2,len,wallDepth)
 const paint=(l,r)=>{piece(l,r,0,1.04,green);piece(l,r,1.04,h,white);}
 if(i===0){
 paint(0,.28);paint(1.5,w);piece(.28,1.5,0,1.04,green);piece(.28,1.5,1.78,h,white)
 piece(.28,1.5,1.04,1.78,glass)
 for(const u of [.31,1.09,1.47])box(g,frame,u,1.41,.018,.056,.74,.06)
 for(const y of [1.07,1.75])box(g,frame,.89,y,.018,1.22,.06,.06)
 box(g,frame,.89,1.035,.04,1.3,.025,.11)
 for(const u of [1.04,1.14])box(g,metal,u,1.41,.032,.014,.018,.025)
 }else if(i===2){
 piece(0,.28,0,h,stone);piece(1.02,len,0,h,stone);piece(.28,1.02,1.72,h,wood)
 for(const u of [.28,1.02])box(g,dark,u,.86,0,.045,1.72,.1)
 for(const y of [.018,1.71])box(g,dark,.65,y,0,.77,.036,.1)
 }else paint(0,len)
 if(i===1||i===3||i===5)box(g,wood,len/2,h-.07,.04,len,.13,.08)
 const bases=[]
 for(const [u,v] of i===2?[[0,.28],[1.02,len]]:[[0,len]])
 bases.push(box(g,stone,(u+v)/2,baseH/2,plinth/2,v-u,baseH,plinth))
 return {g,bases,len,nx:(Z-z)/len,nz:(x-X)/len}
})
for(const [x,z,width,depth] of [[0,0,w,k],[n,k,w-n,d-k]]){
 floorPiece(scene,x+width/2,z+depth/2,width,depth)
 const panel=box(ceiling,gray,x+width/2,h+.016,z+depth/2,width,.032,depth)
 const rows=Math.round(depth/.105)
 for(let j=0;j<rows;j++){
 const rib=new T.Mesh(new T.CylinderGeometry(.032,.032,width,16),gray)
 rib.rotation.z=Math.PI/2;rib.position.set(panel.position.x,h+.018,z+(j+.5)*depth/rows);ceiling.add(rib)
 }
}
for(const x of [w-.34,w-.04])for(const z of [.41,1.22])box(storage,wood,x,.615,z,.035,1.23,.035)
for(const y of [.08,.45,.84,1.22])box(storage,wood,w-.19,y,.815,.34,.03,.85)
function carton(x,y,z,width,height,depth){
 box(storage,paper,x,y+height/2,z,width,height,depth)
 box(storage,frame,x,y+height+.001,z,.045,.003,depth)
 box(storage,frame,x,y+height-.04,z+depth/2,.045,.08,.003)
}
carton(.64,0,.26,.34,1.01,.43);carton(.21,0,.24,.38,.63,.44)
carton(w-.2,.465,.86,.32,.33,.57);carton(w-.2,.095,.67,.29,.26,.42)
for(let i=0;i<4;i++)box(storage,i%2?wood:frame,.1+i*.04,.56,.46,.024,1.12,.37).rotation.z=.05
const tilt=.34
const plank=box(storage,frame,w-(.96*Math.sin(tilt)+.07*Math.cos(tilt))/2,(.96*Math.cos(tilt)+.07*Math.sin(tilt))/2,1.47,.07,.96,.04)
plank.rotation.z=-tilt
const basket=new T.Mesh(new T.CylinderGeometry(.045,.12,.26,18,2,true),new T.MeshBasicMaterial({color:0x252320,wireframe:true}))
basket.position.set(w-.19,1.37,.72);storage.add(basket)
const lamp=new T.PointLight(0xffe3bd,1.6,4)
lamp.position.set(1.19,1.73,2.22);lamp.castShadow=true;lamp.shadow.camera.near=.03;lamp.shadow.bias=-.0004;lamp.shadow.mapSize.setScalar(compact.matches?512:1024)
const bulb=new T.Mesh(new T.SphereGeometry(.046,24,16),new T.MeshBasicMaterial({color:0xfff9dd}))
bulb.position.copy(lamp.position);const ambient=new T.HemisphereLight(0xfffaf6,0xffeee0,1.75);scene.add(lamp,bulb,ambient)
const holder=box(scene,metal,1.19,1.84,2.22,.04,.12,.04)
const sun=new T.DirectionalLight(0xffffff,1);sun.position.set(-3,6,3);scene.add(sun)
const photo=document.querySelector('dialog img')
photo.decode().then(()=>{
 for(const [m,x,y,W,H] of [[green,4,300,87,190],[white,8,100,75,173],[stone,180,555,135,115],[gray,215,3,125,17]]){
 const c=m.map.image,ctx=c.getContext('2d');ctx.globalAlpha=.52;ctx.drawImage(photo,x,y,W,H,0,0,512,512);m.map.needsUpdate=true
 }
 render()
})
const osbMap=texture('#cea16b')
osbMap.wrapS=osbMap.wrapT=T.MirroredRepeatWrapping
osbMap.anisotropy=4
const osb=material(osbMap)
$('osb').decode().then(()=>{
 const c=osbMap.image
 c.getContext('2d').drawImage($('osb'),225,218,195,89,0,0,512,512)
 osbMap.needsUpdate=true
 render()
})
// Map every face in metres so that long walls and narrow edges share one flake scale.
function panelUV(mesh){
 const {position,normal,uv}=mesh.geometry.attributes
 for(let i=0;i<position.count;i++){
 const u=normal.getX(i)?position.getZ(i):position.getX(i)
 const v=normal.getY(i)?position.getZ(i):position.getY(i)
 uv.setXY(i,(u+1.63)/.7,(v+2.13)/.55)
 }
 uv.needsUpdate=true
}
const rack=group()
const edge=mat('#805333',true)
const shade=osb.clone();shade.color.set('#baa486')
const rackW=w-2*plinth,rackD=k-2*plinth
rack.position.set(plinth,0,plinth)
const timber=.045, beam=.070, board=.02
const levels=[.615,1.08,1.545]
const framing=group(rack)
function rail(x,y,z,width,height,depth){
 const part=box(framing,wood,x,y,z,width,height,depth)
 part.castShadow=true
 part.add(new T.LineSegments(new T.EdgesGeometry(part.geometry),new T.LineBasicMaterial({color:0x54351f})))
}
const gaps=[...levels,h].map((level,i)=>{
 const bottom=levels[i-1]??0,top=level-(i < levels.length ? board+beam : 0)
 return {center:(bottom+top)/2,cm:Math.round((top-bottom)*100+1e-8)}
})
for(const y of levels){
 const shelf=box(rack,[edge,edge,y<levels[2]?shade:osb,shade,edge,edge],rackW/2,y-board/2,rackD/2,rackW,board,rackD)
 panelUV(shelf);shelf.castShadow=true
 const outline=new T.LineSegments(new T.EdgesGeometry(shelf.geometry),new T.LineBasicMaterial({color:0x573418,transparent:true,opacity:.8}))
 shelf.add(outline)
}
const half=timber/2
for(const y of levels){
 const underside=y-board
 rail(rackW/2,underside-beam/2,rackD-half,rackW-2*timber,beam,timber)
 for(const x of [rackW/4+half/2,3*rackW/4-half/2])
  rail(x,underside-half,half,(rackW-3*timber)/2,timber,timber)
 for(const x of [half,rackW/3,2*rackW/3,rackW-half])
  rail(x,underside-half,rackD/2,timber,timber,rackD-2*timber)
}
for(const [i,y] of [...levels,h].entries()){
 const low=levels[i-1]??0,high=i<levels.length?y-board:y
 for(const z of [half,rackD-half])for(const x of [half,rackW-half,rackW/2]){
  if(z>half&&x===rackW/2)continue
  rail(x,(low+high)/2,z,timber,high-low,timber)
 }
}
for(const obj of ceiling.children)if(obj.geometry.type==='BoxGeometry')panelUV(obj)

// Illustrative sheet joints, independent of the original paint boundaries.
const seam=new T.MeshBasicMaterial({color:0x472b19})
const frames=[]
function border(parent,center,size){
 const g=group(parent)
 g.position.copy(center)
 const [X,Y,Z]=size
 const t=.008
 for(const s of [-1,1])for(const r of [-1,1]){
 box(g,seam,0,s*Y/2,r*Z/2,X+t,t,t)
 box(g,seam,s*X/2,0,r*Z/2,t,Y+t,t)
 box(g,seam,s*X/2,r*Y/2,0,t,t,Z+t)
 }
 frames.push(g)
}
const lining=walls.map(({g,len},i)=>{
 const face=group(g)
 const start=i===4?-finish:0,end=i===3?len+finish:len
 const sections=i===2?[[0,.28],[1.02,len]]:[[start,end]]
 for(const [left,right] of sections){
 const span=right-left
 const count=i===0?1:Math.ceil(span/1.25)
 for(let j=0;j<count;j++){
 const width=span/count,x=left+(j+.5)*width
 const panel=box(face,osb,x,(h+baseH)/2,.026,width,h-baseH,.012)
 panelUV(panel)
 border(face,V(x,(h+baseH)/2,.026),[width,h-baseH,.012])
 const supports=Math.ceil(width/.55)
 for(let a=0;a<=supports;a++)box(face,wood,x-width/2+.018+a*(width-.036)/supports,(h+baseH)/2,.01,.036,h-baseH,.02)
 }
 }
 if(i===2){
 const lintel=box(face,osb,.65,1.81,.026,.74,.18,.012)
 panelUV(lintel);border(face,lintel.position,[.74,.18,.012])
 }
 return face
})
for(const mesh of [...ceiling.children,...rack.children]){
 if(!mesh.isMesh||mesh.geometry.type!=='BoxGeometry'||mesh.geometry.parameters.width<.1)continue
 const {width,height,depth}=mesh.geometry.parameters
 border(mesh,V(0,0,0),[width,height,depth])
}

// Loose objects are independent of the built-in furniture.
const things={visible:false}, fittings=group(), contents=group(), bicycles=group(contents)
const paint=color=>new T.MeshStandardMaterial({color,roughness:.72})
const tyre=paint(0x171a20),steel=paint(0x9ca8b0),scarlet=paint(0xd43b26),gold=paint(0xf5aa21),ivory=paint(0xf8ecd5),sea=paint(0x17668a)
const bar=(parent,m,a,b,r=.009)=>{
 const delta=b.clone().sub(a)
 const obj=new T.Mesh(new T.CylinderGeometry(r,r,delta.length(),10),m)
 obj.position.lerpVectors(a,b,.5);obj.quaternion.setFromUnitVectors(V(0,1,0),delta.normalize())
 parent.add(obj);return obj
}
function ring(parent,m,p,r,t){
 const mesh=new T.Mesh(new T.TorusGeometry(r,t,8,56),m)
 mesh.rotation.y=Math.PI/2;mesh.position.copy(p);parent.add(mesh)
}
function detailed(g,m,x,y,z,X,Y,Z){
 const part=box(g,m,x,y,z,X,Y,Z)
 part.add(new T.LineSegments(new T.EdgesGeometry(part.geometry),new T.LineBasicMaterial({color:0x39291d,transparent:true,opacity:.64})))
 return part
}
const L=n+finish,R=w-finish
const displayY=h-.3
function ledge(side,z0,z1,depth=.2,offset=0){
 const x=side===L?L+offset+depth/2:R-offset-depth/2
 detailed(fittings,oak,x,displayY-.011,(z0+z1)/2,depth,.022,z1-z0)
}
ledge(R,.80,2.06);ledge(R,2.12,2.78);ledge(R,2.06,2.12,.15,.05)
const centers=[1.12,2.19]
for(const z of [.87,1.65,2.72]){
 bar(fittings,metal,V(R,1.435,z),V(R-.164,1.575,z),.008)
}
function bike(z,color){
 const g=group(bicycles)
 g.position.set(L+.125,0,z)
 const p=(y,s=0,x=0)=>V(x,y,s)
 const tube=(a,b,m=color,r=.015)=>bar(g,m,a,b,r)
 for(const y of [.39,1.40]){
 ring(g,tyre,p(y),.315,.024);ring(g,steel,p(y),.288,.008)
 for(let j=0;j<18;j++){
 const angle=j*Math.PI/9
 tube(p(y,0,j%2?.024:-.024),p(y+.287*Math.sin(angle),.287*Math.cos(angle)),steel,.002)
 }
 tube(p(y,0,-.045),p(y,0,.045),tyre,.017)
 }
 const rear=p(.39),hub=p(.80,.065),seat=p(.69,.50),head=p(1.255,.475),fork=p(1.30,.32)
 tube(rear,hub);tube(rear,seat);tube(hub,seat);tube(seat,head);tube(head,fork);tube(fork,hub,color,.023)
 for(const dx of [-.038,.038])tube(p(1.4,0,dx),fork,tyre,.012)
 tube(seat,p(.64,.615),steel)
 box(g,tyre,0,.655,.615,.12,.215,.046).rotation.x=-.09
 tube(head,p(1.29,.575),tyre);tube(p(1.29,.575),p(1.36,.59),tyre)
 tube(p(1.36,.27),p(1.36,.69),tyre,.014)
 for(const s of [.31,.65])tube(p(1.36,s-.04),p(1.36,s+.04),color,.019)
 ring(g,tyre,p(.8,.065,.038),.082,.011)
 for(const sign of [-1,1]){
 tube(p(.8,.065,.05*sign),p(.8+sign*.145,.065,.05*sign),steel)
 box(g,tyre,sign*.075,.8+sign*.145,.065,.05,.035,.08)
 tube(p(.39,sign*.035,.04),p(.80,.065+sign*.082,.04),tyre,.004)
 }
 const hookZ=z-.085
 detailed(bicycles,metal,L+.016,1.766,hookZ,.032,.15,.067)
 bar(bicycles,metal,V(L,1.80,hookZ),V(L+.198,1.8,hookZ),.014)
 bar(bicycles,metal,V(L+.198,1.80,hookZ),V(L+.198,1.675,hookZ),.014)
 bar(bicycles,metal,V(L+.198,1.675,hookZ),V(L+.088,1.675,hookZ),.014)
}
bike(centers[0],sea);bike(centers[1],scarlet)
function packageBox(x,y,z,width,height,depth,tree=false){
 detailed(contents,paper,x,y+height/2,z,width,height,depth)
 box(contents,frame,x,y+height+.002,z,.046,.004,depth)
 box(contents,frame,x,y+height/2,z+depth/2+.002,.046,height,.004)
 box(contents,ivory,x+width*.23,y+height*.64,z+depth/2+.003,.126,.08,.004)
 if(tree){
 for(let j=0;j<3;j++){
 const cone=new T.Mesh(new T.ConeGeometry(.071-.012*j,.09,12),paint(0x205433))
 cone.position.set(x-.32,y+.075+j*.044,z+depth/2+.004);cone.scale.z=.04;contents.add(cone)
 }
 box(contents,dark,x-.32,y+.034,z+depth/2+.004,.013,.041,.006)
 }
}
packageBox(.91,0,.405,.45,.45,.45)
packageBox(.84,levels[2],.39,1.18,.266,.43,true)
// Workbench and open storage
const benchY=1.00,legHeight=benchY-.04,benchDepth=.25
const benchStart=d/Math.ceil(d/1.25),benchEnd=d-finish-.05
const benchLength=benchEnd-benchStart,workZ=(benchStart+benchEnd)/2
detailed(fittings,oak,R-benchDepth/2,benchY-.02,workZ,benchDepth,.04,benchLength)
for(const z of [benchStart+.03,benchEnd-.03])for(const x of [R-benchDepth+.025,R-.05])box(fittings,wood,x,legHeight/2,z,.036,legHeight,.036)
for(const y of [.15,.5])detailed(fittings,wood,R-.13,y,workZ,.23,.025,benchLength-.096)
for(const [y,z,m] of [[.162,1.84,sea],[.162,2.28,tyre],[.512,1.85,scarlet]]){
 detailed(contents,m,R-.14,y+.086,z,.208,.17,.35)
 box(contents,steel,R-.246,y+.108,z,.006,.032,.107)
}
box(contents,tyre,R-.17,benchY+.025,1.82,.1,.05,.14)
box(contents,sea,R-.17,benchY+.106,1.84,.058,.14,.064)
box(contents,sea,R-.17,benchY+.177,1.82,.084,.084,.18)
bar(contents,metal,V(R-.17,benchY+.177,1.91),V(R-.17,benchY+.177,1.98),.029)
// Small brick models. Local z runs along each ledge.
function model(x,z){
 const g=group(contents);g.position.set(x,displayY,z);return g
}
function brick(g,m,y,z,X,Y,Z,x=0){
 box(g,m,x,y,z,X,Y,Z)
 const count=Math.floor(Z/.027)
 for(let i=0;i<count;i++)bar(g,m,V(x,y+Y/2,z+(i-(count-1)/2)*.027),V(x,y+Y/2+.006,z+(i-(count-1)/2)*.027),.008)
}
const ship=model(R-.104,1.065)
brick(ship,wood,.027,0,.12,.05,.38);brick(ship,tyre,.062,0,.136,.028,.46)
brick(ship,scarlet,.085,-.15,.13,.052,.1)
for(const z of [-.12,.026,.157]){
 const top=z===.026?.271:.231
 bar(ship,tyre,V(0,.05,z),V(0,top,z),.006)
 for(const y of [.124,.185]){
 if(z>.15&&y>.15)continue
 box(ship,ivory,-.01,y,z,.013,.054,.108).rotation.x=.14
 box(ship,scarlet,-.019,y,z,.005,.052,.018).rotation.x=.14
 }
 box(ship,tyre,0,top-.014,z-.03,.009,.029,.059)
}
function fighter(x,z){
 const g=model(x,z)
 brick(g,steel,.043,0,.061,.05,.32)
 brick(g,sea,.079,.045,.047,.035,.082)
 for(const s of [-1,1])for(const t of [-1,1]){
 const wing=box(g,ivory,s*.051,.067+t*.023,-.055,.10,.012,.111)
 wing.rotation.z=s*t*.45
 bar(g,scarlet,V(s*.087,.067+t*.04,-.134),V(s*.087,.067+t*.04,.076),.008)
 }
}
fighter(R-.104,1.51)
function walker(x,z){
 const g=model(x,z), joint=paint(0x505762), armor=paint(0xc2c8ce)
 // Four articulated legs with staggered feet and round hinge plates.
 for(const side of [-1,1])for(const end of [-1,1]){
  const X=side*.039,hip=end*.061,knee=hip+side*end*.015,foot=hip+side*end*.026
  box(g,joint,X,.01,foot,.05,.02,.057)
  box(g,steel,X,.026,foot,.036,.016,.04)
  bar(g,armor,V(X,.03,foot),V(X,.09,knee),.013)
  bar(g,steel,V(X,.09,knee),V(X,.159,hip),.016)
  for(const [y,Z,r] of [[.09,knee,.018],[.156,hip,.022]]){
   bar(g,joint,V(X-.019,y,Z),V(X+.019,y,Z),r)
   bar(g,armor,V(X+side*.019,y,Z),V(X+side*.024,y,Z),r*.65)
  }
 }
 box(g,joint,0,.169,0,.084,.041,.17)
 box(g,steel,0,.211,0,.118,.07,.198)
 for(const side of [-1,1]){
  for(const Z of [-.065,0,.065])box(g,armor,side*.061,.211,Z,.009,.062,.059)
  box(g,steel,side*.048,.248,0,.039,.013,.19).rotation.z=-side*.55
 }
 brick(g,armor,.256,0,.076,.015,.177)
 bar(g,joint,V(0,.205,.09),V(0,.195,.147),.024)
 brick(g,steel,.195,.164,.08,.052,.071)
 box(g,tyre,0,.203,.201,.074,.013,.006)
 box(g,scarlet,0,.203,.205,.052,.005,.003)
 for(const side of [-1,1])bar(g,joint,V(side*.022,.176,.19),V(side*.022,.176,.238),.006)
}
walker(R-.104,1.825)
const crane=model(R-.11,2.34)
brick(crane,scarlet,.055,0,.126,.056,.35);brick(crane,gold,.114,-.111,.12,.07,.098)
for(const x of [-.063,.063])for(const z of [-.135,-.06,.09,.146])ring(crane,tyre,V(x,.033,z),.022,.011)
for(const x of [-.027,.027]){
 bar(crane,scarlet,V(x,.111,-.05),V(x,.256,.247),.016)
 bar(crane,scarlet,V(x,.156,-.05),V(x,.256,.247),.009)
}
bar(crane,tyre,V(0,.25,.23),V(0,.12,.23),.004)
box(crane,gold,0,.105,.23,.037,.034,.025)
for(const z of [2.695]){
 const g=model(R-.10,z)
 brick(g,scarlet,.037,0,.095,.065,.11);brick(g,ivory,.097,0,.08,.058,.08)
 brick(g,sea,.14,0,.072,.03,.075)
}

const wiring=group(), proposed=group(wiring)
const blue=new T.MeshBasicMaterial({color:0x46ddff}), ink=new T.MeshBasicMaterial({color:0x082736})
const shell=new T.MeshBasicMaterial({color:0xfffaf2}),red=new T.MeshBasicMaterial({color:0xef4c38})
const source=V(w-finish-.024,benchY+.15,2.09)
const center=V((w+n)/2,h-.015,(k+d)/2)
const pull=V(1.47,h-.015,d-.115)
const rise=V(source.x,center.y,source.z),turn=V(pull.x,center.y,source.z)
const overlay=document.createElementNS('http://www.w3.org/2000/svg','svg')
overlay.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;stroke:none'
view.append(overlay)
const routes=[]
const route=(parent,...pts)=>{
 const line=document.createElementNS(overlay.namespaceURI,'polyline')
 line.setAttribute('fill','none');line.setAttribute('stroke','#50e6ff');line.setAttribute('stroke-width','2.5')
 overlay.append(line);routes.push({parent,line,pts})
 for(let i=1;i<pts.length;i++){
 const a=pts[i-1],b=pts[i],delta=b.clone().sub(a)
 const size=delta.clone().set(Math.abs(delta.x),Math.abs(delta.y),Math.abs(delta.z))
 const mid=a.clone().lerp(b,.5)
 box(parent,ink,...mid,size.x+.027,size.y+.027,size.z+.027)
 }
}
route(proposed,V(source.x,source.y+.06,source.z),rise,turn,pull,V(center.x,center.y,pull.z),center)
const oldWire=group(wiring)
const doorCorner=V(w-.115,h-.095,d-.08)
const plug=group(oldWire)
box(plug,shell,0,0,0,.086,.066,.066)
box(plug,metal,-.05,0,0,.02,.032,.032)
const lead=new T.Mesh(new T.BufferGeometry(),new T.MeshStandardMaterial({color:0xfff9e4}))
oldWire.add(lead)
function connect(on){
 plug.position.set(w-.095,on ? .79:1.02,on?source.z:d-.17)
 const end=plug.position.clone().add(V(-.06,0,0))
 const curve=new T.CatmullRomCurve3([V(1.19,h-.01,2.22),V(w-.145,h-.075,2.35),doorCorner,
 V(w-.115,1.6,d-.09),on?V(w-.145,.99,2.61):V(w-.17,.81,d-.09),
 on?V(w-.21,.73,2.24):V(w-.23,.79,d-.15),end])
 lead.geometry.dispose()
 lead.geometry=new T.TubeGeometry(curve,64,.011,10,false)
}
function socket(parent,p,m){
 const g=group(parent);g.position.copy(p);socket.body=g
 box(g,m,0,0,0,.048,.13,.13)
 box(g,shell,-.027,0,0,.014,.094,.094)
 for(const z of [-.019,.019])box(g,ink,-.036,0,z,.01,.015,.012)
}
socket(wiring,source,red)
box(proposed,shell,...pull,.09,.047,.09)
const cord=box(proposed,ink,pull.x,1.55,pull.z,.012,.66,.012)
const grip=box(proposed,blue,pull.x,1.22,pull.z,.042,.09,.042)
const pullButton=document.createElement('button')
pullButton.className='label pull';pullButton.title='Потягни вниз або натисни, щоб перемкнути світло'
pullButton.tabIndex=-1
pullButton.setAttribute('aria-hidden','true')
view.append(pullButton)
let lit=false,dragY=null
function setLight(on){
 lit=on
 connect(on)
 socket.body.position.y=after?source.y:.79
 socket.body.position.x=source.x+(after?0:finish)
 lamp.intensity=on?(after?1.15:1.6):0
 bulb.material.color.setHex(on?0xfff9dd:0x89898b)
 sun.intensity=on?1:.34
 ambient.intensity=on?1.75:.65
 $('light').setAttribute('aria-checked',String(on))
 pullButton.setAttribute('aria-label',after?(on?'Світло ON':'Світло OFF'):(on?'Вийняти вилку':'Вставити вилку'))
 pullButton.textContent=pullButton.getAttribute("aria-label")
 pullButton.title=after?'Потягни вниз або натисни, щоб перемкнути світло':'Живлення через подовжувач'
 pullButton.setAttribute('aria-pressed',String(on))
}
function stretch(t){
 grip.position.y=1.22-t
 cord.scale.y=1+t/.66;cord.position.y=1.55-t/2
 render()
}
pullButton.onpointerdown=e=>{dragY=e.clientY;pullButton.setPointerCapture(e.pointerId)}
pullButton.onpointermove=e=>{if(after&&dragY!==null)stretch(T.MathUtils.clamp((e.clientY-dragY)/180,0,.18))}
pullButton.onpointerup=()=>{dragY=null;stretch(0);setLight(!lit);render()}
pullButton.onpointercancel=()=>{dragY=null;stretch(0)}
pullButton.onclick=e=>{if(!e.detail){setLight(!lit);render()}}

let after=false,topView=false
function select(i){
 after=!!i
 proposed.visible=after;oldWire.visible=!after
 lamp.position.copy(after?V(center.x,h-.099,center.z):V(1.19,1.73,2.22))
 bulb.position.copy(lamp.position)
 holder.position.copy(lamp.position);holder.position.y=after?h-.03:1.84;holder.scale.y=after?.5:1
 setLight(lit)
 walls.forEach(({g,bases},i)=>{
 for(const obj of g.children){
 if(bases.includes(obj))continue
 if(i===2&&obj.material===dark){obj.position.z=after?finish:0;continue}
 obj.visible=obj===lining[i]?after:!after
 }
 })
 frames.forEach(frame=>frame.visible=after)
 rack.visible=after
 ceiling.children.forEach((o,j)=>{o.material=after?osb:gray;o.visible=!after||o.geometry.type==='BoxGeometry'})
 fittings.visible=after
 $('before').setAttribute('aria-pressed',String(!i));$('after').setAttribute('aria-pressed',String(!!i))
 $('before').parentElement.classList.toggle('after',after)
 render()
}
const labels=[]
function label(text,cls=''){
 const el=document.createElement('span');el.className='label '+cls;el.textContent=text;view.append(el);return el
}
const fmt=v=>v.toLocaleString('uk-UA',{maximumFractionDigits:2})
const lineMat=new T.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.84,depthTest:false})
function ruler(text){
 const line=new T.LineSegments(new T.BufferGeometry(),lineMat);marks.add(line);line.frustumCulled=false
 const el=label(text)
 return (p,q,t,hidden=false)=>{
 line.visible=!hidden;el.hidden=hidden||!marks.visible
 line.geometry.setFromPoints([p,q,p.clone().add(t),p.clone().sub(t),q.clone().add(t),q.clone().sub(t)])
 place(el,p.clone().lerp(q,.5))
 }
}
const rulers=walls.map(({len},i)=>ruler(fmt(len)+' м'))
const height=ruler('1,9 м'),surface=label(fmt(Math.round(area*10)/10)+' м²','area')
function place(el,p,below=0){
 const pt=p.project(camera)
 if(el.hidden)return
 const width=el.offsetWidth,H=el.offsetHeight
 const x=T.MathUtils.clamp((pt.x+1)*view.clientWidth/2,width/2+2,view.clientWidth-width/2-2)
 let y=(1-pt.y)*view.clientHeight/2+below
 const overlaps=v=>placed.some(r=>Math.abs(x-r.x)<(width+r.width)/2+4&&Math.abs(v-r.y)<(H+r.H)/2+4)
 for(let j=1;j<10&&overlaps(y);j++)y+=(j%2?1:-1)*j*(H+5)
 y=T.MathUtils.clamp(y,H/2+1,view.clientHeight-H/2-1)
 placed.push({x,y,width,H})
 el.style.left=x+'px';el.style.top=y+'px'
}
const rackLabels=gaps.map(g=>g.cm+' см').map(t=>label(t,'shelf'))
const aisle=ruler(Math.round((R-L-benchDepth-.20)*100)+" см")
const placed=[]
function render(){
 placed.length=0
 storage.visible=!after&&things.visible
 contents.visible=after&&things.visible
 camera.updateMatrixWorld()
 // Reserve the cord control first so dimension labels move around it.
 pullButton.hidden=!wiring.visible
 const anchor=(after?grip:plug).position.clone()
 anchor.y-=grip.geometry.parameters.height/2
 if(mobileLayout.matches){place(pullButton,anchor,-3);placed.length=0}
 else place(pullButton,anchor,12+pullButton.offsetHeight/2)
 const dir=camera.position.clone().sub(controls.target)
 topView=controls.getPolarAngle()<.04
 walls.forEach(({g,nx,nz},i)=>{
 g.visible=topView||nx*dir.x+nz*dir.z<0
 const y=g.visible?h+.03:0
 const end=j=>V(points[j][0]+nx*.16,y,points[j][1]+nz*.16)
 rulers[i](end(i),end((i+1)%6),V(nx*.035,0,nz*.035))
 })
 aisle(V(L+.20,benchY,2.15),V(R-benchDepth,benchY,2.15),V(0,0,.04),!after||!topView||ceiling.visible)
 height(V(w+.16,0,d+.14),V(w+.16,h,d+.14),V(.05,0,0),topView)
 surface.hidden=!marks.visible;place(surface,V(1,ceiling.visible?h:0,1.68))
 rackLabels.forEach((el,i)=>{
 el.hidden=!after||!marks.visible||ceiling.visible||(topView&&i<gaps.length)
 place(el,V(dir.x>0?w-plinth-half-.13:plinth+half+.13,gaps[i].center,k-plinth+.02))
 })
 overlay.style.display=wiring.visible?'block':'none'
 for(const {line,pts,parent} of routes){
 line.style.display=parent.visible?'block':'none'
 line.setAttribute('points',pts.map(p=>{
 const q=p.clone().project(camera)
 return [(1+q.x)*view.clientWidth/2,(1-q.y)*view.clientHeight/2].join(',')
 }).join(' '))
 }
 renderer.render(scene,camera)
}
// Look across the open side toward the rack and the workbench.
controls.target.set(w/2,h/2,d/2)
camera.position.copy(controls.target).add(V(-5.02,2.37,5))
controls.update()
controls.saveState()
function reset(){
 controls.reset()
 render()
}
function resize(){
 const W=view.clientWidth,H=view.clientHeight
 renderer.setSize(W,H)
 const scale=Math.max(3.9/Math.max(1,W-(compact.matches?12:64)),4.25/Math.max(1,H-(compact.matches?12:40)))/2
 Object.assign(camera,{left:-W*scale,right:W*scale,top:H*scale,bottom:-H*scale})
 camera.updateProjectionMatrix();render()
}
$('before').onclick=()=>select(0);$('after').onclick=()=>select(1)
marks.visible=things.visible=ceiling.visible=false
wiring.visible=true
for(const [id,item] of [['dims',marks],['things',things],['roof',ceiling],['wires',wiring]])$(id).onclick=()=>{$(id).setAttribute('aria-checked',String(item.visible=!item.visible));render()}
const menu=$('menu')
const mobileLayout=matchMedia('(max-width:780px), (pointer:coarse) and (max-height:480px)')
const header=document.querySelector('header'),footer=document.querySelector('footer')
const mode=menu.querySelector('.mode'),layers=menu.querySelector('.layers'),actions=menu.querySelector('.actions')
// Reserve 242px for both toolbars and keep at least 358px for the room.
const fitsControls=matchMedia('(min-width:350px) and (min-height:600px)')
function arrangeControls(){
 const mobile=mobileLayout.matches
 const inline=mobile&&fitsControls.matches
 const collapsed=mobile&&!inline
 if(menu.open)menu.close()
 document.body.classList.toggle('mobile',mobile)
 document.body.classList.toggle('inline',inline)
 document.body.classList.toggle('desktop',!mobile)
 footer.hidden=collapsed
 $('photos').classList.toggle('glass',!collapsed)
 pullButton.tabIndex=mobile?-1:0
 pullButton.setAttribute('aria-hidden',String(mobile))
 if(collapsed){
 menu.insertBefore(mode,actions);menu.insertBefore(layers,actions)
 actions.append($('photos'),$('reset'))
 }else{
 header.append(mode,$('photos'))
 footer.prepend(layers)
 const resetParent=inline?layers:$('resetBar')
 resetParent.append($('reset'))
 }
 resize()
}
mobileLayout.addEventListener('change',arrangeControls)
fitsControls.addEventListener('change',arrangeControls)
arrangeControls()
$('openMenu').onclick=()=>menu.showModal()
$('dismiss').onclick=()=>menu.close()
menu.onclick=e=>{
 if(e.target!==menu)return
 const r=menu.getBoundingClientRect()
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)menu.close()
}
$('light').onclick=()=>{setLight(!lit);render()}
$('reset').onclick=()=>{reset();menu.close()}
renderer.domElement.addEventListener('wheel',e=>{
 if(e.ctrlKey||!e.deltaY)return
 e.preventDefault()
 const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?view.clientHeight:1)
 const orbit=new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target))
 orbit.phi=T.MathUtils.clamp(orbit.phi+delta*.003,.00001,controls.maxPolarAngle)
 camera.position.setFromSpherical(orbit).add(controls.target)
 controls.update()
},{passive:false})
$('photos').onclick=()=>{menu.close();$('gallery').showModal()}
$('close').onclick=()=>$('gallery').close()
let pendingFrame=0
controls.addEventListener('change',()=>{
 if(!pendingFrame)pendingFrame=requestAnimationFrame(()=>{pendingFrame=0;render()})
})
resize();select(0);new ResizeObserver(resize).observe(view)