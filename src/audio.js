import { distance, lower } from './walk.js'

// The audio graph is created only after the user explicitly enables sound.
export function ambience() {
  let ctx, master, water, noise, active=false, steps=0, nextBird=0
  function init() {
    ctx=new AudioContext()
    master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination)
    noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
    const samples=noise.getChannelData(0)
    for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
    water=ctx.createGain();water.gain.value=0;water.connect(master)
    const loop=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
    loop.buffer=noise;loop.loop=true;filter.type='lowpass';filter.frequency.value=1900
    loop.connect(filter).connect(water);loop.start()
  }
  function chirp(start,f,end,volume,duration,grain=false) {
    const source=grain?ctx.createBufferSource():ctx.createOscillator(),env=ctx.createGain()
    if(grain) {
      source.buffer=noise
      const filter=ctx.createBiquadFilter();filter.frequency.value=f
      source.connect(filter).connect(env)
    } else {
      source.frequency.setValueAtTime(f,start);source.frequency.exponentialRampToValueAtTime(end,start+duration)
      source.connect(env)
    }
    env.gain.setValueAtTime(0,start);env.gain.linearRampToValueAtTime(volume,start+.012)
    env.gain.exponentialRampToValueAtTime(.0001,start+duration)
    env.connect(master);source.start(start);source.stop(start+duration)
  }
  function toggle() {
    if(!ctx)init()
    ctx.resume();active=!active
    master.gain.setTargetAtTime(active?.55:0,ctx.currentTime,.028)
    return active
  }
  function update(p,travel) {
    if(!active)return
    const t=ctx.currentTime,wet=p.y<lower-.08
    const garden=p.z>0 || Math.abs(p.x)>10 || p.z< -14
    const proximity=garden? .024+.43/Math.max(2,distance(p,5.3,9))**1.6:p.y< -3?.058:.009
    water.gain.setTargetAtTime(proximity,t,.17)
    if(garden && t>nextBird) {
      const pitch=1650+Math.random()*780
      chirp(t,pitch,pitch*1.46,.049,.21);chirp(t+.23,pitch*1.39,pitch,.032,.19)
      nextBird=t+3+Math.random()*7
    }
    steps+=travel
    if(steps>.82){
      steps=0;chirp(t,wet?1350:490,0,.32,wet?.34:.17,true)
      if(!wet)chirp(t,125,41,.066,.11)
    }
  }
  return {toggle,update,click:()=>active&&chirp(ctx.currentTime,540,300,.06,.12)}
}