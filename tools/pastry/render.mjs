// Renders the sweets to transparent WebP pictures with a path tracer that runs in headless Chromium.
// A job with `glass` keeps only what the glass reflects and that much of its own white; the rest of it can be seen through.
// CHROME=<browser> node tools/pastry/render.mjs [part of the path] [samples] [scale]; OUT=<folder> writes somewhere else than src
import fs from 'node:fs'
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import os from 'node:os'
const here = new URL('.', import.meta.url).pathname
const [, , filter = '', samples = '500', scale = '1'] = process.argv
const MOODS = ['awake', 'glad', 'bored', 'shocked']
const hero = (model, name, y = 0, half = 1.12, moods = MOODS, folder = 'kitchen') =>
  moods.map((m) => ({ out: `${folder}/img/${name}-${m}`, model, mood: { awake: 0, glad: 1, bored: 2, shocked: 3, stern: 4, hot: 5 }[m], view: [0, y, half, 0.17], size: 420 }))
const HEROES = [[41, 'ginger', -0.08, 1.02], [42, 'pampushka', -0.1, 0.98], [43, 'cookie', -0.04, 0.98], [3, 'croissant', -0.05, 1.0], [44, 'waffle', -0.08, 0.98], [6, 'robot', -0.02, 1.08]]
const JOBS = [
  ...HEROES.flatMap(([model, name, y, half]) => hero(model, name, y, half, name === 'robot' ? [...MOODS, 'stern'] : MOODS)),
  { out: 'games/tic-tac-toe/img/x', model: 47, view: [0, 0, 0.98, 0], size: 420 }, { out: 'games/tic-tac-toe/img/o', model: 48, view: [0, 0, 1.03, 0], size: 420 },
  { out: 'games/tic-tac-toe/img/tray', model: 49, view: [0, 0, 1.0, 0], size: 1080 },
  { out: 'games/pairs/toy', model: 50, view: [0, -0.2, 0.98, 0.17], size: 560 }, { out: 'games/sea-battle/toy', model: 51, view: [0, 0.08, 1.02, 0.17], size: 560 },
  { out: 'kitchen/img/oven', model: 52, view: [0, 0, 1.44, 0.12], size: 900 }, { out: 'kitchen/img/stand', model: 54, view: [0, -0.05, 1.02, 0.17], size: 520 },
  { out: '../tools/icon/cookie', model: 43, mood: 0, view: [0, -0.04, 0.98, 0.17], size: 1024 },
  // Find the pair: the sweets, then the parcel, its open paper, its seal and the tray.
  { out: 'games/pairs/img/cupcake', model: 60, view: [0, -0.02, 1.0, 0.2], size: 280 },
  { out: 'games/pairs/img/icecream', model: 61, view: [0, 0, 1.05, 0.1], size: 280 },
  { out: 'games/pairs/img/lollipop', model: 62, view: [0, -0.02, 1.03, 0.05], size: 280 },
  { out: 'games/pairs/img/pretzel', model: 63, view: [0, 0, 1.02, 0.0], size: 280 },
  { out: 'games/pairs/img/star', model: 64, view: [0, 0, 1.03, 0.0], size: 280 },
  { out: 'games/pairs/img/heart', model: 65, view: [0, 0, 1.0, 0.0], size: 280 },
  { out: 'games/pairs/img/cake', model: 66, view: [0.03, 0.04, 1.04, 0.3], size: 280 },
  { out: 'games/pairs/img/cherries', model: 67, view: [0, -0.05, 1.0, 0.12], size: 280 },
  { out: 'games/pairs/img/candy', model: 68, view: [0, 0, 1.08, 0.08], size: 280 },
  { out: 'games/pairs/img/popsicle', model: 69, view: [0, 0.03, 1.0, 0.06], size: 280 },
  { out: 'games/pairs/img/moon', model: 70, view: [0, 0, 1.02, 0.0], size: 280 },
  { out: 'games/pairs/img/cup', model: 71, view: [0, -0.04, 0.92, 0.28], size: 280 },
  { out: 'games/pairs/img/house', model: 72, view: [0, -0.03, 1.02, 0.17], size: 280 },
  { out: 'games/pairs/img/fish', model: 73, view: [0.02, 0, 1.06, 0.0], size: 280 },
  { out: 'games/pairs/img/packet', model: 82, view: [0, 0, 0.97, 0], size: 300 },
  { out: 'games/pairs/img/sheet', model: 83, view: [0, 0, 0.97, 0], size: 240 },
  { out: 'games/pairs/img/seal', model: 84, view: [0, 0, 0.97, 0], size: 140 },
  { out: 'games/pairs/img/bake-tray', model: 85, view: [0, 0, 1.0, 0], size: 400 },
  // Sweet jars: the glass in front of the sweets and behind them, the lid, and the two sweets nobody had yet.
  { out: 'games/jars/img/glass', model: 120, view: [0, 0, 1.0, 0.17], size: 640, glass: 0 },
  { out: 'games/jars/img/behind', model: 121, view: [0, 0, 1.0, 0.17], size: 640, glass: 0.14 },
  ...[[5, 125], [6, 127], [7, 132]].flatMap(([room, first], i) => ['glass', 'behind'].map((part, k) => ({ out: `games/jars/img/${part}-${room}`, model: first + k, view: [0, 0, 1 + 0.21875 * (i + 1), 0.17], size: 640 + 140 * (i + 1), glass: [0, 0.14][k] }))),
  { out: 'games/jars/img/lid', model: 122, view: [0, 0.98, 0.42, 0.17], size: 280 },
  { out: 'games/jars/img/bear', model: 123, view: [0, 0, 1.0, 0.0], size: 280 },
  { out: 'games/jars/img/petit', model: 124, view: [0, -0.05, 1.08, 0.3], size: 280 },
  // Toys on the shelf.
  { out: 'games/chili/toy', model: 90, view: [0, -0.02, 1.06, 0.17], size: 560 }, { out: 'games/squares/toy', model: 91, view: [0, 0, 1.0, 0.1], size: 560 },
  { out: 'games/jars/toy', model: 92, view: [0, 0, 1.04, 0.17], size: 560 }, { out: 'games/drawing/toy', model: 93, view: [0.1, -0.08, 1.02, 0.12], size: 560 },
  // Sea battle, models in sea.glsl: the fleet across, the fleet upright, the sea.
  { out: 'games/sea-battle/img/tarts', model: 100, view: [0, 0, 2, 0], size: 560 }, { out: 'games/sea-battle/img/tarts-up', model: 100, mood: 1, view: [0, 0, 2, 0], size: 560 },
  { out: 'games/sea-battle/img/blueberry', model: 101, view: [0, 0, 1, 0], size: 700 },
  // Chili: the cupcake, bitten and eaten, then what is won, and what a pepper does to everybody.
  { out: 'games/chili/img/cupcake', model: 60, view: [0, -0.02, 1.0, 0.2], size: 340 },
  { out: 'games/chili/img/spicy', model: 111, view: [0, 0.13, 1.15, 0.2], size: 340 },
  { out: 'games/chili/img/paper', model: 112, view: [0, -0.24, 0.8, 0.5], size: 260 },
  { out: 'games/chili/img/chili', model: 110, view: [0.02, 0.02, 0.98, 0], size: 200 },
  { out: 'games/chili/img/cherry', model: 113, view: [0, 0.03, 0.98, 0.1], size: 160 },
  { out: 'games/chili/img/dish', model: 116, view: [0, 0.02, 1.02, 0.5], size: 360 },
  { out: 'games/chili/img/jar', model: 114, view: [0, -0.1, 0.9, 0.2], size: 260 },
  { out: 'games/chili/img/lid', model: 115, view: [0, 0, 0.9, 0.2], size: 220 },
  { out: 'games/chili/img/flame', model: 117, view: [0.02, 0, 1.05, 0], size: 360 },
  ...HEROES.flatMap(([model, name, y, half]) => hero(model, name, y, half, ['hot'], 'games/chili')),
  // Draw with icing: the gingerbread, a piping bag of every colour.
  { out: 'games/drawing/img/gingerbread', model: 130, view: [0, 0, 1.0, 0], size: 1000 },
  ...['white', 'yellow', 'pink', 'red', 'green', 'blue', 'chocolate'].map((name, mood) => ({ out: `games/drawing/img/bag-${name}`, model: 131, mood, view: [0, -0.02, 1.02, 0.1], size: 200 })),
  // Sweet squares: both kinds of icing, lying and standing, the pearl, one square of the board.
  ...['twist-lies', 'twist-stands', 'drops-lies', 'drops-stands'].map((name, i) => ({ out: `games/squares/img/${name}`, model: 140 + i, view: [0, 0, 1.0, 0], size: 260 })),
  { out: 'games/squares/img/pearl', model: 144, view: [0, 0, 1.0, 0], size: 90 }, { out: 'games/squares/img/tile', model: 145, view: [0, 0, 0.92, 0], size: 260 },
  // Catch the same: the plate, its lid, the cream, the toy, and the sweets no other game has.
  { out: 'games/same/img/plate', model: 150, view: [0, 0, 1.0, 0], size: 900 }, { out: 'games/same/img/lid', model: 151, view: [0, 0, 1.02, 0], size: 700 },
  { out: 'games/same/img/cream', model: 152, view: [0, 0, 1.06, 0], size: 700 }, { out: 'games/same/toy', model: 153, view: [0, 0, 1.04, 0.1], size: 560 },
  ...[
    ['macaron', 0, 1, 0.12], ['strawberry', 0, 1, 0.05], ['pineapple', 0, 1.02, 0.1], ['toffee-apple', 0, 1, 0.12], ['melon', 0, 1, 0], ['orange', 0, 1, 0], ['grapes', 0, 1, 0.05], ['pear', 0, 1, 0.05],
    ['honey', 0, 1.05, 0.2], ['teapot', 0, 1.04, 0.15], ['milk', 0, 1.05, 0.17], ['milkshake', 0, 1.02, 0.12], ['birthday-cake', -0.04, 1.1, 0.25], ['pie', 0, 1.02, 0.85], ['pancakes', -0.2, 1.02, 0.35], ['tubes', 0, 1.02, 0],
    ['eclair', 0, 1.02, 0.5], ['snail', 0, 1, 0], ['chocolate', 0, 1.06, 0], ['bunny', 0, 1.05, 0.05], ['zefir', 0, 1, 0.12], ['pudding', 0, 1.02, 0.25], ['varenyk', 0, 1.02, 0], ['mitten', 0, 1.0, 0],
    ['horse', 0, 1.02, 0], ['paska', 0, 1.02, 0.12], ['pysanka', 0, 1, 0], ['rooster', 0, 1.02, 0], ['nut', 0, 1, 0], ['cotton-candy', 0, 1.05, 0], ['tree', 0, 1.04, 0], ['snowflake', 0, 1.02, 0],
    ['butterfly', 0, 1.04, 0], ['daisy', 0, 1.02, 0], ['mushroom', 0, 1, 0.05], ['cane', 0, 1.02, 0], ['worm', 0, 1.06, 0], ['popcorn', 0, 1.02, 0.15], ['hedgehog', 0, 1.06, 0.1], ['swan', 0, 1.04, 0.05], ['pumpkin', 0, 1, 0.12], ['duck', 0, 1.02, 0.05],
  ].map(([name, y, half, pitch], i) => ({ out: `games/same/img/${name}`, model: 154 + i, view: [0, y, half, pitch], size: 280 })),
  // Sweet boom: six sweets, the special ones, what lies on the board, the superpowers, the toy. Models in boom.glsl.
  ...[['cherries', 1.04], ['star', 1.02], ['bear', 0.98], ['orange', 0.99], ['cube', 0.98], ['candy', 1.12], ['pin-row', 1.04], ['pin-col', 1.04], ['pot', 1.02], ['ring', 1.0], ['cake', 1.0]]
    .map(([name, half], i) => ({ out: `games/boom/img/${name}`, model: 210 + i, view: [0, 0, half, [2, 4].includes(i) ? 0.12 : i === 8 ? 0.3 : i === 10 ? 0.24 : 0], size: 200 })),
  ...[0, 1, 2].map((mood) => ({ out: `games/boom/img/box-${mood + 1}`, model: 221, mood, view: [0, 0.03, 1.04, 0.2], size: 200 })),
  { out: 'games/boom/img/jam', model: 222, view: [0, 0, 0.96, 0], size: 200 }, { out: 'games/boom/img/oven', model: 223, view: [0, 0, 0.98, 0], size: 200 },
  { out: 'games/boom/img/net', model: 224, view: [0, 0, 1.0, 0], size: 200 },
  ...[0, 1].map((mood) => ({ out: `games/boom/img/chocolate-${mood + 1}`, model: 225, mood, view: [0, 0, 0.99, 0], size: 200 })),
  ...['spoon', 'whisk', 'glove', 'timer'].map((name, i) => ({ out: `games/boom/img/${name}`, model: 226 + i, view: [0, 0, i === 3 ? 1.06 : i === 2 ? 1.0 : 1.06, 0.05], size: 160 })),
  { out: 'games/boom/img/bee', model: 231, view: [0, 0.02, 1.08, 0], size: 200 },
  ...[0, 1, 2].map((mood) => ({ out: `games/boom/img/mouse-${mood + 1}`, model: 232, mood, view: [0, 0, 1.02, 0], size: 200 })),
  ...[0, 1, 2, 3].map((mood) => ({ out: `games/boom/img/${mood > 2 ? 'coal' : `pie-${mood + 1}`}`, model: 233, mood, view: [0, 0, 1.0, 0], size: 200 })),
  ...['jar', 'lid'].map((name, mood) => ({ out: `games/boom/img/${name}`, model: 234, mood, view: [0, 0, 1.02, 0.12], size: 200 })),
  { out: 'games/boom/img/basket', model: 235, view: [0, 0, 1.0, 0.16], size: 200 },
  ...[0, 1, 2].map((mood) => ({ out: `games/boom/img/fountain-${mood + 1}`, model: 236, mood, view: [0, 0, 1.02, 0.2], size: 200 })),
  ...['giant', 'plate'].map((name, mood) => ({ out: `games/boom/img/${name}`, model: 237, mood, view: [0, 0, 1.0, 0], size: 400 })),
  { out: 'games/boom/img/cloud', model: 238, view: [0, 0, 0.98, 0], size: 200 },
  { out: 'games/boom/img/magnet', model: 239, view: [0, 0, 1.06, 0.05], size: 160 },
  // What stands in its shop window. Models in bakery.glsl, names in window.ts.
  // The number lowers it until it stands on its plate.
  ...[['cupcake', -0.01], ['pretzel', 0.11], ['eclair', 0.44], ['heart', 0.11], ['tart', 0.27], ['macarons', 0.06], ['snail', 0.08], ['house', -0.08], ['muffin', 0.07], ['slice', 0.18], ['roll', 0.09], ['star', 0.13], ['pancakes', 0.03], ['puffs', -0.02], ['meringue', -0.08], ['bundt', 0.14], ['paska', -0.05], ['moon', 0.11], ['horn', 0.02], ['birthday', -0.03], ['kalach', 0.08], ['madeleine', 0.38], ['linzer', 0.07], ['brownie', 0.14]]
    .map(([name, low], i) => ({ out: `games/boom/baked/${name}`, model: 240 + i, view: [0, low, 1.1, [1, 3, 11, 17, 20, 21, 22].includes(i) ? 0.05 : i === 6 ? 0.95 : 0.34], size: 240 })),
  { out: 'games/boom/toy', model: 230, view: [0, 0, 1.04, 0.17], size: 560 },
  // These two are laid side by side; their models repeat exactly after the width of the picture.
  { out: 'kitchen/img/table', model: 56, view: [0, 0, 2.6, 0], size: 1500 }, { out: 'kitchen/img/shelf', model: 53, view: [0, 0, 2.0, 0.2], size: 1600 },
].filter((j) => j.out.includes(filter))
const outRoot = process.env.OUT ?? `${here}../../src/`
const read = (name) => fs.readFileSync(`${here}${name}.glsl`, 'utf8')
const kitchen = read('trace').replace('//MODELS', () => read('models'))
/** Some games have a file of their own, with a scene and materials that may use everything of the kitchen. */
const own = (name) => read('trace').replace('//MODELS', () => `${read('models').replace('vec2 scene(', 'vec2 kitchenScene(').replace('void mats(', 'void kitchenMats(').replace(/#endif\s*}\s*$/, '#endif\n return vec2(9.);}')}\n${read(name)}`)
/** Games with models of their own: the sea, the plates with the same sweet on both, what bursts in the sweet boom. */
const OWN = [{ from: 100, to: 109, source: own('sea') }, { from: 150, to: 209, source: own('plates') }, { from: 210, to: 239, source: own('boom') }, { from: 240, to: 263, source: own('bakery') }]
const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'] })
const page = await browser.newPage()
page.on('console', (m) => console.log(m.text()))
for (const j of JOBS) {
  const size = Math.round(j.size * Number(scale))
  const png = await page.evaluate(async ({ src, j, size, samples }) => {
    const c = document.createElement('canvas'); c.width = c.height = size
    const g = c.getContext('webgl2', { preserveDrawingBuffer: true }); g.getExtension('EXT_color_buffer_float'); g.getExtension('EXT_float_blend')
    const sh = (t, s) => { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(x)); return x }
    const prog = (f) => { const p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 p=vec2(gl_VertexID%2,gl_VertexID/2)*4.-1.;gl_Position=vec4(p,0,1);}')); g.attachShader(p, sh(g.FRAGMENT_SHADER, f)); g.linkProgram(p); return p }
    const p = prog(src.replace('__MODEL__', j.model).replace('__EVENING__', 1))
    const show = prog('#version 300 es\nprecision highp float;uniform sampler2D t;uniform float n;uniform float glass;out vec4 o;vec3 f(vec3 x){vec3 h=.72+.28*(1.-exp(-(x-.72)/.28));return mix(x,h,step(.72,x));}void main(){vec4 c=texelFetch(t,ivec2(gl_FragCoord.xy),0)/n;float a=min(c.a,1.);vec3 k=a>0.?c.rgb/a:vec3(0);k=f(k*.86);k=mix(12.92*k,1.055*pow(max(k,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,k));if(glass>=0.)k=min(k+glass*vec3(1.,.95,.92),1.);if(glass>=0.)o=vec4(1.,.97,.94,floor(a*max(k.r,max(k.g,k.b))*40.+.5)/40.);else o=vec4(k,a);}')
    const tex = g.createTexture(); g.bindTexture(g.TEXTURE_2D, tex); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA32F, size, size); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.NEAREST); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.NEAREST)
    const fb = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, fb); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, tex, 0)
    g.viewport(0, 0, size, size); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); g.useProgram(p)
    const u = (n) => g.getUniformLocation(p, n); g.uniform1i(u('uMood'), j.mood ?? 0); g.uniform4f(u('uView'), ...j.view); g.uniform2f(u('uRes'), size, size)
    const frames = Math.ceil(samples / 2)
    for (let i = 0; i < frames; i++) { g.uniform1i(u('uFrame'), i); g.drawArrays(g.TRIANGLES, 0, 3); if (i % 4 === 3) { g.readPixels(0, 0, 1, 1, g.RGBA, g.FLOAT, new Float32Array(4)); await 0 } }
    g.bindFramebuffer(g.FRAMEBUFFER, null); g.disable(g.BLEND); g.useProgram(show); g.uniform1f(g.getUniformLocation(show, 'n'), frames); g.uniform1f(g.getUniformLocation(show, 'glass'), j.glass ?? -1); g.drawArrays(g.TRIANGLES, 0, 3)
    const px = new Uint8Array(size * size * 4); g.readPixels(0, 0, size, size, g.RGBA, g.UNSIGNED_BYTE, px)
    const d = document.createElement('canvas'); d.width = d.height = size; const x = d.getContext('2d'); const im = x.createImageData(size, size)
    for (let y = 0; y < size; y++) im.data.set(px.subarray((size - 1 - y) * size * 4, (size - y) * size * 4), y * size * 4)
    x.putImageData(im, 0, 0); g.getExtension('WEBGL_lose_context').loseContext(); return d.toDataURL('image/png').split(',')[1]
  }, { src: OWN.find(({ from, to }) => j.model >= from && j.model <= to)?.source ?? kitchen, j, size, samples: Number(samples) })
  const out = `${outRoot}${j.out}.webp`, tmp = `${os.tmpdir()}/pastry-${process.pid}.png`
  fs.mkdirSync(out.slice(0, out.lastIndexOf('/')), { recursive: true }); fs.writeFileSync(tmp, Buffer.from(png, 'base64'))
  execFileSync('cwebp', ['-quiet', '-q', '86', '-alpha_q', '90', '-m', '6', tmp, '-o', out])
  console.log(j.out, `${Math.round(fs.statSync(out).size / 1024)} KB`)
}
await browser.close()
