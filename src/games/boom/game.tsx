import { type CSSProperties, type KeyboardEvent, memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Icon } from '../../shell/icons'
import { type BoardProps, type ScoreProps, defineGame } from '../game'
import { Belts } from './Belts'
import { Holes } from './Holes'
import { Entrance } from './Entrance'
import { Book, Star } from './Book'
import { ALL_PICTURES, CHOCOLATE, CLOUD, NET, SWEETS, TOOL_PICTURES, pictureOf } from './pictures.ts'
import { bring } from './lists.ts'
import { begun, reached } from './progress.ts'
import { type Board as Tray, type Goal, H, TIMER_GIVES, W, cellAt, beeTarget, belowOf, movesOf, neighbours, reachOf, xOf, yOf } from './rules.ts'
import { NOT_HERE, TAKE, TOUCH, soundOf } from './sounds.ts'
import { Stage, frameOf } from './stage.ts'
import { T } from './texts'
import { THINGS, type Special } from './things.ts'
import { TOOLS, type Tool } from './tools.ts'
import { useFingers } from './useFingers.ts'
import { type BoomRound, useRound } from './useRound'
import { OnPlate, ShopWindow } from './ShopWindow'
import { bakedAt } from './window.ts'
import './boom.css'
import './window.css'

const pictureOfGoal = ({ what, kind }: Goal, { chocolate }: Tray['plan']) => (what === 'sweet' ? SWEETS[kind]! : what === 'chocolate' ? CHOCOLATE[Math.max(...chocolate) - 1]! : what === 'net' ? NET : what === 'cloud' ? CLOUD : pictureOf({ what, kind: -1, layers: 3 }))

const MovesIcon = () => (
  <Icon strokeWidth="2.8">
    <path d="M4 9h14.5M14.5 4.5 19 9l-4.5 4.5M20 16H5.5M9.5 11.5 5 16l4.5 4.5" />
  </Icon>
)
const DoneIcon = () => (
  <Icon strokeWidth="4.6">
    <path d="m5 12.5 4.8 5L19 7" />
  </Icon>
)

/** The level, and at the end what it has brought. */
const Sign = ({ round, ended, show }: ScoreProps<BoomRound>) => (
  <>
    {ended && round.baked !== null && (
      <button type="button" className="b-fresh" aria-label={T.freshlyBaked(T.baked[bakedAt(round.baked).what])} onClick={() => show(ShopWindow)}>
        <OnPlate place={round.baked} />
        <b aria-hidden>{T.newBaked}</b>
      </button>
    )}
    <div className={ended ? 'o-score b-sign' : 'b-sign'} data-goes-on={round.stars || undefined}>
      <p>{T.level(round.level)}</p>
      {ended && round.stars > 0 && (
        <p className="b-stars" role="img" aria-label={T.solved(round.stars)}>
          {[1, 2, 3].map((k) => (
            <Star key={k} on={round.stars >= k} />
          ))}
        </p>
      )}
      {ended && round.gift && (
        <p className="b-gift" role="img" aria-label={T.gift(round.gift)}>
          <img src={TOOL_PICTURES[round.gift]} alt="" draggable={false} />
        </p>
      )}
    </div>
  </>
)

/** The tray itself: it never changes during a level. */
const Squares = memo(({ board }: { board: Tray }) => {
  const { floor, goals } = board.plan
  const frame = frameOf(floor)
  const there = floor.flatMap((is, cell) => (is ? cell : []))
  const place = (cell: number): CSSProperties => ({ left: `${((xOf(cell) - frame.left) * 100) / frame.cols}%`, top: `${((yOf(cell) - frame.top) * 100) / frame.rows}%` })
  const exits = goals.some((g) => g.what === 'cake') ? there.filter((cell) => belowOf(board.plan, cell) < 0) : []
  return (
    <div className="b-squares" aria-hidden>
      <div>
        {there.map((cell) => (
          <b key={cell} style={place(cell)} />
        ))}
      </div>
      {there.map((cell) => (
        <i key={cell} style={place(cell)} data-odd={(xOf(cell) + yOf(cell)) % 2 || undefined} data-exit={exits.includes(cell) || undefined} />
      ))}
    </div>
  )
}, (a, b) => a.board.plan === b.board.plan)

/** What is wanted next, and whether it was done while everything was still moving. */
type Wish = { do: 'swap'; id: number; other: number } | { do: 'fire'; id: number }

