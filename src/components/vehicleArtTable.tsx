// 電車・はたらく くるまの 自作の絵（横向き・右向き）。実在車両のロゴ・写真・キャラクターは使わない
import type { ReactElement } from 'react'

const wheel = ({ x, y = 66, r = 7, c }: { x: number; y?: number; r?: number; c: Paint }) => (
  <g>
    <circle cx={x} cy={y} r={r} fill={c('#1f2937')} />
    <circle cx={x} cy={y} r={r * 0.4} fill={c('#9ca3af')} />
  </g>
)

/** 窓の列 */
const windows = ({ xs, y, w = 14, h = 11, c }: { xs: number[]; y: number; w?: number; h?: number; c: Paint }) => (
  <g>
    {xs.map((x) => (
      <rect key={x} x={x} y={y} width={w} height={h} rx={2} fill={c('#bfdbfe')} />
    ))}
  </g>
)

/** 四角い通勤電車（ふつう・かいそく） */
const commuter = (c: Paint, stripe: string) => (
  <g>
    <rect x={8} y={16} width={144} height={44} rx={7} fill={c('#d1d5db')} />
    <rect x={8} y={44} width={144} height={6} fill={c(stripe)} />
    {windows({ xs: [16, 40, 64, 88, 112], y: 23, c: c })}
    <rect x={136} y={22} width={12} height={16} rx={2} fill={c('#1e3a8a')} />
    {wheel({ x: 26, c: c })}
    {wheel({ x: 46, c: c })}
    {wheel({ x: 114, c: c })}
    {wheel({ x: 134, c: c })}
  </g>
)

/** 鼻の長い 新幹線形 */
const bullet = (c: Paint, body: string, stripe: string, wheels = true) => (
  <g>
    <path d="M8 20 H104 Q150 26 156 58 H8 Z" fill={c(body)} />
    <path d="M8 46 H146 L150 51 H8 Z" fill={c(stripe)} />
    <path d="M112 24 Q132 28 140 38 L112 38 Z" fill={c('#1e293b')} />
    <rect x={14} y={27} width={88} height={9} rx={3} fill={c('#bfdbfe')} />
    {wheels && (
      <>
        {wheel({ x: 28, c: c })}
        {wheel({ x: 48, c: c })}
        {wheel({ x: 108, c: c })}
        {wheel({ x: 128, c: c })}
      </>
    )}
  </g>
)

export type Paint = (color: string) => string

