import type { Novelty } from './novelties.ts'
import type { Piece } from './rules.ts'
import type { Tool } from './tools.ts'
import type { What } from './things.ts'
import bear from './img/bear.webp'
import box1 from './img/box-1.webp'
import box2 from './img/box-2.webp'
import box3 from './img/box-3.webp'
import cake from './img/cake.webp'
import candy from './img/candy.webp'
import cherries from './img/cherries.webp'
import chocolate1 from './img/chocolate-1.webp'
import chocolate2 from './img/chocolate-2.webp'
import cube from './img/cube.webp'
import glove from './img/glove.webp'
import jam from './img/jam.webp'
import net from './img/net.webp'
import orange from './img/orange.webp'
import oven from './img/oven.webp'
import pinCol from './img/pin-col.webp'
import pinRow from './img/pin-row.webp'
import pot from './img/pot.webp'
import ring from './img/ring.webp'
import spoon from './img/spoon.webp'
import star from './img/star.webp'
import timer from './img/timer.webp'
import whisk from './img/whisk.webp'

/** In the order of T.sweets. */
export const SWEETS = [cherries, star, bear, orange, cube, candy]
/** What bursts leaves crumbs of its colour. */
export const COLOURS = ['#e2203c', '#ffc21a', '#6cc02e', '#ff9320', '#a45fe0', '#3f8fea']
export const CHOCOLATE = [chocolate1, chocolate2]
export const NET = net
const BOXES = [box1, box2, box3]
const THING: Record<Exclude<What, 'sweet' | 'box'>, string> = { 'pin-row': pinRow, 'pin-col': pinCol, pot, ring, cake, jam, oven }
export const TOOL_PICTURES: Record<Tool, string> = { spoon, whisk, glove, timer }

export const pictureOf = ({ what, kind, layers }: Pick<Piece, 'what' | 'kind' | 'layers'>) => (what === 'sweet' ? SWEETS[kind]! : what === 'box' ? BOXES[Math.min(layers, 3) - 1]! : THING[what])
const NEW: Record<Novelty['id'], string> = { ...THING, ...TOOL_PICTURES, slide: cherries, pin: pinRow, chocolate: chocolate2, box: box3, pairs: pot, net }
export const pictureOfNew = (id: Novelty['id']) => NEW[id]
export const ALL_PICTURES = [...SWEETS, ...CHOCOLATE, net, ...BOXES, ...Object.values(THING), ...Object.values(TOOL_PICTURES)]
