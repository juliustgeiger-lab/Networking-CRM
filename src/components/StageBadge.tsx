import { stageLabel, stageColor } from '../lib/types'

export function StageBadge({ stage }: { stage: string }) {
  const color = stageColor(stage)
  return (
    <span
      className="chip"
      style={{
        background: `${color}1F`,
        color,
        border: `1px solid ${color}33`,
      }}
    >
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: color }} />
      {stageLabel(stage)}
    </span>
  )
}
