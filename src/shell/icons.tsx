import type { SVGProps } from 'react'

const Icon = (props: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden {...props} />
)

export const HomeIcon = () => (
  <Icon>
    <path d="M3.5 11.5 12 4l8.5 7.5M6 10.5V20h12v-9.5" />
  </Icon>
)
export const BackIcon = () => (
  <Icon>
    <path d="M14.5 5 7.5 12l7 7" />
  </Icon>
)
export const NextIcon = () => (
  <Icon>
    <path d="m9.5 5 7 7-7 7" />
  </Icon>
)
export const PlayIcon = () => (
  <Icon fill="currentColor">
    <path d="M8 5.5v13l10.5-6.5z" />
  </Icon>
)
export const AgainIcon = () => (
  <Icon>
    <path d="M19.5 12A7.5 7.5 0 1 1 17 6.4L19.5 8.5M19.5 3.5v5h-5" />
  </Icon>
)
export const SoundIcon = ({ on }: { on: boolean }) => (
  <Icon>
    <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" />
    {on ? <path d="M15.5 9.5a4 4 0 0 1 0 5M18.3 6.5a8.5 8.5 0 0 1 0 11" /> : <path d="m16 9.5 5 5m0-5-5 5" />}
  </Icon>
)
