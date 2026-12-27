import { findTurn } from './endless.ts'

onmessage = ({ data: level }: MessageEvent<number>) => postMessage({ level, turn: findTurn(level) })
