import { it } from 'vitest'
import { eachLevelBeatsTheOneBelow } from './levels'

it('each level beats the one below it on 5x5', { timeout: 60_000 }, () => eachLevelBeatsTheOneBelow(5))
