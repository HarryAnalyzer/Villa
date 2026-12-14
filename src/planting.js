import * as T from 'three'
import { paint, rand, tau, v } from './materials.js'

// Layered, cut-out twigs on different planes keep canopies detailed at walking height.
function twigMap() {
  const map=paint(c=>{
    function stem(x,y,angle,len,depth) {
      const X=x+Math.sin(angle)*len, Y=y-Math.cos(angle)*len
      c.strokeStyle='#78614d'; c.lineWidth=1+depth*.85
      c.beginPath(); c.moveTo(x,y); c.lineTo(X,Y); c.stroke()
      if(depth) {
        for(const s of [-1,1])stem(X,Y,angle+s*(.28+.52*rand()),len*(.61+.23*rand()),depth-1)
        stem(X,Y,angle+(rand()-.5)*.48,len*.77,depth-1)
        return
      }
      for(let j=0;j<9;j++) {
        c.save();c.translate(X+rand()*38-19,Y+rand()*38-19)
        c.rotate(angle+(rand()-.5)*3.9);c.scale(.54+rand()*.69,.64+rand()*.64)
        const value=88+rand()*154
        const tone=k=>`rgb(${value*k},${value*k},${value*k})`
        c.fillStyle=tone(1);c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-17,-16,1,-34);c.fill()
        c.fillStyle=tone(.81);c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(16,-19,1,-34);c.fill()
        c.strokeStyle=tone(1.09);c.lineWidth=.8;c.beginPath();c.moveTo(0,0);c.lineTo(1,-32);c.stroke();c.restore()
      }
    }
    for(let i=-1;i<=1;i++)stem(256,486,i*.54,115,4)
  })
  map.wrapS=map.wrapT=T.ClampToEdgeWrapping
  return map
}

export function planting(w) {
  const {part,block,shadow,M}=w
  const twigs=new T.MeshLambertMaterial({map:twigMap(),alphaTest:.38,side:T.DoubleSide})
  const trunk=new T.CylinderGeometry(.65,1,1,9,2)
  const up=v(0,1,0)
  function limb(a,b,r) {
    const mid=a.clone().lerp(b,.5),dir=b.clone().sub(a)
    const len=dir.length()
    part(trunk,mid.x,mid.y,mid.z,r,len+.018,r,M.bark,new T.Quaternion().setFromUnitVectors(up,dir.normalize()))
  }
  function crown(x,y,z,r,tint,count) {
    for(let i=0;i<count;i++) {
      const a=i*2.399+rand()*.7,b=rand()*.8+.16
      const reach=r*(.14+.39*rand())
      const tintVar=new T.Color(tint).multiplyScalar(.72+rand()*.56)
      part('plane',x+Math.sin(a)*reach,y+rand()*r*.42,z+Math.cos(a)*reach,
        r*(1+rand()*.43),r*(1.21+rand()*.56),1,twigs,[b,a,(rand()-.5)*2.2],null,tintVar)
    }
  }
  function tree(x,z,h,red=false) {
    const palette=red?[0x884838,0x975444,0xb57756,0xeaad7c]:[0x405a36,0x5b793b,0x81994b,0xa6b55a]
    const base=v(x,-.075,z), fork=v(x+rand()*.23,h*.28,z-.08)
    limb(base,fork,h*.033)
    for(let j=0;j<8;j++) {
      const angle=j*2.399, f=j/8
      const offset=(a,reach,rise)=>v(Math.sin(a)*reach,rise,Math.cos(a)*reach).multiplyScalar(h)
      const elbow=fork.clone().add(offset(angle,.095*(1-f),.1+f*.31))
      const branch=elbow.clone().add(offset(angle+.32,.104*(1-f)+.024,.082+rand()*.038))
      limb(fork,elbow,h*.0145);limb(elbow,branch,h*.009)
      for(let k=-1;k<=1;k++) {
        const a=angle+k*.94+rand()*.22
        const tip=branch.clone().add(offset(a,.075+rand()*.066,.054+rand()*.098))
        limb(branch,tip,h*.0044)
        crown(tip.x,tip.y,tip.z,h*(.136+rand()*.059),palette[Math.min(3,Math.floor(f*3+rand()))],10)
      }
    }
    shadow(x,0,z,h*.85,h*.78);block(x,z,h*.072,h*.072)
  }
  function flower(x,y,z,color) {
    const a=rand()*tau
    part('rod',x,y/2,z,.004,y,.004,M.leaves,0,null,0x657b39)
    for(let k=0;k<6;k++) {
      const angle=a+k*tau/6
      part('leaf',x+.024*Math.sin(angle),y,z+.024*Math.cos(angle),.023,.04,.013,
        M.leaves,[.89+rand()*.37,angle,0],null,color)
    }
    part('rock',x,y+.009,z,.014,.016,.014,0xc2944d)
  }
  // A patch has distinct bent blades, green tips and dark roots. Share across the lawn.
  const grass=new T.BufferGeometry(),pos=[],colors=[]
  for(let i=0;i<290;i++) {
    const x=rand()-.5,z=rand()-.5,y=.025+rand()*.055,a=rand()*tau,d=.001+rand()*.004
    const dx=Math.cos(a)*d,dz=Math.sin(a)*d
    pos.push(x-dx,0,z-dz,x+dx,0,z+dz,x-dz*5,y,z+dx*5)
    colors.push(.024,.042,.012,.032,.052,.015,.11+rand()*.16,.21+rand()*.17,.05)
  }
  grass.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  grass.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  grass.computeVertexNormals()
  const grassMat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
  for(let ix=-11;ix<=11;ix++)for(let iz=2;iz<=18;iz++) {
    if(Math.abs(ix)<2 || Math.abs(iz-4.6)<1.4 || Math.abs(iz-13.54)<1.19 ||
       (ix>=2&&ix<=8&&iz>=7&&iz<=11)||(ix>=9&&iz<12))continue
    part(grass,ix,-.017,iz,.98,.63+rand()*.73,.98,grassMat,Math.floor(rand()*4)*Math.PI/2)
  }
  return {tree,crown,flower}
}

export function backdrop(scene) {
  const hills=new T.PlaneGeometry(1,1,320,22),p=hills.attributes.position
  for(let i=0;i<p.count;i++) {
    const a=(p.getX(i)+.5)*tau,k=p.getY(i)+.5
    const height=16+4.4*Math.cos(6*a)+2.8*Math.sin(12*a)+1.5*Math.cos(34*a)+.65*Math.cos(89*a)
    const r=48+43*k+3*Math.sin(16*a+k*2)+rand()*.9
    p.setXYZ(i,Math.sin(a)*r,k*height-2+rand()*.31,Math.cos(a)*r)
  }
  hills.computeVertexNormals()
  scene.add(new T.Mesh(hills,new T.MeshLambertMaterial({color:0x455947,side:T.DoubleSide})))
}