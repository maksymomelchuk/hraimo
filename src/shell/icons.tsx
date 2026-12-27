import type { SVGProps } from 'react'

export const Icon = (props: SVGProps<SVGSVGElement>) => (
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
export const StarIcon = () => (
  <Icon fill="currentColor" strokeWidth="2">
    <path d="m12 3 2.7 5.8 6.3.8-4.6 4.4 1.2 6.3L12 17.2l-5.6 3.1 1.2-6.3L3 9.6l6.3-.8z" />
  </Icon>
)
export const InstallIcon = () => (
  <Icon>
    <rect x="5" y="2" width="14" height="20" rx="3.5" />
    <path d="M12 6.8v8.4M8.4 11.8l3.6 3.6 3.6-3.6" />
  </Icon>
)
// The next four look like the buttons of the iPhone they stand for, so their lines are thin.
export const ShareIcon = () => (
  <Icon strokeWidth="1.8">
    <path d="M8.5 9H6v12h12V9h-2.5M12 14.5V3M8.6 6.2 12 2.8l3.4 3.4" />
  </Icon>
)
export const DotsIcon = () => (
  <Icon fill="currentColor" stroke="none">
    <circle cx="5" cy="12" r="1.9" />
    <circle cx="12" cy="12" r="1.9" />
    <circle cx="19" cy="12" r="1.9" />
  </Icon>
)
export const DownIcon = () => (
  <Icon strokeWidth="1.8">
    <path d="m5 9 7 7 7-7" />
  </Icon>
)
export const PlusSquareIcon = () => (
  <Icon strokeWidth="1.8">
    <rect x="3.5" y="3.5" width="17" height="17" rx="4" />
    <path d="M12 8v8M8 12h8" />
  </Icon>
)
export const SoundIcon = ({ on }: { on: boolean }) => (
  <Icon>
    <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z" fill="currentColor" />
    {on ? <path d="M15.5 9.5a4 4 0 0 1 0 5M18.3 6.5a8.5 8.5 0 0 1 0 11" /> : <path d="m16 9.5 5 5m0-5-5 5" />}
  </Icon>
)
