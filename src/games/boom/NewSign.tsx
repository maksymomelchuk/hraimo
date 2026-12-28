import { BeltSign } from './Belts'
import { HolesSign } from './Holes'
import type { Novelty } from './novelties.ts'
import { pictureOfNew } from './pictures.ts'

/** What stands for something new, on its card and in the book. */
export const NewSign = ({ id }: { id: Novelty['id'] }) => (id === 'belt' ? <BeltSign /> : id === 'holes' ? <HolesSign /> : <img src={pictureOfNew(id)} alt="" draggable={false} />)