export const ART: Record<string, (c: Paint) => ReactElement> = {
  futsu: (c) => commuter(c, '#2563eb'),
  kaisoku: (c) => commuter(c, '#f97316'),
  tokkyu: (c) => (
    <g>
      <path d="M8 18 H122 Q152 20 154 46 L154 60 H8 Z" fill={c('#f8fafc')} stroke={c('#cbd5e1')} />
      <rect x={8} y={44} width={146} height={7} fill={c('#dc2626')} />
      <rect x={14} y={25} width={100} height={11} rx={3} fill={c('#bfdbfe')} />
      <path d="M126 22 Q146 26 150 40 L126 40 Z" fill={c('#1e293b')} />
      {wheel({ x: 28, c: c })}
      {wheel({ x: 48, c: c })}
      {wheel({ x: 112, c: c })}
      {wheel({ x: 132, c: c })}
    </g>
  ),
  sl: (c) => (
    <g>
      <rect x={12} y={12} width={42} height={46} rx={3} fill={c('#111827')} />
      <rect x={18} y={18} width={14} height={12} rx={2} fill={c('#fde68a')} />
      <rect x={50} y={26} width={86} height={28} rx={12} fill={c('#1f2937')} />
      <rect x={112} y={8} width={12} height={20} fill={c('#111827')} />
      <rect x={110} y={6} width={16} height={5} fill={c('#111827')} />
      <circle cx={136} cy={40} r={8} fill={c('#374151')} />
      <path d="M136 54 L156 70 H128 Z" fill={c('#6b7280')} />
      <rect x={50} y={52} width={86} height={4} fill={c('#dc2626')} />
      {wheel({ x: 30, y: 64, r: 8, c: (x) => (x === '#1f2937' ? c('#dc2626') : c(x)) })}
      {wheel({ x: 70, y: 62, r: 11, c: (x) => (x === '#1f2937' ? c('#dc2626') : c(x)) })}
      {wheel({ x: 98, y: 62, r: 11, c: (x) => (x === '#1f2937' ? c('#dc2626') : c(x)) })}
    </g>
  ),
  shinkansen: (c) => bullet(c, '#f8fafc', '#1d4ed8'),
  kiiro: (c) => bullet(c, '#facc15', '#1e40af'),
  shindai: (c) => (
    <g>
      <rect x={8} y={14} width={144} height={46} rx={6} fill={c('#1e3a8a')} />
      <rect x={8} y={46} width={144} height={3} fill={c('#eab308')} />
      <rect x={8} y={52} width={144} height={3} fill={c('#eab308')} />
      {windows({ xs: [16, 36, 56, 76, 96, 116], y: 22, w: 12, h: 10, c: c })}
      <rect x={138} y={20} width={10} height={16} rx={2} fill={c('#0f172a')} />
      {wheel({ x: 26, c: c })}
      {wheel({ x: 46, c: c })}
      {wheel({ x: 114, c: c })}
      {wheel({ x: 134, c: c })}
    </g>
  ),
  linear: (c) => (
    <g>
      <path d="M8 22 H84 Q154 28 157 56 H8 Z" fill={c('#f8fafc')} stroke={c('#cbd5e1')} />
      <path d="M8 48 H150 L152 52 H8 Z" fill={c('#2563eb')} />
      <rect x={14} y={29} width={62} height={8} rx={3} fill={c('#bfdbfe')} />
      <path d="M96 27 Q118 30 126 38 L96 38 Z" fill={c('#1e293b')} />
      <rect x={4} y={62} width={152} height={8} rx={2} fill={c('#94a3b8')} />
    </g>
  ),
  'vehicle-fire': (c) => (
    <g>
      <rect x={8} y={22} width={100} height={38} rx={4} fill={c('#dc2626')} />
      <path d="M108 28 H136 Q150 30 152 44 V60 H108 Z" fill={c('#dc2626')} />
      <rect x={114} y={32} width={20} height={12} rx={2} fill={c('#bfdbfe')} />
      <rect x={8} y={44} width={144} height={4} fill={c('#f8fafc')} />
      <rect x={14} y={12} width={88} height={6} fill={c('#e5e7eb')} />
      {[22, 38, 54, 70, 86].map((x) => (
        <rect key={x} x={x} y={12} width={3} height={6} fill={c('#9ca3af')} />
      ))}
      <rect x={120} y={22} width={12} height={6} rx={2} fill={c('#f43f5e')} />
      {wheel({ x: 30, r: 9, c: c })}
      {wheel({ x: 56, r: 9, c: c })}
      {wheel({ x: 130, r: 9, c: c })}
    </g>
  ),
  'vehicle-ladder': (c) => (
    <g>
      <rect x={8} y={34} width={100} height={26} rx={4} fill={c('#dc2626')} />
      <path d="M108 28 H136 Q150 30 152 44 V60 H108 Z" fill={c('#dc2626')} />
      <rect x={114} y={32} width={20} height={12} rx={2} fill={c('#bfdbfe')} />
      <g transform="rotate(18 96 32)">
        <rect x={6} y={26} width={96} height={8} fill={c('#e5e7eb')} />
        {[14, 28, 42, 56, 70, 84].map((x) => (
          <rect key={x} x={x} y={26} width={3} height={8} fill={c('#6b7280')} />
        ))}
      </g>
      <rect x={88} y={26} width={14} height={10} fill={c('#374151')} />
      <rect x={120} y={22} width={12} height={6} rx={2} fill={c('#f43f5e')} />
      {wheel({ x: 28, r: 9, c: c })}
      {wheel({ x: 54, r: 9, c: c })}
      {wheel({ x: 130, r: 9, c: c })}
    </g>
  ),
  'vehicle-ambulance': (c) => (
    <g>
      <rect x={8} y={16} width={112} height={44} rx={6} fill={c('#f8fafc')} stroke={c('#cbd5e1')} />
      <path d="M120 28 H140 Q152 32 153 46 V60 H120 Z" fill={c('#f8fafc')} stroke={c('#cbd5e1')} />
      <rect x={124} y={32} width={18} height={12} rx={2} fill={c('#bfdbfe')} />
      <rect x={8} y={42} width={145} height={6} fill={c('#dc2626')} />
      <rect x={20} y={24} width={26} height={12} rx={2} fill={c('#bfdbfe')} />
      <rect x={100} y={10} width={18} height={6} rx={2} fill={c('#ef4444')} />
      {wheel({ x: 32, r: 9, c: c })}
      {wheel({ x: 132, r: 9, c: c })}
    </g>
  ),
  'vehicle-police': (c) => (
    <g>
      <path d="M10 46 Q12 38 26 36 L48 22 H104 L126 36 Q148 38 150 46 V56 H10 Z" fill={c('#f8fafc')} stroke={c('#cbd5e1')} />
      <path d="M10 44 H150 V58 Q150 60 146 60 H14 Q10 60 10 56 Z" fill={c('#111827')} />
      <path d="M54 26 H76 V36 H44 Z M82 26 H100 L114 36 H82 Z" fill={c('#bfdbfe')} />
      <rect x={66} y={14} width={28} height={7} rx={2} fill={c('#ef4444')} />
      {wheel({ x: 38, r: 10, c: c })}
      {wheel({ x: 122, r: 10, c: c })}
    </g>
  ),
  'vehicle-digger': (c) => (
    <g>
      <rect x={10} y={52} width={92} height={18} rx={9} fill={c('#374151')} />
      {[22, 40, 58, 76, 92].map((x) => (
        <circle key={x} cx={x} cy={61} r={5} fill={c('#6b7280')} />
      ))}
      <rect x={18} y={38} width={76} height={14} rx={2} fill={c('#facc15')} />
      <rect x={20} y={14} width={34} height={26} rx={3} fill={c('#facc15')} />
      <rect x={26} y={19} width={22} height={14} rx={2} fill={c('#bfdbfe')} />
      <path d="M86 40 L118 12 L124 18 L96 46 Z" fill={c('#eab308')} />
      <path d="M116 12 L148 40 L142 46 L112 20 Z" fill={c('#eab308')} />
      <path d="M140 38 L156 46 L150 64 L132 60 Z" fill={c('#4b5563')} />
    </g>
  ),
  'vehicle-crane': (c) => (
    <g>
      <rect x={8} y={44} width={144} height={14} rx={3} fill={c('#374151')} />
      <rect x={20} y={30} width={56} height={14} rx={2} fill={c('#facc15')} />
      <rect x={118} y={28} width={30} height={18} rx={3} fill={c('#facc15')} />
      <rect x={124} y={32} width={18} height={10} rx={2} fill={c('#bfdbfe')} />
      <path d="M40 34 L132 4 L134 10 L44 40 Z" fill={c('#eab308')} />
      <line x1={132} y1={8} x2={132} y2={30} stroke={c('#374151')} strokeWidth={2} />
      <path d="M128 30 Q132 38 136 30" fill="none" stroke={c('#374151')} strokeWidth={3} />
      {wheel({ x: 28, r: 8, c: c })}
      {wheel({ x: 48, r: 8, c: c })}
      {wheel({ x: 112, r: 8, c: c })}
      {wheel({ x: 134, r: 8, c: c })}
    </g>
  ),
}

export const hasVehicleArt = (id: string) => id in ART
