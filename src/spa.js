import * as T from 'three'
import { stair, lower as y, pool, tub } from './walk.js'
import { tau, rand } from './materials.js'
import { water } from './atmosphere.js'

export function spa(w,door,art) {
  const {box,beam,cyl,ball,round,M,block,action,light,ticks,group,part}=w
  const {left,right,top,bottom}=stair
  const mid=(left+right)/2,run=top-bottom
  for(let i=0;i<20;i++) {
    const z=top-run*(i+.5)/20, step=y*(i+1)/20
    box(mid,step-.1,z,2.1,.2,run/20+.01,M.stone)
    box(mid,step+.001,z+.128,2.03,.009,.022,M.brass)
    if(i%3===0)box(left+.085,step+.2,z,.04,.043,.18,M.light)
  }
  for(const x of [left,right]) {
    box(x,y/2,(top+bottom)/2,.13,-y,run,M.lime)
    beam([x,.93,top],[x,y+.93,bottom],.045,M.brass)
    if(x===left) {
      box(x,.55,(top+bottom)/2,.065,1.1,run,M.pane)
      box(x,1.1,(top+bottom)/2,.08,.065,run,M.walnut)
    }
  }
  box(mid,.55,bottom,2.1,1.1,.05,M.pane)
  box(mid,1.1,bottom,2.1,.062,.08,M.walnut)
  box(mid,y/2,top,2.1,-y,.1,M.wall)
  box(right+.05,y/2,-7,.13,-y,14,M.tile)
  box(-9.92,y/2,-7,.15,-y,14,M.lime)
  for(const z of [-13.94,-.06])box(0,y/2,z,20,-y,.12,M.lime)
  // A recessed tiled shell keeps the pool clear all the way to the bottom.
  const {x:px,z:pz,d:pd,w:pw}=pool
  const deck=(x,z,width,depth)=>box(x,y-.76,z,width,1.52,depth,M.tile)
  deck(-9.125,-7,1.75,14);deck(4.875,-7,10.25,14)
  deck(px,-11.75,8,4.5);deck(px,-1.75,8,3.5)
  box(px,y-1.42,pz,pw,.11,pd,M.pool)
  for(const sign of [-1,1]) {
    box(px+sign*4,y-.68,pz,.048,1.36,pd,M.pool)
    box(px,y-.68,pz+sign*3,pw,1.36,.048,M.pool)
    box(px+sign*4.12,y+.04,pz,.29,.08,6.6,M.stone)
    box(px,y+.04,pz+sign*3.12,pw,.08,.29,M.stone)
    box(px+sign*3.3,-.25,pz,.087,.055,9.65,M.light)
    for(let j=0;j<3;j++) box(px+sign*3.93,y-.26,pz+2-j*2,.024,.085,.25,M.light)
  }
  for(let j=0;j<5;j++)box(-.39-j*.27,y-.18-j*.21,-8,.29,.21,1.85,M.pool)
  water(w,px,y-.112,pz,pw,pd,0x0ba9bd,false,.58)
  light(px,y+2,pz,0x75ebff,24,9)
  light(5.6,y+2.7,-8,0xffdbac,13,9)
  for(let i=0;i<18;i++)box(-9.5,y+1.65,-12.96+i*.669,.63,3.3,.09,M.cedar)
  for(const x of [-7.6,-5.05,-2.5]) {
    round(x,y+.27,-11.76,1.42,.48,3.05,M.walnut)
    round(x,y+.54,-11.76,1.39,.19,3,M.fabric)
    round(x,y+.8,-12.65,1.39,.18,1.2,M.fabric,[.38,0,0])
    block(x,-11.76,1.46,3.08,'bottom')
    box(x,y+2.2,-13.85,1.78,1.15,.05,art[1])
  }
  for(let i=0;i<6;i++)box(2+i*.97,-.3,-5.3,.22,.17,8.6,M.walnut)
  const {x,z,r}=tub
  const rim=new T.Mesh(new T.TorusGeometry(r-.13,.15,12,80),M.stone)
  rim.position.set(x,y+.42,z);rim.rotation.x=Math.PI/2;w.scene.add(rim)
  const side=new T.Mesh(new T.CylinderGeometry(r,r,.42,72,1,true),M.pool)
  side.position.set(x,y+.206,z);side.material.side=T.DoubleSide;w.scene.add(side)
  part('disk',x,y+.02,z,r-.1,.03,r-.1,M.pool)
  water(w,x,y+.33,z,r*2-.41,r*2-.41,0x62dfd8,true)
  const jets=group(x,y+.33,z)
  const bubbles=new T.InstancedMesh(new T.SphereGeometry(1,7,5),new T.MeshBasicMaterial({color:0xe8ffff,transparent:true,opacity:.57}),120)
  jets.add(bubbles)
  const b=new T.Object3D()
  ticks.push(t=>{
    if(!jets.visible) return
    for(let i=0;i<120;i++) {
      const a=i*2.4, s=.29+(i%17)*.066, f=(t*1.97+i*.293)%1
      b.position.set(Math.cos(a)*s,.112*Math.sin(f*Math.PI)-.02,Math.sin(a)*s)
      b.scale.setScalar(.045*(1-f)+.015);b.updateMatrix();bubbles.setMatrixAt(i,b.matrix)
    }
    bubbles.instanceMatrix.needsUpdate=true
  })
  action(x,y+.55,z,3.12,()=>jets.visible?'خاموش کردن جت‌ها':'روشن کردن جت‌ها',()=>{jets.visible=!jets.visible})
  // Dry cedar sauna, glazed front and guarded heater.
  const partition=(x,z,a,b,m)=>{box(x,y+1.7,z,a,3.4,b,m);block(x,z,a,b,'bottom').partition=true}
  for(const x of [1.7,6.9])partition(x,-11.98,.15,3.98,M.cedar)
  for(const x of [2.68,5.92])partition(x,-10,1.96,.13,M.pane)
  door(4.3,-10,1.28,'سونا',false,1,y)
  box(4.3,y+1.7,-13.78,5.2,3.4,.16,M.cedar)
  box(4.3,y+.025,-11.9,4.99,.05,3.83,M.oak)
  for(const [z,h] of [[-13.29,.97],[-12.57,.49]]) {
    for(let i=0;i<5;i++)box(4.3,y+h,z+i*.127-.27,4.8,.095,.11,M.cedar)
    for(const x of [2.15,4.3,6.45])box(x,y+h/2,z,.14,h,.65,M.walnut)
    block(4.3,z,4.78,.68,'bottom')
  }
  for(let i=0;i<11;i++)box(4.3,y+1.16+i*.177,-13.62,4.94,.145,.073,M.oak)
  box(4.3,y+3.02,-13.58,4.73,.045,.034,M.light)
  cyl(2.53,y+.49,-11.21,.43,.9,M.dark);block(2.53,-11.21,.91,.91,'bottom')
  for(let i=0;i<17;i++)part('rock',2.53+rand()*.52-.26,y+.98+rand()*.07,-11.21+rand()*.52-.26,.14,.13,.14,0x544642)
  const heat=light(2.53,y+1.4,-11.21,0xff7a2b,0,5)
  action(2.53,y+1,-11.21,2.33,()=>heat.intensity?'خاموش کردن گرم‌کن':'روشن کردن گرم‌کن',()=>{
    heat.intensity=heat.intensity?0:9
    return heat.intensity?'گرم‌کن سونا روشن شد':'گرم‌کن سونا خاموش شد'
  })
}