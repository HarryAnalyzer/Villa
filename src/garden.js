import * as T from 'three'
import { rand, tau } from './materials.js'
import { water } from './atmosphere.js'
import { farm, playground, carport } from './grounds.js'
import { planting, backdrop } from './planting.js'

export function garden(w) {
  const {box,part,M,block,shadow}=w
  const {tree,crown,flower}=planting(w)
  backdrop(w.scene)
  // Ground surrounding the footprint, leaving the stairwell and the pond open.
  box(0,-.15,-49,148,.27,70,M.lawn)
  box(0,-.15,43,148,.27,60,M.lawn)
  for(const s of [-1,1]) box(s*42,-.15,-7,64,.27,14,M.lawn)
  box(-35.9,-.15,6.5,76.2,.27,13,M.lawn)
  box(40.7,-.15,6.5,66.6,.27,13,M.lawn)
  box(4.8,-.15,3.55,5.2,.27,7.1,M.lawn)
  box(4.8,-.15,12.15,5.2,.27,1.7,M.lawn)
  for(let j=0;j<19;j++) {
    const z=3.67+j*.94
    box(0,.005,z,2.62,.068,.875,M.tile)
    for(const s of [-1,1]) box(s*1.44,.012,z,.16,.076,.92,M.lime)
  }
  for(let j=0;j<4;j++)box(8.55,.014,5.79+j*.735,1.02,.05,.68,M.stone)
  box(9.39,.014,7.995,.63,.05,.68,M.stone)
  for(const s of [-1,1]) {
    for(let j=0;j<10;j++)box(s*(2.2+j*1.28),.002,4.6,1.2,.04,1.75,M.stone)
    for(let j=0;j<6;j++)box(s*11.78,.004,3.48-j*1.22,1.74,.043,1.15,M.stone)
    for(let j=0;j<9;j++)box(s*(2.2+j*1.19),.004,13.54,1.11,.044,1.49,M.tile)
    for(const z of [3.05,6.3,10.9,15.9,19.3]) {
      const x=1.79*s
      box(x,.34,z,.14,.69,.14,M.dark);box(x,.68,z,.17,.14,.17,M.light)
      box(x,.778,z,.19,.052,.19,M.dark);block(x,z,.17,.17)
    }
    box(s*22.89,.7,0,.26,1.4,42.5,M.lime)
    box(0,.7,s*20.91,45.6,1.4,.25,M.lime)
    for(let j=0;j<23;j++) {
      const x=j*2-22
      crown(x,1.1,s*21.44,1.94+rand(),0x4a6134,13)
      crown(s*23.3,1.1,x,1.9+rand(),0x4f6943,13)
    }
  }
  for(const [x,z,h,rose] of [[-6.88,8.48,6.7,true],[-10.61,2.58,5.9],[7.48,6.35,5.85],[16.36,5.86,5.62,true],
    [-4.74,16.91,6.72],[6.8,17.7,5.85,true],[-19.5,15,6.8],[18.7,15,7.4],[-18,-16,7],[-12,-15,5],
    [-6,-17,5.5,true],[0,-18.55,7.3],[7,-17.78,6],[14,-18.3,6.35],[20,-16.3,6.3]])tree(x,z,h,rose)
  for(let j=0;j<78;j++) {
    const a=j*2.399,r=34+rand()*23,h=5+rand()*9
    const x=Math.sin(a)*r,z=Math.cos(a)*r
    w.cyl(x,h*.31,z,.22,h*.62,M.bark)
    crown(x,h*.53,z,h*.47,j%2?0x334a30:0x435e42,12)
  }
  // Layer low clipped hedges, flowers and tapered grasses near the walking paths.
  function border(x,z,n,dx,dz) {
    for(let i=0;i<n;i++) {
      const bx=x+dx*i,bz=z+dz*i
      const h=.26+rand()*.23
      crown(bx,.165,bz,h+.13,i%2?0x587536:0x476335,13)
      shadow(bx,0,bz,1.45,1.18)
      for(let j=0;j<6;j++) {
        const a=j*2.42+rand()
        const u=bx+.26*Math.sin(a),v=bz+.27*Math.cos(a)
        part('leaf',u,.21,v,.019,.31,.034,M.leaves,[.57,a,0],null,0x829344)
        const tint=[0xe4a584,0xf6dfc6,0xfdf8ea,0xa493bf][Math.floor(i/3)%4]
        flower(u,h+.14+rand()*.16,v,tint)
      }
    }
    block(x+dx*(n-1)/2,z+dz*(n-1)/2,.6+Math.abs(dx)*(n-1),.55+Math.abs(dz)*(n-1))
  }
  for(const s of [-1,1]) {
    border(3.42*s,2.44,13,.49*s,0)
    border(2.65*s,15.33,14,.49*s,0)
    border(2.3*s,5.87,9,.53*s,0)
    border(2.3*s,12.06,10,.53*s,0)
  }
  border(-2.26,6.44,11,0,.48)
  border(-9.38,6.45,11,0,.48)
  for(let i=0;i<5;i++) {
    const x=-5.94+i*.59
    box(x,.018,8.38,.5,.035,1.35,M.tile)
  }
  for(const [x,z] of [[-9.18,10.62],[-4.8,10.52],[8.47,10.88],[10.86,2.74],[-11,6.5],[9.6,16]]) {
    w.cyl(x,1.25,z,.059,2.49,M.bark)
    for(let j=0;j<8;j++)crown(x,.31+j*.34,z,.69-j*.053,0x365730,14)
    block(x,z,.99,.99);shadow(x,0,z,2.3,2.3)
  }
  pond(w);gazebo(w);farm(w);playground(w);carport(w)
}

