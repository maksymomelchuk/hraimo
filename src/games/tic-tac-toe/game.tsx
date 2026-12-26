import { heroName, T as APP } from '../../texts'
import { type BoardProps, type ScoreProps, defineGame } from '../game'
import { Piece, TrayPicture } from './Tray'
import './board.css'
import { T } from './texts'
import { type TicTacToe, useRound } from './useRound'

const Board = ({ round, frame }: BoardProps<TicTacToe>) => {
  const { board, last, line, taken, result, tapCell } = round
  /** Changes with every tap on a taken square, so the "no, taken" motion starts anew. */
  const refused = (cell: number) => (taken?.cell === cell ? taken.times : 0)
  return (
    <div {...frame} className="o-tray o-board">
      <TrayPicture />
      {board.map((mark, i) => (
        <button
          key={i}
          type="button"
          onClick={() => tapCell(i)}
          aria-label={[T.cell(i + 1), mark && T.marks[mark]].filter(Boolean).join(', ')}
          data-cell={i}
          data-mark={mark ?? undefined}
          data-line={line?.includes(i) || undefined}
          data-last={(last === i && !result) || undefined}
        >
          {mark && (
            <span key={refused(i)} className={refused(i) ? 'o-no' : last === i ? 'o-put' : ''} style={{ '--n': line?.indexOf(i) }}>
              <Piece mark={mark} />
            </span>
          )}
        </button>
      ))}
    </div>
  )
}

const Score = ({ heroes, score, mood }: ScoreProps) => (
  <div className="o-score" role="group" aria-label={APP.score}>
    {(['X', 'O'] as const).map((mark) => (
      <span key={mark} data-mark={mark} data-on={['turn', 'win'].includes(mood(mark)) || undefined}>
        <Piece mark={mark} />
        <i className="spoken">{heroName(heroes[mark])}</i>
        <b key={score[mark]}>{score[mark]}</b>
      </span>
    ))}
  </div>
)

export default defineGame({
  modes: ['two', 'bot'],
  useRound,
  Board,
  Score,
  badge: { Show: Piece, names: T.marks },
  endShowsMs: 1300,
})
