import { crc32, deflateSync } from 'node:zlib'
import type { HtmlTagDescriptor, Plugin } from 'vite'

/** The colour of the kitchen wall, as in base.css and the manifest. */
const WALL = [0xf9, 0xb9, 0xbb]

/** Screens in points and pixels per point, from the device list of Xcode 27.3. */
const PHONES = ['375x667@2', '375x812@3', '390x844@3', '393x852@3', '402x874@3', '414x736@3', '414x896@2', '414x896@3', '420x912@3', '428x926@3', '430x932@3', '440x956@3']
const TURNING = ['466x678@3', '744x1133@2', '756x1158@2', '768x1024@2', '810x1080@2', '820x1180@2', '834x1112@2', '834x1194@2', '834x1210@2', '1024x1366@2', '1032x1376@2']

function chunk(name: string, data: Buffer) {
  const body = Buffer.concat([Buffer.from(name, 'latin1'), data])
  const out = Buffer.alloc(body.length + 8)
  out.writeUInt32BE(data.length, 0)
  body.copy(out, 4)
  out.writeUInt32BE(crc32(body), body.length + 4)
  return out
}

/** A PNG of one colour: a palette with a single entry and one bit for each pixel. */
function plainPng(width: number, height: number) {
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header.set([1, 3, 0, 0, 0], 8)
  const pixels = Buffer.alloc((Math.ceil(width / 8) + 1) * height)
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('PLTE', Buffer.from(WALL)),
    chunk('IDAT', deflateSync(pixels, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

/**
 * iPhone ignores the background colour of the manifest: an installed app starts black and white
 * unless there is a picture of exactly the size of the screen.
 */
export function startPictures(): Plugin {
  const picture = (size: string, orientation: 'portrait' | 'landscape') => {
    const [short, long, ratio] = size.split(/[x@]/).map(Number) as [number, number, number]
    const [width, height] = orientation === 'portrait' ? [short * ratio, long * ratio] : [long * ratio, short * ratio]
    const media = `(device-width: ${short}px) and (device-height: ${long}px) and (-webkit-device-pixel-ratio: ${ratio}) and (orientation: ${orientation})`
    return { file: `icons/start-${width}x${height}.png`, width, height, media }
  }
  const pictures = [...PHONES.map((s) => picture(s, 'portrait')), ...TURNING.flatMap((s) => [picture(s, 'portrait'), picture(s, 'landscape')])]
  return {
    name: 'start-pictures',
    apply: 'build',
    generateBundle() {
      for (const { file, width, height } of pictures) this.emitFile({ type: 'asset', fileName: file, source: plainPng(width, height) })
    },
    transformIndexHtml: () =>
      pictures.map(({ file, media }): HtmlTagDescriptor => ({ tag: 'link', attrs: { rel: 'apple-touch-startup-image', media, href: `/${file}` }, injectTo: 'head' })),
  }
}