function pond(w) {
  const {box,part,M,block,group,ball,ticks,action}=w
  const x=4.8,z=9.2
  // Recessed oval basin and stones around the spillway.
  box(x,-.425,z,5.32,.16,4.31,0x426a61)
  for(let i=0;i<4;i++)for(const s of [-1,1])for(const f of [-1,1]) {
    const dx=1.96+i*.22
    box(x+dx*s,-.075,z+(1.96-.17*i)*f,.38,.13,.41+.3*i,M.lawn)
  }
  part('disk',x,-.27,z,2.54,.22,2.04,0x36767b)
  water(w,x,.053,z,5.27,4.24,0x148480,true,.39)
  for(let j=0;j<42;j++) {
    const a=j*tau/42, r=.26+rand()*.18
    part('cluster',x+2.54*Math.cos(a),.055,z+2.04*Math.sin(a),r,.125+rand()*.22,r*.88,M.boulder,[.22,a,.16],null,[0xe8ddd3,0xf2eddf,0xc5cbd7][j%3])
  }
  block(x,z,5.22,3.73)
  for(let j=0;j<13;j++) {
    const a=j*2.42
    part('cluster',6.48+Math.cos(a)*(.9-j*.054),.15+j*.087,8.87+Math.sin(a)*(.96-j*.046),.56,.39,.5,M.boulder,[a*.24,a,.11])
  }
  const flow=new T.MeshPhysicalMaterial({color:0xc4d9d6,roughness:.1,metalness:.19,transparent:true,opacity:.36,depthWrite:false})
  for(let j=0;j<6;j++) {
    const path=new T.CatmullRomCurve3([new T.Vector3(6.68,1.53,8.8),new T.Vector3(6,1.42,8.86),new T.Vector3(5.6,1.03,8.96),new T.Vector3(5.47,.036,9)])
    const ribbon=new T.Mesh(new T.TubeGeometry(path,18,.055+rand()*.035,7,false),flow)
    ribbon.position.z=(j-2.5)*.098;w.scene.add(ribbon)
  }
  const spray=group(5.44,.06,9)
  for(let i=0;i<26;i++)ball(Math.sin(i)*.23,0,Math.cos(i)*.41,.023,.05,.027,flow,0,spray)
  const food=group(3.65,.073,9.5)
  for(let i=0;i<19;i++)ball(rand()-.5,0,rand()-.5,.023,.016,.023,0xf4c078,0,food)
  let feeding=0,near=0
  const fish=[]
  for(let i=0;i<9;i++) {
    const f=group(x,0,z),tint=[0xff701f,0xffc02b,0xfff3da][i%3]
    ball(0,0,0,.087,.066,.217,tint,0,f)
    ball(0,.021,.07,.077,.053,.094,i%2?0xff6030:0xffefd6,0,f)
    part('cone',0,0,-.236,.091,.165,.039,tint,[Math.PI/2,0,0],f)
    fish.push(f)
  }
  action(x,.2,z,4.2,()=> 'غذا دادن به ماهی‌ها',()=>{feeding=6;return 'ماهی‌ها برای غذا جمع می‌شوند'})
  ticks.push((t,dt)=>{
    feeding=Math.max(0,feeding-dt);food.visible=feeding>0
    near=T.MathUtils.damp(near,food.visible?1:0,1.65,dt)
    spray.children.forEach((d,i)=>d.position.y=.25*Math.abs(Math.sin(i+t*6)))
    fish.forEach((f,i)=>{
      const a=t*(.46+i*.032)+i*2.41,r=1.19+i*.087-near*1.05
      f.position.set(x-1.14*near+Math.sin(a)*r,-.037+.019*Math.sin(t+i),z+.3*near+Math.cos(a)*r*.78)
      f.rotation.y=a+Math.PI/2+.12*Math.sin(t*9+i)
      f.children[2].rotation.z=.31*Math.sin(t*9+i)
    })
  })
  for(let i=0;i<10;i++) {
    const a=.73+i*.12
    part('disk',x+Math.cos(a)*2,.07+i*.001,z+Math.sin(a)*1.62,.14,.012,.12,0x538137)
    if(i%3===0)ball(x+Math.cos(a)*2,.12,z+Math.sin(a)*1.62,.081,.059,.081,0xffa7b1)
  }
}

