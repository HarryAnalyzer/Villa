import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

let seed = 762812
export function rand() {
  seed = (Math.imul(seed,1664525)+1013904223)>>>0
  return seed / 4294967296
}
export const tau = Math.PI*2
export const v = (x,y,z) => new T.Vector3(x,y,z)

export function paint(draw,size=512) {
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=size
  draw(canvas.getContext('2d'),size)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.wrapS=map.wrapT=T.RepeatWrapping
  map.anisotropy=4
  return map
}

export async function surfaces(assets) {
  const loader=new T.ImageLoader()
  const sets={wood:'wood_floor_deck', turf:'aerial_grass_rock', plaster:'beige_wall_001',
    masonry:'sandstone_blocks_05', textile:'fabric_pattern_07', bark:'bark_willow',
    rock:'rock_face_03', paving:'concrete_floor_02'}
  const maps={}
  const ready=[]
  const solid=color=>paint(c=>{c.fillStyle=color;c.fillRect(0,0,1,1)},1)
  // Keep the same shader features and texture references as each map arrives.
  // Queue visible colours before normal and roughness detail.
  for(const [slot,kind] of [['map','diff'],['normalMap','nor_gl'],['roughnessMap','rough']]) {
    for(const [key,id] of Object.entries(sets)) {
      maps[key]??={}
      if(key==='textile' && slot==='map') {
        maps[key].map=solid('#faf6ef')
        continue
      }
      const base=`./surfaces/${id}_${kind}_1k`
      const map=new T.Texture()
      map.wrapS=map.wrapT=T.RepeatWrapping
      map.anisotropy=4
      if(slot==='map')map.colorSpace=T.SRGBColorSpace
      maps[key][slot]=map
      async function replace(url) {
        const image=await loader.loadAsync(url)
        if(map.image)map.dispose() // release the previous size before allocating the new one
        map.image=image
        map.needsUpdate=true
      }
      if(assets.preview && slot!=='map') {
        map.image=solid(slot==='normalMap'?'#8080ff':'#bababa').image
        map.needsUpdate=true
      } else ready.push(replace(assets.initial(`${base}.jpg`)))
      assets.upgrade(`${base}.webp`,replace)
    }
  }
  await Promise.all(ready)
  return maps
}

function mosaic() {
  return paint((c,s)=>{
    c.fillStyle='#9fafaa';c.fillRect(0,0,s,s)
    for(let y=0;y<s;y+=32)for(let x=0;x<s;x+=32) {
      c.fillStyle=`hsl(${180+rand()*11} 33% ${40+rand()*27}%)`
      c.fillRect(x+1,y+1,30,30)
      c.fillStyle='#ffffff33';c.fillRect(x+1,y+1,30,1)
    }
  })
}

