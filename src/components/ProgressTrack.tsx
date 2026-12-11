import { VehicleArt } from './VehicleArt'

/** 電車が線路を進む進捗バー。index 問目まで進んでいる */
export function ProgressTrack(props: { index: number; total: number; color: string; runnerId: string }) {
  const { index, total, color, runnerId } = props
  const ratio = total <= 1 ? 0 : index / (total - 1)
  return (
    <div className="relative mx-8 h-14" aria-label={`${index + 1} もんめ / ${total} もん`}>
      <div className="absolute left-0 right-0 top-1/2 h-2 -translate-y-1/2 rounded" style={{ backgroundColor: color }} />
      {Array.from({ length: total }, (_, i) => (
        <div
          key={i}
          className="absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-4 bg-white"
          style={{ left: `${total <= 1 ? 0 : (i / (total - 1)) * 100}%`, borderColor: color }}
        />
      ))}
      <div
        data-testid="runner"
        data-runner={runnerId}
        className="absolute -top-3 -translate-x-1/2 transition-all duration-500"
        style={{ left: `${ratio * 100}%` }}
        aria-hidden
      >
        <VehicleArt id={runnerId} size={88} />
      </div>
    </div>
  )
}
