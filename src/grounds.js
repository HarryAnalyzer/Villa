import * as T from 'three'
import { rand, tau } from './materials.js'

export function farm(w) {
  const {box,cyl,beam,part,round,ball,group,M,block,action,ticks,shadow}=w
  for (const x of [13.8,16.75,19.7]) {
    box(x,.15,-2.56,1.83,.29,5.2,M.walnut)
    box(x,.29,-2.56,1.69,.13,5.02,0x57392b)
    block(x,-2.56,1.82,5.17)
    const crop=group(x,.34,-2.56)
    for(const i of [-1,1]) for(let j=0;j<8;j++) {
      const bx=x+i*.425,bz=-4.67+j*.606
      const isVine=x===13.8
      const h=isVine?.99:.44
      cyl(bx,.34+h/2,bz,.021,h,0x46732b)
      for(let k=0;k<7;k++) {
        const a=k*2.4
        part('leaf',bx+.135*Math.sin(a),.42+k*h*.134,bz+.135*Math.cos(a),.09,.24,.119,M.leaves,[.92,a,0],null,k%2?0x4d952c:0x82ae48)
      }
      const r=isVine?.102:.174
      ball(i*.425+.135,h*.56,bz+2.56,r,r*.87,r,isVine?0xe8412c:x===16.75?0xff902a:0x92c846,0,crop)
    }
    let timer=0
    const type=x===13.8?'گوجه‌فرنگی':x===16.75?'کدو':'کلم'
    action(x,1,-.32,2.1,()=>timer?'در حال رشد':'برداشت '+type,()=>{
      if(timer)return 'محصول هنوز نرسیده'
      timer=18;crop.visible=false;return type+' برداشت شد'
    })
    ticks.push((_,dt)=>{timer=Math.max(0,timer-dt);crop.visible=!timer})
  }
  for(const x of [13,21.5]) {
    for(let i=0;i<6;i++)box(x,.55,-7.3-i*1.42,.145,1.12,.145,M.cedar)
    for(const y of [.41,.91])box(x,y,-10.85,.1,.135,7.1,M.oak)
    block(x,-10.85,.14,7.1)
  }
  for(const z of [-7.3,-14.4]) {
    for(let i=1;i<6;i++)box(13+i*1.42,.55,z,.145,1.12,.145,M.cedar)
    for(const y of [.41,.91])box(17.25,y,z,8.5,.135,.11,M.oak)
    block(17.25,z,8.5,.15)
  }
  for(const s of [-1,1]) {
    box(17+s*1.95,1.28,-13.2,.12,2.57,2.27,0xad513b)
    box(17+s*1.13,3.04,-13.11,2.65,.19,3.1,M.dark,[0,0,-s*.44])
  }
  box(17,1.27,-14.23,4,2.55,.12,0xab493a)
  box(17,2.49,-12.04,4.04,.18,.17,M.wall)
  for(let i=0;i<3;i++)cyl(16+i*.86,.43,-13.55,.43,.72,0xe5b557,[0,0,Math.PI/2])
  const trough=group(17,.36,-7.76)
  box(17,.21,-7.76,3.87,.41,.62,M.walnut)
  for(let i=0;i<24;i++)ball(rand()*3.54-1.77,.08,rand()*.38-.19,.18,.13,.13,0xc6a857,0,trough)
  let fed=0
  action(17,1,-7.23,2.69,()=> 'غذا دادن به حیوانات',()=>{fed=10;return 'گوسفندها و مرغ‌ها برای غذا می‌آیند'})
  for(let i=0;i<8;i++) {
    const sheep=i<3, ax=14.4+(i%4)*1.88,az=i<4?-10.98:-9.45
    const animal=group(ax,0,az)
    const head=group(0,sheep?.84:.45,sheep?.54:.19,animal)
    const legs=[]
    const wool=0xf9ead1,coal=0x403633
    if(sheep) {
      ball(0,.71,0,.41,.415,.649,wool,0,animal)
      for(let j=0;j<8;j++)ball(Math.sin(j*2.4)*.21,.87,Math.cos(j*2.4)*.35,.23,.24,.25,wool,0,animal)
      ball(0,0,.049,.219,.235,.254,coal,0,head)
      ball(0,.185,.008,.24,.11,.21,wool,0,head)
      ball(0,-.099,.235,.142,.086,.099,0x796456,0,head)
      for(const s of [-1,1]) {
        ball(s*.244,.07,0,.122,.064,.07,coal,[0,0,-s*.35],head)
        ball(s*.112,.04,.261,.033,.038,.023,0x160f0c,0,head)
        for(const f of [-1,1])legs.push(cyl(.238*s,.249,.35*f,.068,.51,coal,0,animal))
      }
    } else {
      const tint=i%2?0xc66a39:0xfff1d4
      ball(0,.29,0,.181,.186,.248,tint,0,animal)
      ball(0,0,0,.118,.134,.128,tint,0,head)
      part('cone',0,0,.14,.05,.112,.05,0xf69e1e,[Math.PI/2,0,0],head)
      ball(0,.135,0,.033,.051,.09,0xe04229,0,head)
      ball(0,.43,-.19,.092,.153,.082,0x334638,[-.55,0,0],animal)
      for(const s of [-1,1]) {
        ball(s*.091,.04,.069,.02,.021,.021,0x26221c,0,head)
        legs.push(cyl(.068*s,.09,0,.021,.19,0xe9a442,0,animal))
      }
    }
    ticks.push((t,dt)=>{
      const a=t*.47+i*2.4
      const dx=(fed?15.6+i%4*1.04:ax+.66*Math.sin(a))-animal.position.x
      const dz=(fed?(sheep?-8.87:-8.22):az+.48*Math.cos(a))-animal.position.z
      const f=Math.min(1,dt*.95/(Math.hypot(dx,dz)||1))
      animal.position.x+=dx*f;animal.position.z+=dz*f
      const angle=fed&&f===1?0:Math.atan2(dx,dz)
      const delta=angle-animal.rotation.y
      animal.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*Math.min(1,dt*5)
      head.rotation.x=.24+.32*Math.sin(i+t*3)+(fed?.57:0)
      legs.forEach((leg,j)=>leg.rotation.x=f===1?0:.28*Math.sin(t*8+i+j*Math.PI))
    })
  }
  ticks.push((_,dt)=>{fed=Math.max(0,fed-dt);trough.visible=fed>0})
}

