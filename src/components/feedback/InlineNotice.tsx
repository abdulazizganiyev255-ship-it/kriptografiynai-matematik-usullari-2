import { CircleAlert, Info, TriangleAlert } from 'lucide-react'

interface InlineNoticeProps {
  variant: 'error' | 'warning' | 'info'
  message: string
}

export function InlineNotice({ variant, message }: InlineNoticeProps) {
  const Icon = variant === 'error' ? CircleAlert : variant === 'warning' ? TriangleAlert : Info
  return (
    <div
      className={`inline-notice ${variant}`}
      role={variant === 'error' ? 'alert' : 'status'}
    >
      <Icon size={17} aria-hidden="true" style={{ flexShrink: 0, marginTop: 2 }} />
      <span>{message}</span>
    </div>
  )
}
