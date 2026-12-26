// Renders the sweets to transparent WebP pictures with a path tracer that runs in headless Chromium.
// PLAYWRIGHT=<folder with playwright> CHROME=<browser> node tools/pastry/render.mjs [name filter] [samples] [scale]
import fs from 'node:fs'
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import os from 'node:os'
const here = new URL('.', import.meta.url).pathname
const { chromium } = createRequire(`${process.env.PLAYWRIGHT ?? here}/`)('playwright')
const [, , filter = '', samples = '500', scale = '1'] = process.argv
const MOODS = ['awake', 'glad', 'bored', 'shocked']
const hero = (model, name, dir, y = 0, half = 1.12, moods = MOODS) =>
  moods.map((m) => ({ out: `${dir}/${name}-${m}`, model, mood: { awake: 0, glad: 1, bored: 2, shocked: 3, stern: 4 }[m], view: [0, y, half, 0.17], size: 420 }))
const C = 'c-box/img', P = 'b-tiny/img', S = 'd-oven/img'
const JOBS = [
  ...hero(1, 'cupcake', C, 0.12, 1.24), ...hero(2, 'strawberry', C, 0.08, 1.12), ...hero(3, 'croissant', C, -0.05, 1.0),
  ...hero(4, 'icecream', C, 0.12, 1.24), ...hero(5, 'pancakes', C, 0.0, 1.12), ...hero(6, 'robot', C, -0.02, 1.08, [...MOODS, 'stern']),
  { out: `${C}/x`, model: 7, view: [0, 0, 1.03, 0], size: 420 }, { out: `${C}/o`, model: 8, view: [0, 0, 1.03, 0], size: 420 },
  { out: `${C}/tray`, model: 20, view: [0, 0, 1.0, 0], size: 1080 },
  ...hero(21, 'macaron', P, -0.05, 0.98), ...hero(22, 'cherry', P, 0.06, 1.1), ...hero(23, 'jelly', P, -0.02, 1.0),
  ...hero(24, 'tartlet', P, -0.03, 1.02), ...hero(25, 'cake', P, 0.02, 1.02), ...hero(26, 'robot', P, 0.0, 1.05, [...MOODS, 'stern']),
  { out: `${P}/x`, model: 9, view: [0, 0, 1.0, 0], size: 420 }, { out: `${P}/o`, model: 10, view: [0, 0, 1.03, 0], size: 420 },
  { out: `${P}/pairs`, model: 50, view: [0, -0.2, 0.98, 0.17], size: 420 }, { out: `${P}/boat`, model: 51, view: [0, 0.08, 1.02, 0.17], size: 420 },
  { out: `${C}/pairs`, model: 50, view: [0, -0.2, 0.98, 0.17], size: 420 }, { out: `${C}/boat`, model: 51, view: [0, 0.08, 1.02, 0.17], size: 420 },
  { out: `${P}/stand`, model: 54, view: [0, -0.05, 1.02, 0.17], size: 520 },
  ...[...hero(41, 'ginger', S, -0.08, 1.02), ...hero(42, 'pampushka', S, -0.1, 0.98), ...hero(43, 'cookie', S, -0.04, 0.98), ...hero(3, 'croissant', S, -0.05, 1.0), ...hero(44, 'waffle', S, -0.08, 0.98),
    ...hero(6, 'robot', S, -0.02, 1.08, [...MOODS, 'stern']),
    { out: `${S}/x`, model: 47, view: [0, 0, 0.98, 0], size: 420 }, { out: `${S}/o`, model: 48, view: [0, 0, 1.03, 0], size: 420 },
    { out: `${S}/tray`, model: 49, view: [0, 0, 1.0, 0], size: 1080 },
    { out: `${S}/pairs`, model: 50, view: [0, -0.2, 0.98, 0.17], size: 420 }, { out: `${S}/boat`, model: 51, view: [0, 0.08, 1.02, 0.17], size: 420 },
    { out: `${S}/oven`, model: 52, view: [0, 0, 1.44, 0.12], size: 900 }, { out: `${S}/table`, model: 56, view: [0, 0, 1.75, 0], size: 1000 }, { out: `${S}/shelf`, model: 53, view: [0, 0, 1.0, 0.2], size: 700 },
    { out: `${S}/stand`, model: 54, view: [0, -0.05, 1.02, 0.17], size: 520 }, { out: `${S}/tongs`, model: 55, view: [0, 0, 1.12, 0], size: 420 }].map((j) => ({ ...j, evening: true })),
].filter((j) => j.out.includes(filter))
const outRoot = process.env.OUT ?? `${here}../../src/directions/`
const src = fs.readFileSync(`${here}trace.glsl`, 'utf8').replace('//MODELS', () => fs.readFileSync(`${here}models.glsl`, 'utf8'))
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] })
const page = await browser.newPage()
page.on('console', (m) => console.log(m.text()))
for (const j of JOBS) {
  const size = Math.round(j.size * Number(scale))
  const png = await page.evaluate(async ({ src, j, size, samples }) => {
    const c = document.createElement('canvas'); c.width = c.height = size
    const g = c.getContext('webgl2', { preserveDrawingBuffer: true }); g.getExtension('EXT_color_buffer_float'); g.getExtension('EXT_float_blend')
    const sh = (t, s) => { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(x)); return x }
    const prog = (f) => { const p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID%2,gl_VertexID/2)*4.-1.;gl_Position=vec4(p,0,1);}')); g.attachShader(p, sh(g.FRAGMENT_SHADER, f)); g.linkProgram(p); return p }
    const p = prog(src.replace('__MODEL__', j.model).replace('__EVENING__', j.evening ? 1 : 0))
    const show = prog('#version 300 es\nprecision highp float;uniform sampler2D t;uniform float n;out vec4 o;vec3 f(vec3 x){vec3 h=.72+.28*(1.-exp(-(x-.72)/.28));return mix(x,h,step(.72,x));}void main(){vec4 c=texelFetch(t,ivec2(gl_FragCoord.xy),0)/n;float a=min(c.a,1.);vec3 k=a>0.?c.rgb/a:vec3(0);k=f(k*.86);k=mix(12.92*k,1.055*pow(max(k,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,k));o=vec4(k,a);}')
    const tex = g.createTexture(); g.bindTexture(g.TEXTURE_2D, tex); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA32F, size, size); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.NEAREST); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.NEAREST)
    const fb = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, tex, 0)
    g.viewport(0, 0, size, size); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); g.useProgram(p)
    const u = (n) => g.getUniformLocation(p, n); g.uniform1i(u('uMood'), j.mood ?? 0); g.uniform4f(u('uView'), ...j.view); g.uniform2f(u('uRes'), size, size)
    const frames = Math.ceil(samples / 2)
    for (let i = 0; i < frames; i++) { g.uniform1i(u('uFrame'), i); g.drawArrays(g.TRIANGLES, 0, 3); if (i % 4 === 3) { g.readPixels(0, 0, 1, 1, g.RGBA, g.FLOAT, new Float32Array(4)); await 0 } }
    g.bindFramebuffer(g.FRAMEBUFFER, null); g.disable(g.BLEND); g.useProgram(show); g.uniform1f(g.getUniformLocation(show, 'n'), frames); g.drawArrays(g.TRIANGLES, 0, 3)
    const px = new Uint8Array(size * size * 4); g.readPixels(0, 0, size, size, g.RGBA, g.UNSIGNED_BYTE, px)
    const d = document.createElement('canvas'); d.width = d.height = size; const x = d.getContext('2d'); const im = x.createImageData(size, size)
    for (let y = 0; y < size; y++) im.data.set(px.subarray((size - 1 - y) * size * 4, (size - y) * size * 4), y * size * 4)
    x.putImageData(im, 0, 0); g.getExtension('WEBGL_lose_context').loseContext(); return d.toDataURL('image/png').split(',')[1]
  }, { src, j, size, samples: Number(samples) })
  const out = `${outRoot}${j.out}.webp`, tmp = `${os.tmpdir()}/pastry-${process.pid}.png`
  fs.mkdirSync(out.slice(0, out.lastIndexOf('/')), { recursive: true }); fs.writeFileSync(tmp, Buffer.from(png, 'base64'))
  execFileSync('cwebp', ['-quiet', '-q', '86', '-alpha_q', '90', '-m', '6', tmp, '-o', out])
  console.log(j.out, `${Math.round(fs.statSync(out).size / 1024)} KB`)
}
await browser.close()
