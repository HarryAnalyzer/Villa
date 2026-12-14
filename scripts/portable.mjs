import assert from 'node:assert/strict'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { basename } from 'node:path'
import { prepareWeb } from './web.mjs'

const root = new URL('../', import.meta.url)
const text = name => readFileSync(new URL(name, root), 'utf8')
const embed = (name, mime) => `data:${mime};base64,${readFileSync(new URL(name, root)).toString('base64')}`
const dist = new URL('dist/', root)
const surfaces = {}
for (const file of readdirSync(new URL('surfaces/', dist))) {
  if (!/^[\w-]+\.(jpg|hdr)$/.test(file)) continue
  surfaces[`./surfaces/${file}`] = embed(`dist/surfaces/${file}`, file.endsWith('.hdr') ? 'application/octet-stream' : 'image/jpeg')
}
assert.ok(Object.keys(surfaces).some(name => name.endsWith('.hdr')), 'Missing HDR sky')

// Only the portable document includes this manifest. The normal build keeps cacheable files.
const manifest = `<script type="application/json" id="villa-surfaces">${JSON.stringify(surfaces)}</script>`
const licenses = [
  'Surface maps and HDR sky: Poly Haven, CC0 1.0 (https://polyhaven.com/license)',
  text('node_modules/three/LICENSE'),
  text('node_modules/@fontsource-variable/vazirmatn/LICENSE')
].join('\n\n').replaceAll('<', '&lt;')
let html = text('dist/index.html')
const chunks = readdirSync(new URL('assets/', dist)).filter(file => file.endsWith('.js'))
assert.equal(chunks.length, 1, 'The standalone walkthrough needs a single JS bundle')
html = html.replace(/<link\b[^>]*href="([^"]+\.css)"[^>]*>/g, (_, href) => {
  const css = text(`dist/assets/${basename(href)}`).replace(/url\(["']?([^"')]+\.woff2)["']?\)/g,
    (_, font) => `url(${embed(`dist/assets/${basename(font)}`, 'font/woff2')})`)
  assert.doesNotMatch(css, /url\((?!data:)/, 'Unbundled CSS resource')
  return `<style>${css}</style>`
})
html = html.replace(/<script\b[^>]*src="([^"]+\.js)"[^>]*><\/script>/, (_, src) => {
  assert.equal(basename(src), chunks[0])
  const js = text(`dist/assets/${chunks[0]}`).replace(/<\/script/gi, '<\\/script')
  return `<script type="module">${js}\n</script>`
})
assert.match(html, /<style>/)
assert.match(html, /<script type="module">/)
assert.doesNotMatch(html, /<(script|link)\b[^>]*\b(?:src|href)=/i)
html = html.replace('</body>', () => `${manifest}\n<pre hidden>${licenses}</pre>\n</body>`)
writeFileSync(new URL('Cheshmesar.html', dist), html)
console.log(`dist/Cheshmesar.html · ${Object.keys(surfaces).length} embedded maps · ${(Buffer.byteLength(html)/1e6).toFixed(1)} MB`)
await prepareWeb(dist,Object.keys(surfaces))