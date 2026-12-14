// World coordinates are in metres. The stairwell is the continuous link between floors.
export const lower = -3.6
export const stair = { left: 7.8, right: 9.9, top: -1.22, bottom: -7.7 }
export const pool = { x: -4.25, z: -6.5, w: 8, d: 6 }
export const tub = { x: 4.25, z: -5.2, r: 1.75 }
export const start = { x: 0, z: 13.6, y: 0, yaw: 0, pitch: 0.038 }
export const radius = 0.265
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v))
export const distance = (p, x, z) => Math.hypot(p.x-x,p.z-z)
export const ramp = (x,z) => x > stair.left && x < stair.right && z < stair.top && z > stair.bottom

export function surface(x,z,y) {
  if (ramp(x,z)) return lower * (stair.top-z)/(stair.top-stair.bottom)
  if (y > lower / 2) return 0
  const edge = Math.min(pool.w/2-Math.abs(x-pool.x), pool.d/2-Math.abs(z-pool.z))
  const spa = tub.r-Math.hypot(x-tub.x, z-tub.z)
  if (edge > 0) return lower - Math.min(1.16, edge*1.45)
  if (spa > 0) return lower + (spa < 0.3 ? spa : 0.3 - Math.min(.93,(spa-.3)*2))
  return lower
}

export function navigation() {
  const obstacles = []
  function block(x,z,w,d,level='top') {
    const shape = {x,z,w,d,level,active:true}
    obstacles.push(shape)
    return shape
  }
  const half = (stair.left + stair.right)/2
  const len = stair.top-stair.bottom
  for(const x of [stair.left,stair.right]) block(x,(stair.top+stair.bottom)/2,.14,len+.14,'both').partition=true
  block(half,stair.bottom,2.1,.12,'top')
  block(half,stair.top,2.1,.12,'bottom')
  function blocked(x,z,y) {
    if (Math.abs(x)>22.4 || z < -20.4 || z > 20.4) return true
    const level = y < lower/2 ? 'bottom' : 'top'
    if (level==='bottom' && (Math.abs(x)>9.55 || z< -13.55 || z>-.45)) return true
    for(const o of obstacles) {
      if(!o.active || (o.level !== 'both' && o.level!==level)) continue
      const dx = Math.abs(x-o.x) - o.w/2
      if (dx>=radius) continue
      const dz = Math.abs(z-o.z) - o.d/2
      if (dz<radius && Math.max(dx,0)**2 + Math.max(dz,0)**2 < radius**2) return true
    }
    return false
  }
  function move(p,dx,dz) {
    const n = Math.ceil(Math.hypot(dx,dz)/.075)
    for(let i=0; i<n; i++) {
      if (!blocked(p.x+dx/n,p.z,p.y)) p.x += dx/n
      if (!blocked(p.x,p.z+dz/n,p.y)) p.z += dz/n
      p.y = surface(p.x,p.z,p.y)
    }
  }
  function visible(p,target) {
    const level=p.y<lower/2?'bottom':'top'
    if ((target.y<lower/2)!==(level==='bottom')) return false
    // Intersect the segment in plan with each full-height partition, excluding its own handle.
    const dx=target.x-p.x,dz=target.z-p.z
    for(const o of obstacles) {
      if(!o.partition || !o.active || (o.level!=='both' && o.level!==level)) continue
      if(o.x===target.x && o.z===target.z) continue
      const left=o.x-o.w/2-p.x,front=o.z-o.d/2-p.z
      if(!dx && (left>0 || left+o.w<0))continue
      if(!dz && (front>0 || front+o.d<0))continue
      const a=dx?left/dx:0,b=dx?(left+o.w)/dx:1
      const c=dz?front/dz:0,d=dz?(front+o.d)/dz:1
      if(Math.max(0,Math.min(a,b),Math.min(c,d))<Math.min(1,Math.max(a,b),Math.max(c,d)))return false
    }
    return true
  }
  return {block,blocked,move,visible,obstacles}
}

export function location(p) {
  const {x,y,z} = p
  if (ramp(x,z)) return 'پلکان آب‌تنی'
  if (y < -2) {
    if (x>1.7 && x<6.9 && z < -10) return 'سونای خشک'
    if (distance(p,tub.x,tub.z)<2.25) return 'جکوزی'
    return y<lower-.15 ? 'داخل استخر' : 'سالن استخر'
  }
  if (Math.abs(x)<10 && z < 0 && z>-14) {
    if (z < -8.4) {
      if (Math.abs(x)>7.4 && z>-12.1) return 'حمام اختصاصی'
      return x < -3 ? 'مستر غربی' : x>3 ? 'مستر شرقی' : 'خواب مهمان'
    }
    if(z < -6.55) return 'راهروی اتاق‌ها'
    return x < -2.6 ? 'نشیمن' : x > 2.7 ? 'آشپزخانه' : 'سرسرای ویلا'
  }
  if (x > 11 && z<2) return 'مزرعه و چراگاه'
  if (x < -11 && z<3) return 'پارکینگ'
  if (x < -10 && z>=3) return 'باغ بازی'
  if (distance(p,11.8,8)<4.1) return 'آلاچیق'
  if (distance(p,4.8,9.2)<4) return 'چشمه و حوض ماهی'
  return z<0 ? 'باغ پشتی' : 'باغ ورودی'
}