/** Nobody has touched anything for so long: one possible move wiggles. */
const QUIET_MS = 6000
/** With this few moves left the number asks for attention. */
const FEW = 5
/** From this link of a chain on it says so. */
const LONG_CHAIN = 3

const aimsOf = (id: Tool) => TOOLS.find((t) => t.id === id)!.aims

const Board = ({ round, table, frame }: BoardProps<BoomRound>) => {
  const { board, play, over, out, giveUp, novelty, doIt, isBusy, rested, useTool } = round
  const { play: sound, paused } = table
  const box = useMemo(() => frameOf(board.plan.floor), [board.plan])
  const field = useRef<HTMLDivElement>(null)
  const host = useRef<HTMLDivElement>(null)
  const orders = useRef<(HTMLLIElement | null)[]>([])
  const stage = useRef<Stage | null>(null)
  const wish = useRef<Wish | null>(null)
  /** The moves that were left when the goal was reached. */
  const spare = useRef(0)

  /** What the goals show: they count when something arrives, not when it bursts. */
  const [left, setLeft] = useState(board.wanted)
  const [moves, setMoves] = useState(board.moves)
  const [chain, setChain] = useState(0)
  const [chosen, setChosen] = useState<number | null>(null)
  /** Something was done too early and waits. */
  const [waits, setWaits] = useState<number | null>(null)
  const [tool, setTool] = useState<Tool | null>(null)
  const [aimed, setAimed] = useState<number | null>(null)
  const [focus, setFocus] = useState(() => board.plan.floor.indexOf(true))
  /** Counts touches, so that the quiet time begins anew. */
  const [touches, setTouches] = useState(0)

  useLayoutEffect(() => {
    /** Read when a level begins and when the window changes, never while sweets fly. */
    let spots: ({ x: number; y: number } | null)[] = []
    const look = () => {
      const from = field.current!.getBoundingClientRect()
      spots = orders.current.map((el) => {
        const r = el?.querySelector('img')?.getBoundingClientRect()
        return r ? { x: (r.left + r.right) / 2 - from.left, y: (r.top + r.bottom) / 2 - from.top } : null
      })
    }
    const now = new Stage(host.current!, box, {
      spotOf: (goal) => {
        if (!spots.length) look()
        return spots[goal] ?? null
      },
      onGoal: (goal) => {
        setLeft((l) => l.map((n, i) => (i === goal ? Math.max(0, n - 1) : n)))
        orders.current[goal]?.querySelector('img')?.animate([{ transform: 'scale(1.35)' }, { transform: 'none' }], { duration: 220, easing: 'ease-out' })
      },
      onSpent: (count, of) => setMoves((now) => Math.min(now, Math.round(spare.current * (1 - count / of)))),
      onStep: (step, pace) => {
        sound(soundOf(step).map((n) => ({ ...n, at: (n.at ?? 0) * pace })))
        if (step.do === 'boom') setChain(step.chain)
        if (step.do === 'turn' && step.why === 'jam') setLeft((l) => l.map((n, i) => (board.plan.goals[i]!.what === 'jam' ? n + 1 : n)))
        if (step.do === 'pour' && step.drops.length) setLeft((l) => l.map((n, i) => (board.plan.goals[i]!.what === 'chocolate' ? n + step.drops.length : n)))
      },
    })
    const forget = new ResizeObserver(() => void (spots = []))
    forget.observe(field.current!)
    stage.current = now
    now.lay(board)
    return () => {
      forget.disconnect()
      now.end()
    }
    // One stage for the whole level: later boards are played, not laid out anew.
  }, [box, sound])

  // What has just been done is played, and afterwards everything is as the rules say.
  useLayoutEffect(() => {
    if (!play) return
    let over = false
    const { steps, before, after } = play
    const counts = steps[0]?.do !== 'back'
    spare.current = before
    setMoves(counts && after.moves < before && !play.finale ? after.moves : before)
    stage.current!.pace = 1
    void stage.current!.play(steps, after).then(() => {
      if (over) return
      setLeft((l) => (play.finale || after.wanted.every((n) => n <= 0) ? after.wanted.map(() => 0) : l.length ? after.wanted.map((n, i) => Math.max(0, n) + stage.current!.underwayTo(i)) : l))
      setMoves(play.finale ? 0 : after.moves)
      setChain(0)
      rested()
    })
    return () => void (over = true)
  }, [play, rested])

  const refuse = (cell: number) => {
    sound(NOT_HERE)
    stage.current!.refuse(cell)
  }
  const swap = (a: number, b: number) => {
    setChosen(null)
    if (!doIt({ do: 'swap', a, b })) refuse(a)
  }
  const fire = (cell: number) => {
    setChosen(null)
    if (!doIt({ do: 'fire', cell })) refuse(cell)
  }

  // What was wanted while everything moved is done now, if both sweets still lie side by side.
  useEffect(() => {
    const then = wish.current
    if (play) return
    if (!then) {
      // The whisk and the timer need no square: they were only waiting for this.
      // The rules know of a swap before the screen shows it.
      if (!tool || aimsOf(tool) || isBusy()) return
      setTool(null)
      if (!over && !useTool(tool, [])) sound(NOT_HERE)
      return
    }
    wish.current = null
    setWaits(null)
    if (over) return
    const cell = stage.current!.cellOf(then.id)
    if (cell < 0) return
    if (then.do === 'fire') return fire(cell)
    const other = stage.current!.cellOf(then.other)
    if (neighbours(cell).includes(other)) swap(cell, other)
    else refuse(cell)
  })

  const later = (next: Wish) => {
    if (over) return
    wish.current = next
    setWaits(next.id)
    setChosen(null)
    // Whoever is in a hurry does not have to wait for long.
    stage.current!.pace = 0.5
    sound(TOUCH)
  }
  const isSpecial = (cell: number) => {
    const piece = board.cells[cell]
    return !!piece && !board.cloud[cell] && !!THINGS[piece.what].special
  }
  /** A superpower is in the hand already, but the sweets still fall. */
  const hurry = () => {
    stage.current!.pace = 0.5
    sound(NOT_HERE)
  }
  const use = (cells: number[]) => {
    if (play) return hurry()
    const done = useTool(tool!, cells)
    if (done === 'done') sound(TAKE)
    else if (!done) refuse(cells[0]!)
    setTool(null)
    setAimed(null)
  }

  const tap = (cell: number) => {
    setTouches((n) => n + 1)
    const id = stage.current!.idAt(cell)
    if (over) return void (stage.current!.pace = 0.5)
    if (out && !tool) return giveUp()
    if (id === null) return
    if (play && tool) return hurry()
    if (play) {
      // The second of two taps may come while the sweets still fall.
      const from = chosen === null ? -1 : stage.current!.cellOf(chosen)
      if (from >= 0 && neighbours(from).includes(cell)) return later({ do: 'swap', id: chosen!, other: id })
      sound(TOUCH)
      return setChosen(id)
    }
    if (tool) {
      if (aimsOf(tool) === 1) return use([cell])
      if (aimed === null) {
        sound(TOUCH)
        return setAimed(cell)
      }
      if (aimed === cell) return setAimed(null)
      return use([aimed, cell])
    }
    const from = chosen === null ? -1 : stage.current!.cellOf(chosen)
    if (from === cell) return isSpecial(cell) ? fire(cell) : setChosen(null)
    if (from >= 0 && neighbours(from).includes(cell)) return swap(from, cell)
    if (!THINGS[board.cells[cell]!.what].loose || board.net[cell] || board.cloud[cell]) return refuse(cell)
    sound(TOUCH)
    setChosen(id)
  }
  const slide = (cell: number, dx: number, dy: number) => {
    setTouches((n) => n + 1)
    if (over) return void (stage.current!.pace = 0.5)
    if (out && !tool) return giveUp()
    const [x, y] = [xOf(cell) + dx, yOf(cell) + dy]
    const to = x < 0 || y < 0 || x >= W || y >= H ? -1 : cellAt(x, y)
    const [id, other] = [stage.current!.idAt(cell), to < 0 ? null : stage.current!.idAt(to)]
    if (id === null) return
    if (tool) return tap(cell)
    if (other === null) return play ? undefined : refuse(cell)
    if (play) return later({ do: 'swap', id, other })
    swap(cell, to)
  }
  const cellUnder = (x: number, y: number) => {
    const r = field.current!.getBoundingClientRect()
    const [cx, cy] = [Math.floor(((x - r.left) / r.width) * box.cols), Math.floor(((y - r.top) / r.height) * box.rows)]
    if (cx < 0 || cy < 0 || cx >= box.cols || cy >= box.rows) return -1
    const cell = cellAt(cx + box.left, cy + box.top)
    return board.plan.floor[cell] ? cell : -1
  }
  const fingers = useFingers({
    cellAt: cellUnder,
    tap,
    slide,
    drag: tool && aimsOf(tool) === 2 ? (from, to) => (to < 0 ? setAimed(null) : use([from, to])) : undefined,
  })

  // One possible move, after some quiet time, and again and again.
  const quiet = !play && !over && board.moves > 0 && !paused && !novelty && !tool && chosen === null
  useEffect(() => {
    if (!quiet) return
    const every = movesOf(board)
    const swaps = every.filter((m) => m.do === 'swap')
    // Sometimes a special sweet can only be tapped.
    const all = swaps.length ? swaps : every
    const move = all[(board.moves * 7) % Math.max(1, all.length)]
    if (!move) return
    const show = () => (move.do === 'swap' ? stage.current?.nudge(move.a, move.b) : move.do === 'fire' && stage.current?.nudge(move.cell, move.cell))
    const first = setTimeout(show, board.plan.level === 1 ? QUIET_MS / 3 : QUIET_MS)
    const again = setInterval(show, QUIET_MS)
    return () => {
      clearTimeout(first)
      clearInterval(again)
    }
  }, [quiet, board, touches])

  const press = (id: Tool) => {
    if (over) return
    setTouches((n) => n + 1)
    setChosen(null)
    setAimed(null)
    if (tool === id) return setTool(null)
    if (!round.tools.find((t) => t.id === id)!.left) return sound(NOT_HERE)
    sound(TAKE)
    // While the sweets fall it is taken all the same, and waits. The rules know that they fall before the screen shows it.
    const falls = !!play || isBusy()
    if (falls) stage.current!.pace = 0.5
    if (falls || aimsOf(id)) return setTool(id)
    setTool(null)
    if (!useTool(id, [])) sound(NOT_HERE)
  }

  const walk = (e: KeyboardEvent) => {
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
    if (e.key === 'Escape') return void (setTool(null), setAimed(null), setChosen(null))
    if (!step) return
    e.preventDefault()
    const from = Number((e.target as HTMLElement).dataset.cell ?? focus)
    for (let [x, y] = [xOf(from) + step[0]!, yOf(from) + step[1]!]; x >= 0 && y >= 0 && x < W && y < H; x += step[0]!, y += step[1]!) {
      const cell = cellAt(x, y)
      if (!board.plan.floor[cell]) continue
      setFocus(cell)
      return field.current!.querySelector<HTMLElement>(`[data-cell="${cell}"]`)?.focus()
    }
  }

  const lit = chosen === null ? -1 : (stage.current?.cellOf(chosen) ?? -1)
  const waiting = waits === null ? -1 : (stage.current?.cellOf(waits) ?? -1)
  // Whoever touches a special sweet sees what it will do.
  const shows = !play && lit >= 0 && isSpecial(lit) && board.cells[lit]!.what !== 'ring' ? (board.cells[lit]!.what === 'bee' ? [{ cell: beeTarget(board, lit) }] : reachOf(board.cells[lit]!.what as Special, lit)).filter(({ cell }) => board.plan.floor[cell]) : []
  const mark = (cell: number, name: string) => <i key={`${name} ${cell}`} className="b-mark" data-is={name} style={{ transform: `translate(${(xOf(cell) - box.left) * 100}%, ${(yOf(cell) - box.top) * 100}%)` }} />
  const onBelt = useMemo(() => new Set(board.plan.belts?.flat()), [board.plan])
  const label = useCallback(
    (cell: number) => {
      // What lies under the flour nobody can see, and so it is not told either.
      const piece = board.cloud[cell] ? null : board.cells[cell]
      return [`${T.square(xOf(cell) - box.left + 1, yOf(cell) - box.top + 1)}: ${board.cloud[cell] ? T.underFlour : piece ? T.piece(piece.what, piece.kind) : T.empty}`, piece?.likes !== undefined && T.likes(piece.likes, piece.layers), piece?.what === 'fountain' && T.runsOver(piece.layers), piece?.what === 'giant' && !piece.layers && T.eaten, piece?.what === 'pie' && T.burnsIn(piece.layers), onBelt.has(cell) && T.onBelt, board.net[cell] && T.inCaramel, board.chocolate[cell] && T.onChocolate].filter(Boolean).join(', ')
    },
    [board, box, onBelt],
  )

  const tapped = useRef(tap)
  useEffect(() => void (tapped.current = tap))
  // Kept, because the numbers above change many times while the sweets move.
  const squares = useMemo(
    () =>
      board.plan.floor.map((there, cell) =>
        there ? (
          <button
            type="button"
            key={cell}
            className="b-cell"
            data-cell={cell}
            data-holds={board.cells[cell]?.kind === -1 ? board.cells[cell]?.what : board.cells[cell]?.kind}
            data-held={board.net[cell] || board.cloud[cell] || undefined}
            tabIndex={cell === focus ? 0 : -1}
            aria-label={label(cell)}
            aria-pressed={cell === lit || cell === aimed || undefined}
            style={{ left: `${((xOf(cell) - box.left) * 100) / box.cols}%`, top: `${((yOf(cell) - box.top) * 100) / box.rows}%` }}
            onClick={(e) => {
              // Fingers and the mouse have been heard already.
              if (!e.detail) tapped.current(cell)
            }}
          />
        ) : null,
      ),
    [board, box, focus, lit, aimed, label],
  )

  return (
    <div {...frame} className="b-board" data-feels={round.feels ?? undefined} data-moves={!!play || undefined} data-out={out || undefined}>
      <div className="b-scene" style={{ '--cols': box.cols, '--rows': box.rows }} inert={!!novelty}>
        <div className="b-orders" role="group" aria-label={T.goals}>
          <p className="b-moves" key={moves > board.plan.moves ? 'more' : 'moves'} data-few={(moves <= FEW && !over) || undefined} role="img" aria-label={T.movesLeft(moves)}>
            <MovesIcon />
            <b key={moves}>{moves}</b>
          </p>
          <ul>
            {board.plan.goals.map((goal, i) => (
              <li key={i} ref={(el) => void (orders.current[i] = el)} data-done={!left[i] || undefined} role="img" aria-label={T.goal(T.wanted(goal.what, goal.kind), left[i]!)}>
                <img src={pictureOfGoal(goal, board.plan)} alt="" draggable={false} />
                {left[i] ? <b>{left[i]}</b> : <DoneIcon />}
              </li>
            ))}
          </ul>
        </div>

        <div className="b-field" ref={field} data-aims={tool ?? undefined} onKeyDown={walk} {...fingers}>
          <Squares board={board} />
          {board.plan.belts && <Belts belts={board.plan.belts} frame={box} />}
          {board.plan.holes && <Holes holes={board.plan.holes} frame={box} />}
          <div className="b-marks-below">{shows.map(({ cell }) => mark(cell, 'reach'))}</div>
          <div className="b-pieces">
            <div ref={host} />
          </div>
          <div className="b-marks-above">
            {lit >= 0 && mark(lit, 'chosen')}
            {waiting >= 0 && mark(waiting, 'waits')}
            {aimed !== null && mark(aimed, 'chosen')}
          </div>
          {squares}
          {chain >= LONG_CHAIN && (
            <p className="b-boom" key={chain} style={{ '--big': Math.min(chain, 8) }} aria-hidden>
              {T.boom}
            </p>
          )}
        </div>

        <div className="b-tools" role="group" aria-label={T.tools}>
          {round.tools.map(({ id, left: n }) => (
            <button type="button" key={id} className="b-tool" data-tool={id} aria-pressed={tool === id} aria-disabled={!n || undefined} aria-label={T.tool(id, n)} onClick={() => press(id)}>
              <img src={TOOL_PICTURES[id]} alt="" draggable={false} />
              <strong>{id === 'timer' && n ? `+${TIMER_GIVES}` : n}</strong>
              <i aria-hidden>
                {[1, 2, 3].map((k) => (
                  <u key={k} data-on={n >= k || undefined} />
                ))}
              </i>
            </button>
          ))}
        </div>
      </div>
      {novelty && <Entrance key={novelty.id} novelty={novelty} close={round.closeNovelty} />}
    </div>
  )
}

/** So long the game waits for its list. A hanging network must not keep it closed. */
const PATIENCE_MS = 2500

// Whoever is far needs more of the list of levels than the piece that is always there. Without it a level still opens.
await Promise.race([bring(reached()).catch(() => {}), new Promise((done) => setTimeout(done, PATIENCE_MS))])

export default defineGame<BoomRound, number>({
  modes: ['one'],
  scoreIsNothingToLose: true,
  useRound,
  Board,
  Score: Sign,
  setting: {
    /** Whoever opens the app again goes on where it was left. */
    get first() {
      return begun()?.level ?? reached()
    },
    Choice: Book,
  },
  endShowsMs: 900,
  pictures: ALL_PICTURES,
})
