import './style.css'
import * as T from 'three'
import { sceneAssets } from './loading.js'
import { workshop, surfaces } from './materials.js'
import { atmosphere, reflections } from './atmosphere.js'
import { villa } from './villa.js'
import { garden } from './garden.js'
import { navigation, start, location, lower, distance, clamp } from './walk.js'
import { ambience } from './audio.js'

const ui=id=>document.getElementById(id)
const world=ui('world'),guide=ui('guide'),use=ui('use'),stick=ui('stick')
const key=new Set(),walk=navigation(),player={...start},sound=ambience()
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
let dragging=null,joystick=null,joyX=0,joyY=0,noticeTimer
let stride=0,forward=0,right=0,elapsed=0,eye=1.63,nearby=null
const locked=()=>document.pointerLockElement===world

function toast(text) {
  clearTimeout(noticeTimer);ui('toast').textContent=text
  noticeTimer=setTimeout(()=>{ui('toast').textContent=''},2300)
}
function stop() {
  key.clear();dragging=joystick=null
  forward=right=joyX=joyY=0;stick.firstElementChild.style.transform='none'
}
function floorPlan(below) {
  ui('ground').style.display=below?'none':''
  ui('basement').style.display=below?'':'none'
  ui('up').setAttribute('aria-pressed',String(!below));ui('down').setAttribute('aria-pressed',String(below))
  const marker=ui('you')
  marker.style.display=below===(player.y<lower/2)?'':'none'
  const scale=below?2:1
  marker.setAttribute('transform',`translate(${player.x*scale} ${player.z*scale+(below?14:0)}) rotate(${-player.yaw*180/Math.PI})`)
  ui('hint').textContent=below?'از پایین پله، سمت چپ به استخر می‌رسید. با ورود به آب سرعت کم می‌شود. برای روشن کردن سونا به گرم‌کن نزدیک شوید.':'سه اتاق در انتهای راهرو هستند. برای رفتن به زیرزمین، از جلوی آشپزخانه به گوشهٔ سمت راست ورودی بروید. برای تعامل به سمت شیء نگاه کنید و E بزنید یا دکمهٔ روی صفحه را لمس کنید.'
}
function map() {
  if(guide.open){guide.close();return}
  if(locked())document.exitPointerLock()
  stop();floorPlan(player.y<lower/2);guide.showModal()
}
function interact() {
  if(!nearby || guide.open)return
  const msg=nearby.run(player);sound.click()
  if(msg)toast(msg)
}
function look(dx,dy,rate=.00235) {
  player.yaw-=dx*rate;player.pitch=clamp(player.pitch-dy*rate,-1.34,1.38)
}
function bind() {
  ui('map').onclick=map;ui('close').onclick=ui('resume').onclick=map
  ui('up').onclick=()=>floorPlan(false);ui('down').onclick=()=>floorPlan(true)
  ui('reset').onclick=()=>{Object.assign(player,start);eye=1.63;guide.close()}
  guide.onclose=()=>world.focus()
  use.onclick=interact
  ui('full').onclick=async()=>{
    try {
      if(document.fullscreenElement)await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    }catch{toast('تمام‌صفحه در این مرورگر در دسترس نیست')}
  }
  ui('sound').onclick=()=>{
    try {ui('sound').setAttribute('aria-pressed',String(sound.toggle()))}
    catch {toast('صدا در این مرورگر در دسترس نیست')}
  }
  const shortcuts={KeyM:map,KeyE:interact,KeyF:ui('full').onclick,KeyV:ui('sound').onclick}
  addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.repeat)return
    if(guide.open && e.code!=='KeyM')return
    if(shortcuts[e.code]){e.preventDefault();shortcuts[e.code]();return}
    if(e.code.startsWith('Arrow'))e.preventDefault()
    key.add(e.code)
  })
  addEventListener('keyup',e=>key.delete(e.code))
  addEventListener('blur',stop)
  document.addEventListener('pointerlockchange',()=>{
    dragging=null
    if(!locked())stop()
    ui('hud').classList.toggle('exploring',locked())
    ui('hud').classList.toggle('walking',locked())
  })
  document.addEventListener('pointerlockerror',()=>toast('برای چرخش، ماوس را بکشید'))
  world.onpointerdown=e=>{
    if(e.button!==0||guide.open)return
    if(locked()){interact();return}
    if(dragging)return
    dragging={id:e.pointerId,x:e.clientX,y:e.clientY}
    world.setPointerCapture(e.pointerId)
    if(e.pointerType==='mouse') {
      try{world.requestPointerLock?.()?.catch(()=>{})}catch{/* Drag works without pointer lock. */}
    }
  }
  document.addEventListener('mousemove',e=>{if(locked())look(e.movementX,e.movementY)})
  world.onpointermove=e=>{
    if(locked()||dragging?.id!==e.pointerId)return
    look(e.clientX-dragging.x,e.clientY-dragging.y,e.pointerType==='touch'?.005:.0036)
    dragging.x=e.clientX;dragging.y=e.clientY;ui('gesture').hidden=true
  }
  world.onpointercancel=world.onlostpointercapture=world.onpointerup=e=>{if(e.pointerId===dragging?.id)dragging=null}
  function joystickMove(e) {
    if(joystick!==e.pointerId)return
    const rect=stick.getBoundingClientRect()
    const dx=e.clientX-rect.left-rect.width/2,dy=e.clientY-rect.top-rect.height/2
    const len=Math.max(37,Math.hypot(dx,dy));joyX=dx/len;joyY=-dy/len
    stick.firstElementChild.style.transform=`translate(${joyX*35}px,${-joyY*35}px)`
  }
  stick.onpointerdown=e=>{joystick=e.pointerId;stick.setPointerCapture(joystick);joystickMove(e)}
  stick.onpointermove=joystickMove
  stick.onpointercancel=stick.onlostpointercapture=stick.onpointerup=e=>{
    if(joystick!==e.pointerId)return
    joystick=null;joyX=joyY=0;stick.firstElementChild.style.transform='none'
  }
}