// Repeating textures keep their physical size across differently scaled instances.
function tiled(color,maps,metres,roughness=1,depth=.55,neutral=0) {
  const m=new T.MeshStandardMaterial({color,...maps,roughness,normalScale:new T.Vector2(depth,depth)})
  m.onBeforeCompile = s=>{
    s.vertexShader=s.vertexShader.replace('#include <uv_vertex>',`#include <uv_vertex>
    #if defined(USE_INSTANCING) && defined(USE_MAP)
      vec3 sz = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz));
      vec2 span = abs(normal.y)>.5 ? sz.xz : (abs(normal.x)>.5 ? sz.zy : sz.xy);
      vMapUv=uv*span/${metres.toFixed(2)}+instanceMatrix[3].xz*.253;
      #ifdef USE_NORMALMAP
        vNormalMapUv=vMapUv;
      #endif
      #ifdef USE_ROUGHNESSMAP
        vRoughnessMapUv=vMapUv;
      #endif
    #endif`)
    if(neutral) s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`
      vec3 albedo = texture2D(map, vMapUv).rgb;
      diffuseColor.rgb *= mix(albedo, vec3(dot(albedo,vec3(.45,.45,.1))),${neutral.toFixed(2)});`)
    // Fade the ambient contribution at the junctions of slabs and partitions.
    s.vertexShader='varying vec3 villaPosition;\n'+s.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      villaPosition = (vec4(mvPosition.xyz,1.) * viewMatrix).xyz + cameraPosition;`)
    s.fragmentShader='varying vec3 villaPosition;\n'+s.fragmentShader.replace('#include <aomap_fragment>',`
      #include <aomap_fragment>
      vec3 p = villaPosition;
      if (abs(p.x)<10.12 && p.z<.05 && p.z> -14.15) {
        bool lowerFloor=p.y<-.12;
        float level=p.y+(lowerFloor?3.6:0.);
        float joinDist = min(abs(9.91-abs(p.x)),min(abs(p.z+.08),abs(p.z+13.91)));
        if (!lowerFloor) {
          joinDist=min(joinDist,abs(p.z+8.4));
          if(p.z< -8.4) joinDist=min(joinDist,abs(abs(p.x)-3.));
        }
        vec3 n = inverseTransformDirection(normal, viewMatrix);
        float d = mix(min(abs(level),abs(3.41-level)),joinDist,smoothstep(.3,.86,abs(n.y)));
        reflectedLight.indirectDiffuse *= .53+.47*smoothstep(0.,.57,d);
      }`)
  }
  m.customProgramCacheKey=()=>`metres-${metres}-${neutral}`
  return m
}

export function workshop(scene,nav,maps) {
  const {wood,turf,plaster,masonry,textile,bark,rock,paving}=maps
  const M={
    oak:tiled(new T.Color(2.61,2.18,1.66),wood,2.42,1,.32,.79),
    walnut:tiled(0xe1c3a7,wood,1.83,1.27,.24,.76),
    cedar:tiled(new T.Color(1.75,1.38,1.2),wood,1.7,1.18,.28,.73),
    wall:tiled(new T.Color(1.91,2.05,2.25),plaster,2.5,1.25,.4,.65),
    lime:tiled(0xfffaf4,masonry,3.6,1,.78,.57),
    stone:tiled(new T.Color(2.54,2.52,2.67),paving,2.28,.62,.24,.64),
    carpet:tiled(0xb6a394,textile,.92,1.5,1),fabric:tiled(0xece3d6,textile,.68,1.38,.76),
    tile:tiled(new T.Color(1.77,1.85,1.96),paving,2.86,1.03,.54,.52),
    pool:tiled(0xffffff,{map:mosaic()},1.25,.28),
    lawn:tiled(new T.Color(.64,1.35,.52),turf,3.55,1.21,.89,.66),
    bark:new T.MeshStandardMaterial({...bark,roughness:1.1,normalScale:new T.Vector2(.7,.7)}),
    boulder:new T.MeshStandardMaterial({...rock,roughness:.87,normalScale:new T.Vector2(.84,.84)}),
    dark:new T.MeshStandardMaterial({color:0x282a28,metalness:.51,roughness:.33}),
    brass:new T.MeshStandardMaterial({color:0xc79b63,metalness:.84,roughness:.28}),
    light:new T.MeshBasicMaterial({color:0xffe4a4,toneMapped:false}),
    glass:new T.MeshPhysicalMaterial({color:0x74928e,roughness:.038,metalness:.47,transparent:true,opacity:.11,depthWrite:false}),
    entrance:new T.MeshPhysicalMaterial({color:0x799b98,metalness:.38,roughness:.052,transparent:true,opacity:.26,depthWrite:false}),
    pane:new T.MeshPhysicalMaterial({color:0x7c928c,metalness:.36,roughness:.055,transparent:true,opacity:.21,depthWrite:false}),
    plain:new T.MeshStandardMaterial({roughness:.77}),
    leaves:new T.MeshLambertMaterial(),
  }
  const geo={cube:new T.BoxGeometry(),round:new RoundedBoxGeometry(1,1,1,2,.115),
    ball:new T.SphereGeometry(1,18,12),rock:new T.DodecahedronGeometry(1,0),
    leaf:new T.OctahedronGeometry(1),cluster:new T.IcosahedronGeometry(1,1),
    rod:new T.CylinderGeometry(1,1,1,16),cone:new T.ConeGeometry(1,1,12),
    disk:new T.CylinderGeometry(1,1,1,64),plane:new T.PlaneGeometry()}
  const batches=new Map(), temp=new T.Object3D(), ticks=[],actions=[],waters=[]
  function part(shape,x,y,z,w,h,d,mat,rot=0,parent=null,tint=0xffffff) {
    const geometry=geo[shape]??shape
    const material=mat?.isMaterial?mat:M.plain
    const color = material===M.plain && mat!==M.plain?mat:tint
    const obj=parent?new T.Mesh(geometry,material):temp
    obj.position.set(x,y,z);obj.scale.set(w,h,d)
    if(Array.isArray(rot)) obj.rotation.set(...rot,'YXZ')
    else if(rot.isQuaternion) obj.quaternion.copy(rot)
    else obj.rotation.set(0,rot,0)
    if(parent){
      if(color!==0xffffff){obj.material=material.clone();obj.material.color.set(color)}
      obj.castShadow=!material.transparent; obj.receiveShadow=true
      parent.add(obj);return obj
    }
    const region=(material.isMeshLambertMaterial || material===M.bark)?`${Math.floor(x/12)}-${Math.floor(z/12)}`:''
    const id=geometry.id+'-'+material.id+'-'+region
    if(!batches.has(id))batches.set(id,{geometry,material,items:[]})
    obj.updateMatrix()
    batches.get(id).items.push([obj.matrix.clone(),new T.Color(color)])
  }
  const box=(...args)=>part('cube',...args)
  const round=(...args)=>part('round',...args)
  const ball=(...args)=>part('ball',...args)
  const cyl=(x,y,z,r,h,m,rot,parent)=>part('rod',x,y,z,r,h,r,m,rot,parent)
  function beam(a,b,r,mat,parent) {
    const A=v(...a),B=v(...b),dir=B.clone().sub(A),mid=A.lerp(B,.5)
    const q=new T.Quaternion().setFromUnitVectors(v(0,1,0),dir.clone().normalize())
    cyl(mid.x,mid.y,mid.z,r,dir.length(),mat,q,parent)
  }
  function group(x,y,z,parent=scene){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g}
  function finish() {
    for(const {geometry,material,items} of batches.values()) {
      const mesh=new T.InstancedMesh(geometry,material,items.length)
      items.forEach(([matrix,c],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,c)})
      mesh.castShadow= !material.transparent && !material.isMeshBasicMaterial
      mesh.receiveShadow=true
      scene.add(mesh)
    }
    batches.clear()
  }
  const shade=new T.MeshBasicMaterial({map:paint((c,s)=>{
    const g=c.createRadialGradient(s/2,s/2,0,s/2,s/2,s/2)
    g.addColorStop(0,'#160e09ae');g.addColorStop(.55,'#29190f55');g.addColorStop(1,'#281b1000')
    c.fillStyle=g;c.fillRect(0,0,s,s)
  },128),transparent:true,depthWrite:false,opacity:.68})
  function shadow(x,y,z,w,d){part('plane',x,y+.008,z,w, d,1,shade,[-Math.PI/2,0,0])}
  function light(x,y,z,color,power,range) {
    const l=new T.PointLight(color,power,range,1.7);l.position.set(x,y,z);scene.add(l);return l
  }
  function action(x,y,z,reach,title,run) {actions.push({x,y,z,reach,title,run})}
  return {scene,M,box,round,ball,part,cyl,beam,group,finish,shadow,light,ticks,actions,waters,action,block:nav.block}
}