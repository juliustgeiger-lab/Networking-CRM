import { initials } from '../lib/format'

export function PersonAvatar({ name, size = 40 }: { name: string; size?: number }) {
  return (
    <div
      className="flex items-center justify-center rounded-full font-semibold shrink-0"
      style={{
        width: size,
        height: size,
        background: 'linear-gradient(135deg, rgba(0,122,255,0.22), rgba(88,86,214,0.18))',
        border: '1px solid rgba(0,122,255,0.22)',
        color: 'rgba(0,30,80,0.78)',
        fontSize: Math.floor(size * 0.38),
        boxShadow: '0 1px 0 rgba(255,255,255,0.9) inset',
      }}
    >
      {initials(name) || '?'}
    </div>
  )
}
