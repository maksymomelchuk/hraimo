import { useEffect, useRef } from 'react'
import { PlayIcon } from '../../shell/icons'
import { LETTERS, type Novelty } from './novelties.ts'
import { pictureOfNew } from './pictures.ts'
import { type Action, type Board, CELLS, type Plan, W, act, begin, cellAt } from './rules.ts'
import { FROM } from './recipes.ts'
import { BeltSign, Belts } from './Belts'
import { Stage } from './stage.ts'
import { T } from './texts'
import { TOOLS } from './tools.ts'

/** The tray of a novelty as a board: it plays by the same rules as every other one. */
function boardOf({ tray, level, belt }: Novelty): Board {
  const squares = Array.from({ length: CELLS }, (_, cell) => cell)
  const signs = squares.map((cell) => tray[Math.floor(cell / W)]?.replace(/([*#])(?=\S)/g, '$1 ').replace(/ +/g, ' ').split(' ')[cell % W] ?? '')
  const plan: Plan = { level, kinds: [0, 1, 2, 3], floor: signs.map(Boolean), things: [], chocolate: signs.map((s) => (s.includes('*') ? 1 : 0)), net: signs.map((s) => s.includes('#')), goals: [], cakes: 0, moves: 99, ...(level >= FROM.bee && { bees: true, fuse: 3, goals: [{ what: 'box' as const, kind: -1, count: 9 }] }), ...(belt !== undefined && { belts: [squares.filter((cell) => Math.floor(cell / W) === belt && signs[cell])] }) }
  // Only a place to start from: nothing of what it deals stays.
  const board = begin({ ...plan, floor: squares.map(() => true), net: squares.map(() => false), belts: undefined })
  board.plan = plan
  board.net = [...plan.net]
  board.cells = signs.map((sign, i) => {
    if (!sign) return null
    const what = LETTERS[sign[0]!]
    return { id: 1000 + i, what: what ?? 'sweet', kind: what ? -1 : Number(sign[0]) - 1, layers: Number(sign[1]) || 1 }
  })
  return board
}

const Hand = () => (
  <svg viewBox="0 0 24 24" aria-hidden>
    <path d="M9.2 12.6V4.4a2 2 0 0 1 4 0v5.2l4.9 1.1a2.6 2.6 0 0 1 2 3l-.8 4.6a4.4 4.4 0 0 1-4.3 3.6h-2.6a4.4 4.4 0 0 1-3.4-1.6l-4.4-5.4a1.7 1.7 0 0 1 2.4-2.4z" fill="#fff" stroke="#4c0f28" strokeWidth="1.5" strokeLinejoin="round" />
  </svg>
)

/** What is new shows itself: a hand does it, the tray answers, again and again until somebody wants to play. */
export const Entrance = ({ novelty, close }: { novelty: Novelty; close: () => void }) => {
  const host = useRef<HTMLDivElement>(null)
  const hand = useRef<HTMLSpanElement>(null)
  /** Only the timer needs it: what it does happens to the moves. */
  const left = useRef<HTMLElement>(null)
  const rows = novelty.tray.length
  const cols = boardOf(novelty).plan.floor.slice(0, W).filter(Boolean).length
  const tool = TOOLS.find((t) => t.id === novelty.id)

  useEffect(() => {
    let over = false
    const stages: Stage[] = []
    const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
    const point = (x: number, y: number, shown: number) => {
      // It may have been closed in the meantime.
      if (over) return
      hand.current!.style.transform = `translate(${x * 100 + 34}%, ${y * 100 + 42}%)`
      hand.current!.style.opacity = `${shown}`
    }
    const show = async () => {
      while (!over) {
        stages.pop()?.end()
        const board = boardOf(novelty)
        const stage = new Stage(host.current!, { left: 0, top: 0, cols, rows })
        stages.push(stage)
        stage.lay(board)
        board.moves = 1
        if (left.current) left.current.textContent = `${board.moves}`
        const [first] = novelty.moves
        point(first![0], first![1], 0)
        await wait(700)
        for (const [x, y, x2, y2] of novelty.moves) {
          if (over) return
          point(x, y, 1)
          await wait(520)
          hand.current?.setAttribute('data-down', '')
          await wait(190)
          if (over) return
          point(x2, y2, 1)
          await wait(130)
          if (over) return
          const [a, b] = [cellAt(x, y), cellAt(x2, y2)]
          const action: Action = tool ? tool.does([a, b]) : a === b ? { do: 'fire', cell: a } : { do: 'swap', a, b }
          const steps = act(board, action) ?? []
          hand.current?.removeAttribute('data-down')
          hand.current!.style.opacity = '0'
          // On such a small tray the end does not matter: it is not mixed, and long chains would only distract.
          const until = steps.findIndex((s, i) => (s.do === 'mix' && novelty.id !== 'whisk') || (s.do === 'boom' && i > 6))
          if (until >= 0) {
            await stage.play(steps.slice(0, until), board)
            break
          }
          await stage.play(steps, board)
          if (over) return
          if (left.current && steps[0]?.do === 'moves') {
            left.current.textContent = `${board.moves}`
            left.current.animate([{ transform: 'scale(1.6)' }, { transform: 'none' }], { duration: 420, easing: 'ease-out' })
            await wait(900)
          }
          await wait(250)
        }
        await wait(1100)
      }
    }
    void show()
    return () => {
      over = true
      stages.pop()?.end()
    }
  }, [novelty, tool, cols, rows])

  return (
    <div className="b-new" data-rows={rows}>
      <div className="b-new-card">
        <p>
          {novelty.id === 'belt' ? <BeltSign /> : <img src={pictureOfNew(novelty.id)} alt="" draggable={false} />}
          {T.names[novelty.id]}
        </p>
        {tool?.id === 'timer' && <b className="b-new-moves" ref={left} aria-hidden />}
        <div className="b-new-tray" style={{ '--cols': cols, '--rows': rows }}>
          <div className="b-squares" aria-hidden>
            {Array.from({ length: cols * rows }, (_, i) => (
              <i key={i} data-odd={(((i % cols) + Math.floor(i / cols)) % 2) || undefined} />
            ))}
          </div>
          {novelty.belt !== undefined && <Belts belts={boardOf(novelty).plan.belts!} frame={{ left: 0, top: 0, cols, rows }} />}
          <div className="b-pieces">
            <div ref={host} />
          </div>
          <span className="b-hand" ref={hand}>
            <Hand />
          </span>
        </div>
        <button type="button" className="b-go" onClick={close} autoFocus>
          <PlayIcon />
          {T.understood}
        </button>
      </div>
    </div>
  )
}