function gazebo(w) {
  const {box,round,cyl,beam,part,shadow,M,block,action,light}=w
  const x=11.8,z=8
  box(x,.031,z,5.65,.082,5.65,M.oak);shadow(x,.082,z,7.6,7.5)
  for(const s of [-1,1]) {
    box(x+s*2.52,2.95,z,.19,.27,5.8,M.walnut)
    box(x,2.95,z+s*2.52,5.8,.27,.19,M.walnut)
    for(const f of [-1,1]) {
      const X=x+s*2.52,Z=z+f*2.52
      box(X,1.48,Z,.25,2.96,.25,M.cedar);block(X,Z,.28,.28)
      beam([X,2.05,Z],[X-s*.81,2.9,Z],.078,M.walnut)
      beam([X,2.05,Z],[X,2.9,Z-f*.81],.078,M.walnut)
      beam([X,3.04,Z],[x,4.22,z],.09,M.walnut)
    }
    round(x, .43,z+s*1.87,3.69,.69,.86,M.fabric)
    round(x, .95,z+s*2.27,3.69,.79,.14,0x436456)
    block(x,z+s*1.98,3.7,1.01)
  }
  part(new T.ConeGeometry(4.35,1.53,4),x,3.81,z,1,1,1,0x40584f,Math.PI/4)
  for(let i=0;i<15;i++)box(x-2.68+i*.38,3.02,z,.1,.11,5.78,M.cedar)
  cyl(x,.41,z,.23,.82,M.walnut);cyl(x,.81,z,.82,.099,M.stone);block(x,z,1.48,1.48)
  cyl(x,2.53,z,.32,.38,M.light);cyl(x,2.89,z,.013,.62,M.brass)
  const lamp=light(x,2.28,z,0xffb667,0,6)
  action(x,1,z,2.89,()=>lamp.intensity?'خاموش کردن چراغ آلاچیق':'روشن کردن چراغ آلاچیق',()=>{lamp.intensity=lamp.intensity?0:18})
}