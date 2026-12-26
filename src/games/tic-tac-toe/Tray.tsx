import type { Mark } from '../../shell/types'
import o from './img/o.webp'
import tray from './img/tray.webp'
import x from './img/x.webp'
import './tray.css'

export const Piece = ({ mark }: { mark: Mark }) => <img className="o-piece" src={mark === 'X' ? x : o} alt="" draggable={false} />
export const TrayPicture = () => <img src={tray} alt="" />

const SHOWCASE: (Mark | null)[] = ['X', null, 'O', 'O', 'X', null, null, 'O', 'X']

/** A game in the middle, for the shelf. */
export const ShelfTray = () => (
  <span className="o-tray" aria-hidden>
    <TrayPicture />
    {SHOWCASE.map((mark, i) => (
      <i key={i}>{mark && <Piece mark={mark} />}</i>
    ))}
  </span>
)
