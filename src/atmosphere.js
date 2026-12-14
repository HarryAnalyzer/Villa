import * as T from 'three'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { v } from './materials.js'

export async function atmosphere(scene,renderer,assets) {
  const path='./surfaces/kloofendal_48d_partly_cloudy_puresky_2k.hdr'
  async function setSky(url) {
    const sky=await new HDRLoader().loadAsync(url)
    sky.mapping=T.EquirectangularReflectionMapping
    const previous=scene.environment
    scene.background=scene.environment=sky
    previous?.dispose()
  }
  await setSky(assets.initial(path))
  assets.upgrade(path,setSky)
  scene.backgroundIntensity=1.42
  scene.backgroundRotation.y=1.62
  scene.environmentRotation.copy(scene.backgroundRotation)
  scene.environmentIntensity=.48
  scene.fog=new T.FogExp2(0xc3cfd3,.012)
  const sun=new T.DirectionalLight(0xffebcf,2.96)
  sun.position.set(-24,43,32)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-30,right:30,bottom:-27,top:27,near:4,far:108})
  sun.shadow.camera.updateProjectionMatrix()
  const shadowSize=innerWidth<800?1024:assets.preview?2048:4096
  sun.shadow.mapSize.setScalar(Math.min(renderer.capabilities.maxTextureSize,shadowSize))
  sun.shadow.normalBias=.018;sun.shadow.bias=-.00012
  const hemi=new T.HemisphereLight(0xfff8ee,0xd8c6ad,.61)
  scene.add(sun,hemi)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  renderer.shadowMap.autoUpdate=false
  renderer.shadowMap.needsUpdate=true
  return camera=>{
    const underground=T.MathUtils.smoothstep(-camera.position.y,-1,1.65)
    hemi.intensity=.61-.24*underground
    scene.environmentIntensity=.48-.38*underground
    scene.fog.density=.012-.01*underground
    const indoor=T.MathUtils.smoothstep(-camera.position.z,0,3)*(1-T.MathUtils.smoothstep(Math.abs(camera.position.x),9.6,10.2))*(1-T.MathUtils.smoothstep(-camera.position.z,13.65,14))
    renderer.toneMappingExposure=.98+indoor*.23
  }
}

// Each probe takes six views. Yield between faces and keep the main camera usable.
export async function reflections(w,renderer) {
  const {scene,M,waters}=w
  const hidden=[]
  scene.traverse(obj=>{
    if(obj.visible && (obj.material===M.glass || obj.material===M.entrance || obj.material===M.pane || waters.includes(obj))){
      hidden.push(obj)
    }
  })
  async function capture(x,y,z,size) {
    const target=new T.WebGLCubeRenderTarget(size,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
    const probe=new T.CubeCamera(.08,175,target)
    probe.position.set(x,y,z)
    probe.coordinateSystem=renderer.coordinateSystem
    probe.updateCoordinateSystem()
    probe.updateMatrixWorld()
    for(let face=0;face<6;face++) {
      await new Promise(requestAnimationFrame)
      const previous=renderer.getRenderTarget()
      try {
        hidden.forEach(o=>{o.visible=false})
        target.texture.generateMipmaps=face===5
        renderer.setRenderTarget(target,face)
        renderer.render(scene,probe.children[face])
      } finally {
        renderer.setRenderTarget(previous)
        hidden.forEach(o=>{o.visible=true})
      }
    }
    target.texture.needsPMREMUpdate=true
    return target.texture
  }
  const front=await capture(0,1.67,.58,innerWidth<800?128:256)
  M.glass.envMap=front;M.glass.envMapIntensity=1.7
  M.entrance.envMap=front;M.entrance.envMapIntensity=1.18
  for(const [x,y,z] of [[4.8,.18,9.2],[-2.4,-3.27,-6.5]]) {
    const texture=await capture(x,y,z,innerWidth<800?128:256)
    for(const water of waters)if((water.position.y<0)===(y<0)) {
      const uniforms=water.material.uniforms
      uniforms.reflection.value=texture
      uniforms.hasReflection.value=true
    }
  }
}

export function water(w,x,y,z,width,depth,color,circle=false,opacity=.64) {
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,
    uniforms:{time:{value:0},tint:{value:new T.Color(color)},alpha:{value:opacity},reflection:{value:null},hasReflection:{value:false}},
    vertexShader:`varying vec3 pos;void main(){
      pos=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
    }`,
    fragmentShader:`varying vec3 pos;uniform vec3 tint;uniform float alpha,time;uniform samplerCube reflection;uniform bool hasReflection;
    void main(){
      vec2 p=pos.xz;float t=time*.9;
      vec2 a=vec2(sin(p.x*8.+t*2.+sin(p.y*6.+t)),sin(p.y*13.-t*1.5+cos(p.x*7.-t)));
      vec2 b=vec2(cos(p.x*4.-t+sin(p.y*11.+t)),cos(p.y*5.+t+sin(p.x*9.-t)));
      float dist=length(p-vec2(5.45,9.));
      vec2 ripples=normalize(p-vec2(5.45,9.)+.0001)*sin(dist*26.-t*7.)*exp(-dist*1.7);
      vec3 normal=normalize(vec3((a.x+b.x)*.024+ripples.x*.16,1.,(a.y+b.y)*.031+ripples.y*.16));
      vec3 viewDir=normalize(cameraPosition-pos);
      float fresnel=pow(1.-max(dot(viewDir,normal),0.),3.);
      vec3 rd=reflect(-viewDir,normal);
      float caustic=pow(max(0.,1.-abs(a.x+a.y+b.x+b.y)*.64),8.);
      float sparkle=pos.y>0.?pow(max(dot(rd,normalize(vec3(-24.,43.,32.))),0.),320.):0.;
      vec3 reflected=hasReflection?textureCube(reflection,rd).rgb:mix(tint,vec3(.46,.62,.77),smoothstep(0.,.66,rd.y));
      vec3 c=mix(tint*.56,reflected,.27+.72*fresnel)+.043*caustic+vec3(1.,.94,.8)*sparkle*3.;
      gl_FragColor=vec4(c,min(1.,alpha+.6*fresnel));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  })
  const mesh=new T.Mesh(circle?new T.CircleGeometry(1,72):new T.PlaneGeometry(2,2),material)
  mesh.position.copy(v(x,y,z));mesh.rotation.x=-Math.PI/2;mesh.scale.set(width/2,depth/2,1)
  mesh.renderOrder=2;w.scene.add(mesh)
  w.waters.push(mesh)
  w.ticks.push(t=>{material.uniforms.time.value=t})
  return mesh
}