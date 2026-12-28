import { useState } from 'react'
import { BackIcon, Icon } from '../../shell/icons'
import type { ShowSheet } from '../game'
import { WAVE } from './levels.ts'
import { NOVELTIES } from './novelties.ts'
import { NewSign } from './NewSign'
import { reached, starsOf } from './progress.ts'
import { T } from './texts'
import { OnPlate, ShopWindow } from './ShopWindow'
import { bakedBy } from './window.ts'

const FarBackIcon = () => (
  <Icon strokeWidth="3.4">
    <path d="M11.5 5 4.5 12l7 7M19.5 5l-7 7 7 7" />
  </Icon>
)
const NewestIcon = () => (
  <Icon strokeWidth="3.4">
    <path d="m6 5 7 7-7 7M18.5 5v14" />
  </Icon>
)
export const Star = ({ on }: { on: boolean }) => (
  <svg viewBox="0 0 24 24" className="b-star" data-on={on || undefined} aria-hidden>
    <path d="m12 2.6 2.9 6 6.6.9-4.8 4.6 1.2 6.5-5.9-3.2-5.9 3.2 1.2-6.5L2.5 9.5l6.6-.9z" />
  </svg>
)

/** So many pages at once, for whoever has got further than that: the more there are, the larger the leap. */
const farOf = (pages: number) => Math.max(10, Math.round(Math.sqrt(pages) / 5) * 5)
const pageOf = (level: number) => Math.floor((level - 1) / WAVE)

/** The book of recipes: a page is one wave of levels, and its bookmarks show what is new there. */
export const Book = ({ value, choose, show }: { value: number; choose: (level: number) => void; show: ShowSheet }) => {
  const [page, setPage] = useState(pageOf(value))
  // It stays on the screen while a level is played, and that may lead to the next page.
  const [shown, setShown] = useState(value)
  if (shown !== value) {
    setShown(value)
    setPage(pageOf(value))
  }
  const newest = pageOf(reached())
  const leap = farOf(newest)
  const far = newest >= leap
  const last = Math.max(newest, 7) + 1
  const baked = bakedBy(reached())
  return (
    <div className="b-book" data-far={far || undefined} role="group" aria-label={T.levels}>
      <div className="b-marks" aria-hidden>
        {NOVELTIES.filter((n) => n.id !== 'slide' && n.id !== 'pairs' && pageOf(n.level) === page).map((n) => (
          <span key={n.id} data-secret={n.level > reached() || undefined}>
            <NewSign id={n.id} />
          </span>
        ))}
      </div>
      <button type="button" className="b-to-window" aria-label={T.toWindow(baked)} onClick={() => show(ShopWindow)}>
        <OnPlate place={Math.max(0, baked - 1)} waits={baked ? undefined : 'next'} />
        {baked > 0 && <b>{baked}</b>}
      </button>
      <button type="button" className="b-turn" aria-label={T.earlier} disabled={!page} onClick={() => setPage(page - 1)}>
        <BackIcon />
      </button>
      {far && (
        <button type="button" className="b-turn b-far" aria-label={T.farBack(leap * WAVE)} disabled={!page} onClick={() => setPage(Math.max(page - leap, 0))}>
          <FarBackIcon />
        </button>
      )}
      {Array.from({ length: WAVE }, (_, i) => page * WAVE + i + 1).map((n) => {
        const locked = n > reached()
        const stars = starsOf(n)
        return (
          <button
            type="button"
            key={n}
            className="b-level"
            disabled={locked}
            aria-pressed={n === value}
            aria-label={[T.level(n), locked ? T.locked : n < reached() && T.solved(stars)].filter(Boolean).join(', ')}
            onClick={() => choose(n)}
          >
            <span style={{ '--digits': `${n}`.length }}>{n}</span>
            {!locked && (
              <i aria-hidden>
                {[1, 2, 3].map((k) => (
                  <Star key={k} on={stars >= k} />
                ))}
              </i>
            )}
          </button>
        )
      })}
      <button type="button" className="b-turn" data-later aria-label={T.later} disabled={page >= last} onClick={() => setPage(page + 1)}>
        <BackIcon />
      </button>
      {far && (
        <button type="button" className="b-turn b-far" data-later aria-label={T.newest} disabled={page === newest} onClick={() => setPage(newest)}>
          <NewestIcon />
        </button>
      )}
    </div>
  )
}
