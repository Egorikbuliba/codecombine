import type { SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement> & { size?: number }

function Base({ size = 16, children, ...props }: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  )
}

export function PlusIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M12 5v14M5 12h14" />
    </Base>
  )
}

export function ArrowLeftIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M19 12H5M11 18l-6-6 6-6" />
    </Base>
  )
}

export function DownloadIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
    </Base>
  )
}

export function CopyIcon(props: IconProps) {
  return (
    <Base {...props}>
      <rect x="9" y="9" width="11" height="11" rx="1.5" />
      <path d="M5 15V5a1 1 0 0 1 1-1h10" />
    </Base>
  )
}

export function TrashIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" />
    </Base>
  )
}

export function PenIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M4 20l4.5-1 10-10a2.1 2.1 0 0 0-3-3l-10 10L4 20Z" />
      <path d="M13.5 7.5l3 3" />
    </Base>
  )
}

export function XIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M6 6l12 12M18 6L6 18" />
    </Base>
  )
}

export function UndoIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M9 7H4v5M4 12a8 8 0 1 0 3-6.2" />
    </Base>
  )
}

export function RedoIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M15 7h5v5M20 12a8 8 0 1 1-3-6.2" />
    </Base>
  )
}

export function SearchIcon(props: IconProps) {
  return (
    <Base {...props}>
      <circle cx="11" cy="11" r="6" />
      <path d="M16 16l4 4" />
    </Base>
  )
}

export function SettingsIcon(props: IconProps) {
  return (
    <Base {...props}>
      <circle cx="12" cy="12" r="3" />
      <path d="M19 12a7 7 0 0 0-.1-1l2-1.5-2-3.4-2.3 1a7 7 0 0 0-1.7-1L14.5 3h-5l-.4 3a7 7 0 0 0-1.7 1l-2.3-1-2 3.4L5 11a7 7 0 0 0 0 2l-2 1.5 2 3.4 2.3-1a7 7 0 0 0 1.7 1l.4 3h5l.4-3a7 7 0 0 0 1.7-1l2.3 1 2-3.4-2-1.5a7 7 0 0 0 .1-1Z" />
    </Base>
  )
}

export function LinkIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M10 13a5 5 0 0 0 7 0l2-2a5 5 0 0 0-7-7l-1 1" />
      <path d="M14 11a5 5 0 0 0-7 0l-2 2a5 5 0 0 0 7 7l1-1" />
    </Base>
  )
}

export function MoreIcon(props: IconProps) {
  return (
    <Base {...props}>
      <circle cx="5" cy="12" r="1" fill="currentColor" />
      <circle cx="12" cy="12" r="1" fill="currentColor" />
      <circle cx="19" cy="12" r="1" fill="currentColor" />
    </Base>
  )
}

export function SquareIcon(props: IconProps) {
  return (
    <Base {...props}>
      <rect x="4" y="4" width="16" height="16" rx="1.5" />
    </Base>
  )
}

export function CircleIcon(props: IconProps) {
  return (
    <Base {...props}>
      <circle cx="12" cy="12" r="8" />
    </Base>
  )
}

export function DiamondIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M12 3l9 9-9 9-9-9 9-9Z" />
    </Base>
  )
}

export function TriangleIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M12 4l9 16H3L12 4Z" />
    </Base>
  )
}

export function GroupIcon(props: IconProps) {
  return (
    <Base {...props}>
      <rect x="3" y="3" width="8" height="8" rx="1" />
      <rect x="13" y="13" width="8" height="8" rx="1" />
      <path d="M11 7h4a2 2 0 0 1 2 2v4" strokeDasharray="2 2" />
    </Base>
  )
}

export function CheckIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M5 12l4 4L19 6" />
    </Base>
  )
}

export function FileTextIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M7 3h7l4 4v14H7V3Z" />
      <path d="M14 3v4h4M10 12h5M10 16h5" />
    </Base>
  )
}

export function CodeIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M8 8l-4 4 4 4M16 8l4 4-4 4M14 5l-4 14" />
    </Base>
  )
}

