import type { Novelty } from './novelties.ts'
import type { Piece } from './rules.ts'
import type { Tool } from './tools.ts'
import type { What } from './things.ts'
import bear from './img/bear.webp'
import bee from './img/bee.webp'
import box1 from './img/box-1.webp'
import box2 from './img/box-2.webp'
import box3 from './img/box-3.webp'
import cake from './img/cake.webp'
import candy from './img/candy.webp'
import cherries from './img/cherries.webp'
import chocolate1 from './img/chocolate-1.webp'
import chocolate2 from './img/chocolate-2.webp'
import coal from './img/coal.webp'
import cube from './img/cube.webp'
import glove from './img/glove.webp'
import jam from './img/jam.webp'
import mouse1 from './img/mouse-1.webp'
import mouse2 from './img/mouse-2.webp'
import mouse3 from './img/mouse-3.webp'
import net from './img/net.webp'
import orange from './img/orange.webp'
import oven from './img/oven.webp'
import basket from './img/basket.webp'
import cloud from './img/cloud.webp'
import fountain1 from './img/fountain-1.webp'
import fountain2 from './img/fountain-2.webp'
import fountain3 from './img/fountain-3.webp'
import giant from './img/giant.webp'
import jar from './img/jar.webp'
import lid from './img/lid.webp'
import magnet from './img/magnet.webp'
import plate from './img/plate.webp'
import pie1 from './img/pie-1.webp'
import pie2 from './img/pie-2.webp'
import pie3 from './img/pie-3.webp'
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
export const CLOUD = cloud
const BOXES = [box1, box2, box3]
/** The more it has eaten, the rounder. */
const MICE = [mouse1, mouse2, mouse2, mouse3]
/** Pale, golden, and soon too late. */
const PIES = [pie3, pie3, pie2, pie2, pie2, pie1]
/** The fewer moves are left, the fuller. */
const FOUNTAINS = [fountain3, fountain2, fountain1]
const THING: Record<Exclude<What, 'sweet' | 'box' | 'mouse' | 'pie' | 'fountain' | 'giant'>, string> = { jar, lid, basket, 'pin-row': pinRow, 'pin-col': pinCol, pot, ring, bee, cake, jam, oven, coal }
export const TOOL_PICTURES: Record<Tool, string> = { spoon, whisk, glove, timer, magnet }

const LAYERED = { box: BOXES, mouse: MICE, pie: PIES, fountain: FOUNTAINS, giant: [giant] }
const layer = (list: readonly string[], layers: number) => list[Math.min(layers, list.length) - 1]!
export const pictureOf = ({ what, kind, layers }: Pick<Piece, 'what' | 'kind' | 'layers'>) => (what === 'sweet' ? SWEETS[kind]! : what === 'giant' && !layers ? plate : (what in LAYERED ? layer(LAYERED[what as keyof typeof LAYERED], layers) : THING[what as keyof typeof THING]))
const NEW: Record<Exclude<Novelty['id'], 'belt' | 'holes'>, string> = { ...THING, ...TOOL_PICTURES, slide: cherries, pin: pinRow, chocolate: chocolate2, box: box3, pairs: pot, net, mouse: mouse1, pie: pie2, fountain: fountain3, giant, cloud }
/** A conveyor and two holes are drawn, see NewSign.tsx. */
export const pictureOfNew = (id: keyof typeof NEW) => NEW[id]
export const ALL_PICTURES = [...SWEETS, ...CHOCOLATE, net, cloud, plate, ...Object.values(LAYERED).flat(), ...Object.values(THING), ...Object.values(TOOL_PICTURES)]
