import { ART, type Paint } from './vehicleArtTable'

/** 電車・車の絵。silhouette のときは 黒い かげ（まだ なかまでない） */
export function VehicleArt(props: { id: string; size?: number; silhouette?: boolean; className?: string }) {
  const { id, size = 160, silhouette = false, className } = props
  const paint: Paint = (color) => (silhouette ? '#1f2937' : color)
  const draw = ART[id] ?? ART.futsu
  return (
    <svg viewBox="0 0 160 80" width={size} height={size / 2} data-testid={`art-${id}`} className={className} aria-hidden>
      {draw(paint)}
    </svg>
  )
}