export function playground(w) {
  const {box,cyl,beam,part,M,block,action,ticks,group,round,ball}=w
  const red=0xe66a43,blue=0x258282,yellow=0xffbd42
  round(-16,.01,8.67,9.16,.1,9.4,0xdaa568)
  for(let i=0;i<10;i++)part('disk',-19+rand()*6,.064+i*.001,5+rand()*7,.67,.012,.66,[0xebb65f,0xd78958,0xf4cc82][i%3])
  for(const x of [-19.47,-15.03])for(const s of [-1,1])beam([x,.05,7+s*1.33],[x,3.01,7],.087,blue)
  beam([-19.67,3,7],[-14.82,3,7],.102,yellow)
  block(-17.25,7,4.6,2.82)
  let energy=0
  for(const x of [-18.27,-16.23]) {
    const swing=group(x,2.96,7)
    for(const s of [-1,1])cyl(.374*s,-1.17,0,.023,2.34,M.dark,0,swing)
    round(0,-2.34,0,.89,.112,.49,red,0,swing)
    ticks.push(t=>{swing.rotation.x=Math.sin(t*2.05+x)*(.04+energy)})
  }
  ticks.push((_,dt)=>{energy*=Math.exp(-dt*.18)})
  action(-17.25,1.36,7,3.49,()=> 'هل دادن تاب',()=>{energy=.65})
  const x=-13.57,z=8.24
  for(const i of [-1,1])for(const j of [-1,1])cyl(x+i*.62,1.61,z+j*.63,.063,3.18,M.cedar)
  box(x,1.67,z,1.5,.14,1.5,blue)
  part(new T.ConeGeometry(1.33,.94,4),x,3.48,z,1,1,1,red,Math.PI/4)
  for(const i of [-1,1]) {
    beam([x+i*.62,2.3,z-.63],[x+i*.62,2.3,z+.63],.078,blue)
    beam([x+i*.49,1.86,z+.69],[x+i*.49,.31,z+3.51],.1,red)
  }
  box(x,.982,z+2.1,.99,.1,3.27,yellow,[.508,0,0]);block(x,z+1.32,1.63,4.35)
  for(let j=0;j<5;j++)beam([x-.61,.29+j*.3,z-.67],[x+.61,.29+j*.3,z-.67],.052,red)
  box(-17,.59,11,3.81,.14,.51,blue,[0,0,.2]);block(-17,11,3.97,.64)
  cyl(-17,.34,11,.33,.68,yellow,[Math.PI/2,0,0])
  for(const s of [-1,1])ball(-17+s*1.37,.88+s*.27,11,.08,.174,.08,red)
}

export function carport(w) {
  const {box,round,cyl,block,M,action,group,shadow}=w
  box(-16.6,.011,-4.55,9,.056,13.48,M.tile)
  box(-16.6,3.27,-7.1,9.53,.27,8.8,M.dark)
  for(const x of [-20.83,-12.37])for(const z of [-3.19,-10.87]) {
    box(x,1.61,z,.36,3.22,.36,M.lime);block(x,z,.36,.36)
  }
  for(const x of [-20.09,-16.6,-13.11])box(x,.045,-6.48,.083,.019,6.6,0xfffbdf)
  for(const x of [-18.33,-14.88]) {
    const z=-6.42, tint=x<-17?0x275353:0xe8dfce
    shadow(x,.053,z,3.22,6.22)
    round(x,.58,z,2.03,.67,4.67,tint)
    round(x,.89,z-.2,2.04,.47,4.03,tint)
    round(x,1.26,z-.38,1.84,.79,2.69,0x233239)
    round(x,1.648,z-.38,1.78,.108,2.49,tint)
    box(x,.5,z+2.334,1.23,.24,.04,M.dark)
    block(x,z,2.14,4.74)
    const headlights=group(x,.76,z+2.35)
    for(const s of [-1,1]) {
      box(x+s*.928,1.28,z-.41,.042,.74,.132,tint)
      round(x+s*.743,.76,z+2.313,.47,.162,.079,M.dark)
      round(s*.743,0,0,.43,.121,.06,M.light,0,headlights)
      box(x+s*.66,.72,z-2.31,.45,.13,.07,0xcf3027)
      round(x+s*1.066,1.27,z+.79,.27,.134,.19,tint)
      for(const j of [-1,1]) {
        cyl(x+s*.981,.414,z+j*1.48,.39,.226,0x171919,[0,0,Math.PI/2])
        cyl(x+s*1.102,.414,z+j*1.48,.236,.031,0xb6bbbd,[0,0,Math.PI/2])
      }
    }
    action(x,1,z+2.41,2,()=>headlights.visible?'خاموش کردن چراغ خودرو':'روشن کردن چراغ خودرو',()=>{headlights.visible=!headlights.visible})
  }
}