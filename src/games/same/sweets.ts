import bear from '../jars/img/bear.webp'
import petit from '../jars/img/petit.webp'
import cake from '../pairs/img/cake.webp'
import candy from '../pairs/img/candy.webp'
import cherries from '../pairs/img/cherries.webp'
import cup from '../pairs/img/cup.webp'
import cupcake from '../pairs/img/cupcake.webp'
import fish from '../pairs/img/fish.webp'
import heart from '../pairs/img/heart.webp'
import house from '../pairs/img/house.webp'
import icecream from '../pairs/img/icecream.webp'
import lollipop from '../pairs/img/lollipop.webp'
import moon from '../pairs/img/moon.webp'
import popsicle from '../pairs/img/popsicle.webp'
import pretzel from '../pairs/img/pretzel.webp'
import star from '../pairs/img/star.webp'
import ring from '../tic-tac-toe/img/o.webp'
import cross from '../tic-tac-toe/img/x.webp'
import birthdayCake from './img/birthday-cake.webp'
import bunny from './img/bunny.webp'
import butterfly from './img/butterfly.webp'
import cane from './img/cane.webp'
import chocolate from './img/chocolate.webp'
import cottonCandy from './img/cotton-candy.webp'
import daisy from './img/daisy.webp'
import duck from './img/duck.webp'
import eclair from './img/eclair.webp'
import grapes from './img/grapes.webp'
import hedgehog from './img/hedgehog.webp'
import honey from './img/honey.webp'
import horse from './img/horse.webp'
import macaron from './img/macaron.webp'
import melon from './img/melon.webp'
import milk from './img/milk.webp'
import milkshake from './img/milkshake.webp'
import mitten from './img/mitten.webp'
import mushroom from './img/mushroom.webp'
import nut from './img/nut.webp'
import orange from './img/orange.webp'
import pancakes from './img/pancakes.webp'
import paska from './img/paska.webp'
import pear from './img/pear.webp'
import pie from './img/pie.webp'
import pineapple from './img/pineapple.webp'
import popcorn from './img/popcorn.webp'
import pudding from './img/pudding.webp'
import pumpkin from './img/pumpkin.webp'
import pysanka from './img/pysanka.webp'
import rooster from './img/rooster.webp'
import snail from './img/snail.webp'
import snowflake from './img/snowflake.webp'
import strawberry from './img/strawberry.webp'
import swan from './img/swan.webp'
import teapot from './img/teapot.webp'
import toffeeApple from './img/toffee-apple.webp'
import tree from './img/tree.webp'
import tubes from './img/tubes.webp'
import varenyk from './img/varenyk.webp'
import worm from './img/worm.webp'
import zefir from './img/zefir.webp'

export interface Sweet {
  picture: string
  name: string
  /** The smallest circle round the drawing, as parts of the width of the picture: its middle and its radius. From tools/pastry/circles.mjs. */
  circle: readonly [x: number, y: number, r: number]
}

