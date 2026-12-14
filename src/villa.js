import * as T from 'three'
import { paint, tau } from './materials.js'
import { stair } from './walk.js'
import { spa } from './spa.js'

function artwork(sky,earth,sun) {
  const map=paint((c,s)=>{
    c.fillStyle=sky;c.fillRect(0,0,s,s)
    c.fillStyle=sun;c.beginPath();c.arc(320,160,87,0,tau);c.fill()
    for(let i=0;i<5;i++) {
      c.fillStyle=earth[i%earth.length];c.beginPath();c.moveTo(0,s)
      for(let x=0;x<=s;x++)c.lineTo(x,202+i*55+Math.cos(i*2+x*.008)*62+Math.sin(x*.023+i)*18)
      c.lineTo(s,s);c.fill()
    }
  })
  return new T.MeshStandardMaterial({map})
}

export function villa(w) {
  const {box,round,group,cyl,ball,beam,part,M,block,shadow,light,ticks,action}=w
  const H=3.45, q=Math.PI/2
  const curtain=new T.PlaneGeometry(1,1,80,14)
  const coords=curtain.attributes.position
  for(let i=0;i<coords.count;i++) {
    const u=coords.getX(i),v=coords.getY(i),a=(u+.5)*tau*7+.23*Math.sin(v*4+u*6)
    coords.setXYZ(i,u*(1.05-v*.14),v+.0025*Math.sin(a),.05*Math.cos(a)+.008*Math.sin(2*a))
  }
  curtain.computeVertexNormals()
  const linen=new T.MeshStandardMaterial({color:0xf3e9d9,roughness:.94,side:T.DoubleSide,
    normalMap:M.fabric.normalMap,normalScale:new T.Vector2(.45,.45)})
  const art=[artwork('#f1d6ac',['#ca895d','#e4b178','#84694d','#3b5448','#273735'],'#fff2cb'),
    artwork('#e0e5df',['#9fbcb4','#688789','#337174','#29505c','#16333d'],'#dc824d')]
  function wall(x,z,width,depth,m=M.wall) {
    box(x,H/2,z,width,H,depth,m);block(x,z,width,depth).partition=true
    box(x,.066,z,width+.03,.13,depth+.03,M.walnut)
  }
  // Pocket doors recess into the adjacent partition. Block closing on the player.
  function door(x,z,width,name,side=false,direction=1,base=0) {
    const front=name==='ورودی',height=front?3.18:2.5
    const panel=group(x,base,z)
    panel.rotation.y=side?q:0
    const frame=front?M.dark:M.walnut
    const size=(a,b)=>side?[b,a]:[a,b]
    const [bw,bd]=size(width,.14)
    const barrier=block(x,z,bw,bd,base===0?'top':'bottom')
    barrier.partition=true
    box(x,base+(height+H)/2,z,bw,H-height,bd,base===0?M.wall:M.cedar)
    const facing=front?M.entrance:base<0?M.pane:M.cedar
    box(0,height/2,0,width,height,.07,facing,0,panel)
    for(const s of [-1,1]) {
      box(s*(width/2-.04),height/2,0,.076,height,.085,frame,0,panel)
      box(0,height/2+s*(height/2-.05),0,width,.1,.09,frame,0,panel)
      cyl(-direction*(width*.5-.18),1.17,.09*s,.024,front?1.05:.33,M.brass,0,panel)
    }
    let open=false,k=0
    action(x,base+1.15,z,2.45,()=>`${open?'بستن':'باز کردن'} در ${name}`,p=>{
      if(open && Math.abs(p.x-x)<bw/2+.34 && Math.abs(p.z-z)<bd/2+.34) return 'یک قدم از در فاصله بگیرید'
      open=!open
      if(!open) barrier.active=true
      return open?'در باز شد':'در بسته شد'
    })
    ticks.push((t,dt)=>{
      k=T.MathUtils.damp(k,open?1:0,9,dt)
      if(k>.9 && open)barrier.active=false
      panel.position.x=x+(side?0:direction*width*k)
      panel.position.z=z-(side?direction*width*k:0)
    })
  }
  function windowBay(x,z,width,n,side=false,sill=.12) {
    function piece(a,y,b,len,h,d,mat) {
      box(x+(side?b:a),y,z+(side?a:b),side?d:len,h,side?len:d,mat)
    }
    const top=3.23
    piece(0,(H+top)/2,0,width,H-top,.23,M.wall)
    piece(0,sill/2,0,width,sill,.26,M.lime)
    for(const f of [sill,top])piece(0,f,0,width,.084,.21,M.dark)
    for(let i=0;i<=n;i++)piece(width*(i/n-.5),(top+sill)/2,0,.075,top-sill,.19,M.dark)
    for(const j of [-1,0,1]) {
      piece(0,(top+sill)/2,j*.043,width,top-sill,.007,M.glass)
      piece(0,sill+.048,j*.043,width,.015,.014,M.brass)
    }
    block(x,z,side?.18:width,side?width:.18).partition=true
    const inside=side?-Math.sign(x):z<0?1:-1
    piece(0,3.31,.26*inside,width,.043,.048,M.dark)
    for(const sign of [-1,1]) {
      const a=sign*(width/2-.42)
      part(curtain,x+(side?.26*inside:a),1.667,z+(side?a:.26*inside),.69,3.255,1,linen,side?q:0)
      piece(sign*(width/2-.064),1.65,0,.019,3.17,.13,M.brass)
    }
  }
  // Split the slab around the full stair opening. Roof terraces have recessed soffits.
  box(-1.1,-.104,-7,17.8,.208,14,M.oak)
  box(8.9,-.104,stair.top/2,2.2,.208,-stair.top,M.oak)
  box(8.9,-.104,-10.85,2.2,.208,6.3,M.oak)
  box(0,H+.12,-7,20.4,.25,14.35,M.wall)
  box(0,H+.27,-6.4,21.75,.23,16.5,M.dark)
  box(0,H+.065,1,21.35,.16,1.68,M.cedar)
  box(0,H+.12,1.79,21.66,.32,.24,M.wall)
  box(0,3.39,1.52,20,.035,.035,M.light)
  box(0,3.82,1.05,5.6,.5,4.6,M.lime)
  box(0,3.55,2.53,5.6,.12,1.65,M.oak)
  box(0,4.13,1.05,5.78,.13,4.8,M.dark)
  box(-7.55,4.18,-5.89,1.6,1.65,1.1,M.lime)
  box(-7.55,5.05,-5.89,1.75,.12,1.22,M.dark)
  box(0,-.08,1.63,21,.17,3.24,M.tile)
  door(0,0,2.12,'ورودی')
  for (const s of [-1,1]) {
    wall(s*1.92,0,1.72,.36,M.lime)
    wall(s*2.32,1.91,.8,.68,M.lime)
    box(s*2.32,3.5,1.91,.8,.2,.68,M.lime)
    box(s*2.32,1.74,2.27,.19,1.18,.095,M.dark)
    box(s*2.32,1.74,2.33,.078,1.04,.04,M.light)
    windowBay(s*5.85,0,6.14,4)
    wall(s*9.46,0,1.08,.5,M.lime)
    for(let j=0;j<9;j++)box(s*(8.93+j*.12),1.75,.29,.056,3.48,.19,M.cedar)
    windowBay(s*10,-3.09,6.18,4,true,.42)
    wall(s*10,-10.09,.22,7.82)
    wall(s*3,-11.2,.16,5.6)
    windowBay(s*8.29,-14,3.42,2,false,.52)
    wall(s*4.79,-14,3.58,.2)
    wall(s*2.35,-14,1.3,.2)
    for(let i=0;i<6;i++)box(s*(3.14+i*.175),1.86,.38,.065,3.25,.38,M.walnut)
    for(const z of [-5.8,-1.15])for(const x of [2,5,8.6])cyl(s*x,3.424,z,.087,.045,M.light)
  }
  windowBay(0,-14,3.4,2,false,.72)
  // Corridor with three independent pocket doors.
  for(const [a,b] of [[-10,-6.42],[-5.08,-.67],[.67,5.08],[6.42,10]])wall((a+b)/2,-8.4,b-a,.2)
  for(const s of [-1,1]) {
    door(s*5.75,-8.4,1.34,s<0?'مستر غربی':'مستر شرقی',false,s)
    wall(s*7.4,-8.71,.16,.62,M.lime)
    wall(s*7.4,-11.16,.16,1.88,M.lime)
    wall(s*8.7,-12.1,2.6,.16,M.lime)
    door(s*7.4,-9.62,1.2,'حمام',true)
    box(s*8.7,.014,-10.25,2.5,.028,3.55,M.tile)
    // Shower, floating vanity, mirror, ceramic basin and WC.
    box(s*9.3,1.05,-10.76,1.2,2.1,.036,M.pane);block(s*9.3,-10.76,1.2,.05)
    cyl(s*9.41,2.24,-11.44,.22,.04,M.dark)
    beam([s*9.41,2.24,-11.44],[s*9.41,2.48,-12],.026,M.dark)
    box(s*9.56,.59,-9.95,.63,.54,1.05,M.cedar);block(s*9.56,-9.95,.68,1.05)
    round(s*9.5,.92,-9.95,.66,.2,.9,0xffffff)
    box(s*9.86,1.67,-9.95,.03,.97,.92,M.pane)
    cyl(s*9.71,1.11,-9.95,.032,.27,M.brass)
    round(s*8.6,.25,-8.85,.41,.42,.61,0xfaf9f5);block(s*8.6,-8.85,.41,.61)
    round(s*8.6,.47,-8.9,.405,.045,.54,0xffffff)
    round(s*8.6,.63,-8.605,.42,.55,.18,0xf4f3ee)
    cyl(s*8.6,.915,-8.61,.035,.014,M.brass)
    box(s*8.66,3.42,-10.3,1.8,.03,.15,M.light)
  }
  door(0,-8.4,1.34,'اتاق مهمان')
  for(const [x,accent,i] of [[-5.14,0x526854,0],[0,0xc8754f,1],[5.14,0x397881,1]]) {
    const width=x===0?1.6:2.05
    const z=x===0?-11.85:-12.45
    box(x,.018,z+.46,3.52,.03,3.72,M.carpet)
    shadow(x,.045,z,3.7,3.7)
    round(x,.24,z,width+.16,.4,2.36,M.walnut)
    round(x,.54,z,width,.33,2.29,M.fabric)
    round(x,.78,z-1.19,width+.26,1.43,.15,accent)
    round(x,.71,z+.28,width+.07,.22,1.67,M.fabric)
    round(x,.834,z+.68,width+.09,.08,.55,accent)
    block(x,z,width+.15,2.58)
    for(const s of [-1,1]) {
      round(x+s*width*.236,.814,z-.74,width*.42,.235,.54,0xfffaf0,[-.15,s*.05,0])
      const bx=x+s*(width/2+.43)
      box(bx,.33,z-.82,.61,.58,.54,M.cedar);block(bx,z-.82,.61,.54)
      ball(bx,1.14,z-.82,.16,.18,.16,M.light)
      cyl(bx,2.35,z-.82,.008,2.24,M.brass)
    }
    if(x) {
      light(x,2.44,z+.69,0xffdaaa,5.3,4.5)
      box(x,2.32,-13.87,1.88,1.16,.06,M.brass)
      box(x,2.32,-13.82,1.8,1.08,.04,art[i])
      box(x*.67,1.34,-9.87,.54,2.68,2.28,M.cedar);block(x*.67,-9.87,.54,2.28)
      for(const j of [-1,1])box(x*.67+Math.sign(x)*.28,1.24,-9.87+j*.16,.04,.55,.03,M.brass)
    } else {
      box(-2.52,1.35,-10.2,.72,2.7,2.53,M.cedar);block(-2.52,-10.2,.72,2.53)
      box(2.83,1.85,-11,.07,1.6,1.52,art[0])
    }
    cyl(x,3.38,z+2.2,.31,.095,M.light)
  }
  living(w,art)
  light(0,2.85,-4,0xffdfb4,13,10)
  light(.1,2.95,-10.2,0xffe1be,8,8)
  spa(w,door,art)
}

