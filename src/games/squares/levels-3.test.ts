import { it } from 'vitest'
import { eachLevelBeatsTheOneBelow } from './levels'

it('each level beats the one below it on 3x3', { timeout: 60_000 }, () => eachLevelBeatsTheOneBelow(3))
