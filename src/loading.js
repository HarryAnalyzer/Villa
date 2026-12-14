function readManifest(id) {
  const node=document.getElementById(id)
  if(!node)return null
  const data=JSON.parse(node.textContent)
  node.remove()
  return data
}

// Web starts entirely from the small inline preview. The portable file already
// contains the full images. Vite development reads the original local assets.
export function sceneAssets() {
  const preview=readManifest('villa-preview')
  const embedded=readManifest('villa-surfaces')
  const jobs=[]
  function initial(path) {
    if(!preview && !embedded)return path
    const url=(preview || embedded)[path]
    if(!url)throw new Error(`Missing inline asset: ${path}`)
    return url
  }
  function upgrade(path,apply) {
    if(preview)jobs.push({path,apply})
  }
  async function stream() {
    let failed=0
    async function worker() {
      while(jobs.length) {
        const {path,apply}=jobs.shift()
        const controller=new AbortController()
        const timer=setTimeout(()=>controller.abort(),30000)
        try {
          const response=await fetch(path,{signal:controller.signal})
          if(!response.ok)throw new Error(`HTTP ${response.status}`)
          const url=URL.createObjectURL(await response.blob())
          try { await apply(url) } finally { URL.revokeObjectURL(url) }
        } catch(error) {
          console.warn(`Keeping preview for ${path}`,error)
          failed++
        } finally { clearTimeout(timer) }
        await new Promise(requestAnimationFrame)
      }
    }
    await Promise.all(Array.from({length:Math.min(4,jobs.length)},worker))
    return failed
  }
  return {initial,upgrade,stream,preview:!!preview}
}