function living(w,art) {
  const {box,round,cyl,ball,block,M,shadow,part,action,light}=w
  const sage=0x637466
  light(-5.53,2.2,-3.73,0xffdfb7,6.3,5.85)
  box(-6.3,1.725,-6.52,7.35,3.45,.23,M.lime);block(-6.3,-6.52,7.35,.23).partition=true
  box(-7.55,1.7,-6.3,2.25,3.43,.3,M.lime)
  box(-7.55,.62,-6.07,1.72,.81,.2,M.dark)
  for(let i=0;i<18;i++)ball(-8.26+i*.084,.42,-5.96,.055,.06,.064,M.light)
  box(-7.55,1.97,-6.08,1.67,1.25,.05,M.walnut)
  box(-7.55,1.97,-6.04,1.58,1.17,.04,art[0])
  for(let j=0;j<21;j++)box(-6.14+j*.163,1.72,-6.36,.092,3.44,.13,M.cedar)
  box(-4.48,1.63,-6.2,2.73,1.53,.105,M.dark)
  box(-4.48,.37,-5.99,3.17,.46,.56,M.walnut);block(-4.48,-5.99,3.17,.57)
  const screen=new T.MeshBasicMaterial({map:art[1].map})
  const tv=w.group(-4.48,1.63,-6.14)
  box(0,0,0,2.61,1.42,.025,screen,0,tv)
  action(-4.48,1.4,-5.96,2.65,()=>tv.visible?'خاموش کردن نمایشگر':'روشن کردن نمایشگر',()=>{tv.visible=!tv.visible})
  box(-5.76,.021,-3.4,5.36,.035,4.28,M.carpet)
  for(const s of [-1,1])box(-5.76,.042,-3.4+s*1.97,5.29,.008,.052,M.walnut)
  round(-5.5,.39,-1.97,4.23,.56,1.06,M.fabric)
  round(-5.5,.84,-1.53,4.29,.8,.24,M.fabric)
  block(-5.5,-1.97,4.26,1.17);shadow(-5.5,.05,-2,6.5,2.48)
  round(-7.52,.46,-3,.99,.68,3.08,M.fabric);block(-7.52,-3,.99,3.08)
  round(-7.99,.83,-3,.22,.82,3.08,M.fabric)
  for(let j=0;j<4;j++) {
    round(-6.88+j,.79,-1.83,.94,.54,.31,M.fabric,[.22,0,0])
    if(j!==1)round(-6.87+j,.87,-2.14,.57,.58,.24,j===2?0xd28956:sage,[.23,-.12,j*.14])
  }
  for(const [x,z,r,h] of [[-5.78,-3.62,.79,.44],[-4.56,-3.91,.49,.55]]) {
    cyl(x,h/2,z,r*.57,h,M.walnut);cyl(x,h,z,r,.083,M.stone)
    block(x,z,r*1.76,r*1.76);shadow(x,.05,z,2.8*r,2.8*r)
    if(r>.6) {
      for(let j=0;j<3;j++) {
        const a=.32+j*.065
        box(x+.14,h+.073+j*.043,z,.42,.04,.275,[0x725045,0xeee0c7,0x35473e][j],a)
        box(x+.14,h+.073+j*.043,z,.418,.029,.278,0xdfd0b7,a)
      }
      cyl(x-.28,h+.077,z+.13,.097,.07,M.brass)
    } else {
      const profile=[[0,0],[.095,0],[.148,.095],[.134,.17],[.069,.243],[.066,.327],[.052,.329],[.04,.24]]
      part(new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),32),x,h+.042,z,1,1,1,M.stone)
      for(let j=0;j<6;j++) {
        const dx=.19*Math.sin(j),dz=.17*Math.cos(j)
        w.beam([x,h+.32,z],[x+dx,h+.71+j*.045,z+dz],.004,0x374a2c)
        for(let k=0;k<4;k++)ball(x+dx*(.48+.14*k),h+.51+.057*k+j*.036,z+dz*(.48+.14*k),.034,.068,.011,0x687552,[.73,j,k*.6])
      }
    }
  }
  for(let j=0;j<7;j++) {
    const a=j*tau/7,x=-5.4+Math.cos(a)*.8,z=-3.7+Math.sin(a)*.8,y=2.3+j*.1
    ball(x,y,z,.2,.21,.2,M.light);cyl(x,(y+3.45)/2,z,.012,3.45-y,M.brass)
  }
  // Kitchen fits between the corridor and the clear lane to the stairs.
  box(5,1.725,-6.5,5.4,3.45,.19,M.wall);block(5,-6.5,5.4,.19).partition=true
  box(5,.47,-5.99,5.31,.94,.79,M.cedar);block(5,-5.99,5.31,.79)
  box(5,.984,-5.99,5.41,.08,.87,M.stone)
  for(let j=0;j<7;j++) {
    const x=2.74+j*.753
    box(x,2.37,-6.135,.735,1.12,.49,sage)
    box(x,.54,-5.587,.735,.78,.055,M.walnut)
    box(x,.81,-5.538,.22,.026,.035,M.brass)
  }
  box(5,1.79,-5.95,5.18,.03,.032,M.light)
  box(6,1.036,-6,.96,.04,.55,M.dark)
  cyl(6,1.26,-6.26,.027,.45,M.brass);cyl(6,1.46,-6.11,.025,.31,M.brass,[Math.PI/2,0,0])
  box(3.5,1.034,-6,1.15,.03,.65,M.dark)
  box(4.81,.484,-3.6,3.97,.969,1.08,sage);block(4.81,-3.6,4.29,1.36)
  box(4.81,1,-3.6,4.29,.09,1.36,M.stone)
  for(let j=0;j<3;j++) {
    const x=3.48+j*1.28
    cyl(x,.76,-2.45,.32,.14,M.cedar);cyl(x,.38,-2.45,.062,.76,M.dark);cyl(x,.04,-2.45,.28,.048,M.dark)
    block(x,-2.45,.58,.6)
    cyl(x,2.91,-3.61,.014,1.07,M.dark)
    part('cone',x,2.39,-3.61,.27,.35,.27,M.brass)
    cyl(x,2.21,-3.61,.24,.02,M.light)
  }
  ball(4.83,1.082,-3.63,.38,.12,.32,M.walnut)
  for(let i=0;i<7;i++)ball(4.83+.21*Math.cos(i),1.225,-3.63+Math.sin(i)*.16,.1,.1,.1,i%2?0xf39629:0x93ae42)
  const pendant=light(4.8,2.16,-3.61,0xffcc86,7,5)
  action(4.81,1.2,-3.06,2.14,()=>pendant.intensity?'خاموش کردن چراغ جزیره':'روشن کردن چراغ جزیره',()=>{pendant.intensity=pendant.intensity?0:7})
  for(const [x,z] of [[-9,-1],[-2.14,-5.91],[2.06,-.62]]) {
    cyl(x,.36,z,.31,.72,M.stone);block(x,z,.59,.59)
    for(let j=0;j<15;j++) {
      const a=j*2.4
      part('leaf',x+.23*Math.sin(a),1.16+j*.026,z+.23*Math.cos(a),.16,.63,.115,j%2?0x385640:0x62834e,[.4+j*.036,a,0])
    }
  }
}