/** First those that other games have too, then those that only lie here. No two of them look alike, however they are turned. */
export const SWEETS: readonly Sweet[] = [
  { picture: cupcake, name: 'кекс', circle: [0.5, 0.522, 0.485] },
  { picture: icecream, name: 'морозиво', circle: [0.514, 0.503, 0.463] },
  { picture: lollipop, name: 'льодяник', circle: [0.5, 0.514, 0.47] },
  { picture: pretzel, name: 'крендель', circle: [0.5, 0.455, 0.5] },
  { picture: star, name: 'зірка', circle: [0.5, 0.524, 0.488] },
  { picture: heart, name: 'серце', circle: [0.5, 0.45, 0.502] },
  { picture: cake, name: 'шматок торта', circle: [0.522, 0.646, 0.52] },
  { picture: cherries, name: 'вишні', circle: [0.531, 0.49, 0.512] },
  { picture: candy, name: 'цукерка', circle: [0.5, 0.5, 0.497] },
  { picture: popsicle, name: 'ескімо', circle: [0.5, 0.504, 0.495] },
  { picture: moon, name: 'місяць', circle: [0.499, 0.501, 0.445] },
  { picture: cup, name: 'чашка какао', circle: [0.486, 0.523, 0.478] },
  { picture: house, name: 'будиночок', circle: [0.495, 0.571, 0.511] },
  { picture: fish, name: 'рибка', circle: [0.507, 0.5, 0.471] },
  { picture: ring, name: 'бублик', circle: [0.5, 0.5, 0.473] },
  { picture: cross, name: 'хрестик', circle: [0.5, 0.5, 0.442] },
  { picture: bear, name: 'желейний ведмедик', circle: [0.5, 0.562, 0.506] },
  { picture: petit, name: 'тістечко', circle: [0.5, 0.574, 0.536] },
  { picture: macaron, name: 'макарон', circle: [0.5, 0.5, 0.463] },
  { picture: strawberry, name: 'полуниця', circle: [0.534, 0.491, 0.491] },
  { picture: pineapple, name: 'ананас', circle: [0.52, 0.498, 0.492] },
  { picture: toffeeApple, name: 'яблуко в карамелі', circle: [0.5, 0.514, 0.517] },
  { picture: melon, name: 'кавун', circle: [0.5, 0.558, 0.485] },
  { picture: orange, name: 'апельсин', circle: [0.5, 0.5, 0.463] },
  { picture: grapes, name: 'виноград', circle: [0.501, 0.494, 0.488] },
  { picture: pear, name: 'груша', circle: [0.552, 0.491, 0.491] },
  { picture: honey, name: 'горщик меду', circle: [0.462, 0.515, 0.452] },
  { picture: teapot, name: 'чайник', circle: [0.502, 0.487, 0.469] },
  { picture: milk, name: 'молоко', circle: [0.518, 0.51, 0.474] },
  { picture: milkshake, name: 'молочний коктейль', circle: [0.543, 0.486, 0.528] },
  { picture: birthdayCake, name: 'торт зі свічками', circle: [0.5, 0.61, 0.535] },
  { picture: pie, name: 'пиріг', circle: [0.5, 0.468, 0.496] },
  { picture: pancakes, name: 'млинці', circle: [0.5, 0.596, 0.506] },
  { picture: tubes, name: 'вафельні трубочки', circle: [0.5, 0.5, 0.528] },
  { picture: eclair, name: 'еклер', circle: [0.498, 0.471, 0.492] },
  { picture: snail, name: 'булочка з корицею', circle: [0.5, 0.5, 0.452] },
  { picture: chocolate, name: 'шоколадка', circle: [0.497, 0.524, 0.533] },
  { picture: bunny, name: 'шоколадний зайчик', circle: [0.5, 0.503, 0.5] },
  { picture: zefir, name: 'зефір', circle: [0.5, 0.556, 0.495] },
  { picture: pudding, name: 'пудинг', circle: [0.5, 0.63, 0.532] },
  { picture: varenyk, name: 'вареник', circle: [0.504, 0.611, 0.487] },
  { picture: mitten, name: 'рукавичка', circle: [0.464, 0.583, 0.458] },
  { picture: horse, name: 'пряниковий коник', circle: [0.491, 0.515, 0.512] },
  { picture: paska, name: 'паска', circle: [0.497, 0.576, 0.473] },
  { picture: pysanka, name: 'писанка', circle: [0.5, 0.49, 0.46] },
  { picture: rooster, name: 'півник на паличці', circle: [0.503, 0.496, 0.503] },
  { picture: nut, name: 'горішок зі згущенкою', circle: [0.496, 0.472, 0.45] },
  { picture: cottonCandy, name: 'солодка вата', circle: [0.5, 0.502, 0.465] },
  { picture: tree, name: 'ялинка', circle: [0.5, 0.509, 0.508] },
  { picture: snowflake, name: 'сніжинка', circle: [0.5, 0.5, 0.479] },
  { picture: butterfly, name: 'метелик', circle: [0.5, 0.44, 0.473] },
  { picture: daisy, name: 'квітка', circle: [0.5, 0.5, 0.479] },
  { picture: mushroom, name: 'грибочок', circle: [0.5, 0.5, 0.463] },
  { picture: cane, name: 'карамельна тростинка', circle: [0.546, 0.509, 0.486] },
  { picture: worm, name: 'желейний черв’ячок', circle: [0.498, 0.491, 0.516] },
  { picture: popcorn, name: 'попкорн', circle: [0.5, 0.516, 0.487] },
  { picture: hedgehog, name: 'їжачок', circle: [0.506, 0.519, 0.507] },
  { picture: swan, name: 'лебідь', circle: [0.542, 0.462, 0.541] },
  { picture: pumpkin, name: 'гарбузик', circle: [0.5, 0.478, 0.465] },
  { picture: duck, name: 'каченя', circle: [0.509, 0.512, 0.493] },
]
