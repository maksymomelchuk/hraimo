import type { Baked } from './window.ts'

const files = import.meta.glob<string>('./baked/*.webp', { eager: true, import: 'default' })
export const pictureOfBaked = (what: Baked) => files[`./baked/${what}.webp`]!
