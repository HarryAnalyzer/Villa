import assert from 'node:assert/strict'
import { readFile, writeFile, unlink } from 'node:fs/promises'
import sharp from 'sharp'
import { FloatType } from 'three'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'

// Average radiance in linear space so the sun still lights the scene at low resolution.
// Three's HDRLoader supports flat RGBE in addition to scanline compression.
function resizeSky({data,width,height},size) {
  const step=width/size, rows=height/step
  assert.ok(Number.isInteger(step) && step>=1 && Number.isInteger(rows))
  const pixels=Buffer.alloc(size*rows*4)
  let offset=0
  for(let y=0;y<height;y+=step)for(let x=0;x<width;x+=step) {
    let r=0,g=0,b=0
    for(let j=0;j<step;j++)for(let i=0;i<step;i++) {
      const p=((y+j)*width+x+i)*4
      r+=data[p];g+=data[p+1];b+=data[p+2]
    }
    const peak=Math.max(r,g,b)/(step*step)
    const exponent=peak ? Math.ceil(Math.log2(peak)) : 0
    const scale=255/(step*step*2**exponent)
    pixels[offset++]=Math.round(r*scale)
    pixels[offset++]=Math.round(g*scale)
    pixels[offset++]=Math.round(b*scale)
    pixels[offset++]=128+exponent
  }
  const header=Buffer.from(`#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y ${rows} +X ${size}\n`)
  return Buffer.concat([header,pixels])
}

// Only change the generated web files after the portable build has embedded the originals.
export async function prepareWeb(dist, paths) {
  const preview={}
  let bytes=0
  for(const path of paths) {
    const url=new URL(path,dist)
    const source=await readFile(url)
    if(path.endsWith('.hdr')) {
      const sky=new HDRLoader().setDataType(FloatType).parse(source.buffer.slice(source.byteOffset,source.byteOffset+source.byteLength))
      const small=resizeSky(sky,128)
      preview[path]=`data:application/octet-stream;base64,${small.toString('base64')}`
      const full=resizeSky(sky,1024)
      await writeFile(url,full)
      bytes+=full.length
    } else {
      if(path.includes('_diff_')) {
        const thumb=await sharp(source).resize(128).webp({quality:75}).toBuffer()
        preview[path]=`data:image/webp;base64,${thumb.toString('base64')}`
      }
      const full=await sharp(source).webp({quality:path.includes('_nor_gl_')?92:86}).toBuffer()
      await writeFile(new URL(path.replace(/\.jpg$/,'.webp'),dist),full)
      await unlink(url)
      bytes+=full.length
    }
  }
  const index=new URL('index.html',dist)
  const html=await readFile(index,'utf8')
  const manifest=`<script type="application/json" id="villa-preview">${JSON.stringify(preview)}</script>`
  assert.ok(html.includes('</body>') && !html.includes('id="villa-preview"'))
  await writeFile(index,html.replace('</body>',()=>`${manifest}\n</body>`))
  console.log(`Web · ${(Buffer.byteLength(manifest)/1000).toFixed(1)} kB inline preview · ${(bytes/1e6).toFixed(2)} MB detail maps`)
}