function move(camera,dt) {
  const held=code=>Number(key.has(code))
  player.yaw+=(held('ArrowLeft')-held('ArrowRight'))*1.75*dt
  player.pitch=clamp(player.pitch+(held('ArrowUp')-held('ArrowDown'))*dt*1.25,-1.34,1.38)
  const f=held('KeyW')-held('KeyS')+joyY,r=held('KeyD')-held('KeyA')+joyX
  const wet=player.y<lower-.12
  const running=key.has('ShiftLeft')||key.has('ShiftRight')
  const speed=(wet?1.12:running?3.65:1.92)/Math.max(1,Math.hypot(r,f))
  if(f || r)ui('hud').classList.add('walking')
  forward=T.MathUtils.damp(forward,f*speed,16,dt);right=T.MathUtils.damp(right,r*speed,16,dt)
  const s=Math.sin(player.yaw),c=Math.cos(player.yaw),{x,z}=player
  walk.move(player,(right*c-forward*s)*dt,(-forward*c-right*s)*dt)
  const travel=distance(player,x,z)
  stride+=travel*3.95
  const bob=reduce.matches?0:wet?.019*Math.sin(elapsed*2.45):.014*Math.sin(stride)*Math.min(1,travel/Math.max(.001,dt))
  eye=T.MathUtils.damp(eye,player.y+1.63,21,dt)
  camera.position.set(player.x,eye+bob,player.z)
  camera.rotation.set(player.pitch,player.yaw,0,'YXZ')
  sound.update(player,travel)
}

function hud(actions) {
  const name=location(player)
  if(ui('place').textContent!==name)ui('place').textContent=name
  nearby=null
  let score=Infinity
  for(const a of actions) {
    const d=distance(player,a.x,a.z)
    if(d>a.reach||Math.abs(a.y-player.y-1.05)>2.05)continue
    const alignment=(-(a.x-player.x)*Math.sin(player.yaw)-(a.z-player.z)*Math.cos(player.yaw))/(d||1)
    if((alignment<.35 && d>.82) || !walk.visible(player,a))continue
    const cost=d/a.reach-alignment*.77
    if(cost<score){nearby=a;score=cost}
  }
  use.hidden=!nearby
  if(nearby && use.lastElementChild.textContent!==nearby.title())use.lastElementChild.textContent=nearby.title()
}

function showError(message) {
  stop()
  ui('stage').textContent=message
  ui('retry').hidden=false
  ui('hud').hidden=true
  ui('load').hidden=false
}

async function play() {
  ui('stage').textContent='در حال آماده‌سازی باغ…'
  const renderer=new T.WebGLRenderer({canvas:world,antialias:innerWidth>=800,powerPreference:'high-performance'})
  let lost=false
  world.addEventListener('webglcontextlost',e=>{
    e.preventDefault();lost=true
    showError('ارتباط با پردازشگر گرافیکی قطع شد.')
  })
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(66,1,.036,240)
  const assets=sceneAssets()
  const [maps,illuminate]=await Promise.all([surfaces(assets),atmosphere(scene,renderer,assets)])
  const w=workshop(scene,walk,maps)
  villa(w);garden(w);w.finish()
  ui('stage').textContent='در حال تنظیم نور و سایه‌ها…'
  await new Promise(requestAnimationFrame)
  if(lost)return
  bind()
  let quality=1
  function resize() {
    const budget=innerWidth<800?900000:1800000
    const ratio=Math.min(1.65,devicePixelRatio,Math.sqrt(budget/(innerWidth*innerHeight)))
    renderer.setDrawingBufferSize(innerWidth,innerHeight,quality*ratio)
    camera.aspect=innerWidth/innerHeight;camera.fov=camera.aspect<1?75:60;camera.updateProjectionMatrix()
  }
  resize();addEventListener('resize',resize)
  let last=performance.now(),cost=0,samples=0
  function frame(now) {
    if(lost)return
    const seconds=Math.max(0,(now-last)/1000),dt=Math.min(.085,seconds);last=now
    if(!guide.open && !document.hidden) {
      elapsed+=dt;move(camera,dt)
      for(const tick of w.ticks)tick(elapsed,dt)
      illuminate(camera);hud(w.actions);renderer.render(scene,camera)
      if(seconds>0){cost+=Math.min(seconds,.15);samples++}
      if(samples>=30){
        if(cost>1.15 && quality>.68){quality=Math.max(.68,quality*.82);resize()}
        samples=cost=0
      }
    }
    requestAnimationFrame(frame)
  }
  frame(last)
  ui('hud').hidden=false;ui('load').hidden=true
  performance.mark('villa-ready')
  await new Promise(requestAnimationFrame)
  if(lost)return
  const failed=await assets.stream()
  if(lost)return
  if(failed)toast('بعضی از بافت‌ها با کیفیت سبک نمایش داده می‌شوند.')
  performance.mark('villa-details')
  await reflections(w,renderer)
  performance.mark('villa-reflections')
}

play().catch(error=>{
  console.error(error)
  if(ui('load').hidden)return toast('برخی جزئیات بارگذاری نشدند.')
  showError('نمای سه‌بعدی بارگذاری نشد. پشتیبانی مرورگر از WebGL 2 و دسترسی به فایل‌ها را بررسی کنید.')
})