export function BracesIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M9 4H7a2 2 0 0 0-2 2v3a2 2 0 0 1-2 2 2 2 0 0 1 2 2v3a2 2 0 0 0 2 2h2M15 4h2a2 2 0 0 1 2 2v3a2 2 0 0 0 2 2 2 2 0 0 0-2 2v3a2 2 0 0 1-2 2h-2" />
    </Base>
  )
}

export function UploadIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M12 20V9M7 14l5-5 5 5M5 4h14" />
    </Base>
  )
}

export function GridIcon(props: IconProps) {
  return (
    <Base {...props}>
      <rect x="4" y="4" width="6" height="6" rx="1" />
      <rect x="14" y="4" width="6" height="6" rx="1" />
      <rect x="4" y="14" width="6" height="6" rx="1" />
      <rect x="14" y="14" width="6" height="6" rx="1" />
    </Base>
  )
}

export function MenuIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </Base>
  )
}

export function TextIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M5 6h14M12 6v13M8 19h8" />
    </Base>
  )
}

export function BrushIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M4 20c2.5 0 3.5-1.5 4-3l8-8 3 3-8 8c-1.5.5-3 1.5-3 4H4v-4Z" />
      <path d="M14 6l4-4 4 4-4 4" />
    </Base>
  )
}

export function PaletteIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 0-4h-1a2 2 0 0 1 0-4h4a4 4 0 0 0 4-4 6 6 0 0 0-8-6Z" />
      <circle cx="7.5" cy="10" r="1" fill="currentColor" />
      <circle cx="9.5" cy="6.5" r="1" fill="currentColor" />
      <circle cx="14" cy="7" r="1" fill="currentColor" />
    </Base>
  )
}

export function VolumeIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M4 9v6h4l5 4V5L8 9H4Z" />
      <path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11" />
    </Base>
  )
}

export function VolumeOffIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M4 9v6h4l5 4V5L8 9H4Z" />
      <path d="M16 10l5 5M21 10l-5 5" />
    </Base>
  )
}

export function MicIcon(props: IconProps) {
  return (
    <Base {...props}>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5 11a7 7 0 0 0 14 0M12 18v3M9 21h6" />
    </Base>
  )
}

export function StopIcon(props: IconProps) {
  return (
    <Base {...props}>
      <rect x="6" y="6" width="12" height="12" />
    </Base>
  )
}

export function PlayIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M8 5l11 7-11 7V5Z" fill="currentColor" />
    </Base>
  )
}

export function PauseIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M7 5h4v14H7V5ZM13 5h4v14h-4V5Z" fill="currentColor" />
    </Base>
  )
}

export function EyeIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6Z" />
      <circle cx="12" cy="12" r="2.5" />
    </Base>
  )
}

export function EyeOffIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M3 3l18 18M10.6 6.2A10.5 10.5 0 0 1 12 6c5.5 0 9 6 9 6a17 17 0 0 1-3 3.4M6 7.5C4 9.2 3 12 3 12s3.5 6 9 6a9.6 9.6 0 0 0 4-1" />
    </Base>
  )
}

export function ChevronUpIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M6 15l6-6 6 6" />
    </Base>
  )
}

export function ConnectorIcon(props: IconProps) {
  return (
    <Base {...props}>
      <rect x="3" y="4" width="6" height="6" rx="0.5" />
      <rect x="15" y="14" width="6" height="6" rx="0.5" />
      <path d="M9 7h3v10h3" />
      <path d="M13 15l2 2-2 2" />
    </Base>
  )
}

export function BoldIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M7 4h6a4 4 0 0 1 0 8H7V4ZM7 12h7a4 4 0 0 1 0 8H7v-8Z" />
    </Base>
  )
}

export function LogOutIcon(props: IconProps) {
  return (
    <Base {...props}>
      <path d="M14 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4" />
      <path d="M10 8l-4 4 4 4" />
      <path d="M6 12h9" />
    </Base>
  )
}
