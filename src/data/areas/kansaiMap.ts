// ホームの 関西の かんたん路線図。地理に「だいたい」合わせた座標（京都が右上、大阪が下、神戸・姫路が左）
export type RouteLabel = { stationId: string; at: [number, number]; side?: 'above' | 'below' | 'left' | 'right' | 'above-left' }
export type Route = { lineId: string; points: [number, number][]; labels: RouteLabel[]; buttonAt: [number, number] }

const P = {
  jrKyoto: [800, 90], shinOsaka: [540, 420], osaka: [520, 470], jrBend: [660, 320], takatsuki: [720, 270],
  umeda: [575, 495], hankyuBend: [720, 360], takatsukishi: [775, 312], minamiIbaraki: [695, 392], katsura: [870, 205], kawaramachi: [950, 150],
} satisfies Record<string, [number, number]>

export const kansaiRouteMap: { viewBox: [number, number, number, number]; routes: Route[] } = {
  viewBox: [0, 0, 1000, 560],
  routes: [
    {
      lineId: 'jr-kyoto',
      points: [P.osaka, P.shinOsaka, [600, 370], P.jrBend, P.takatsuki, [760, 200], [790, 140], P.jrKyoto],
      labels: [
        { stationId: 'jr-kyoto.kyoto', at: P.jrKyoto, side: 'above' },
        { stationId: 'jr-kyoto.takatsuki', at: P.takatsuki, side: 'right' },
        { stationId: 'jr-kyoto.osaka', at: P.osaka, side: 'left' },
      ],
      buttonAt: [620, 140],
    },
    {
      lineId: 'hankyu-kyoto',
      points: [P.umeda, [595, 462], [635, 432], P.minamiIbaraki, P.hankyuBend, P.takatsukishi, [820, 262], P.katsura, [905, 168], P.kawaramachi],
      labels: [
        { stationId: 'hankyu-kyoto.kyoto-kawaramachi', at: P.kawaramachi, side: 'above-left' },
        { stationId: 'hankyu-kyoto.katsura', at: P.katsura, side: 'right' },
        { stationId: 'hankyu-kyoto.takatsukishi', at: P.takatsukishi, side: 'left' },
        { stationId: 'hankyu-kyoto.osaka-umeda', at: P.umeda, side: 'right' },
      ],
      buttonAt: [880, 330],
    },
    {
      lineId: 'osaka-monorail',
      points: [[380, 300], [420, 290], [500, 262], [600, 282], [662, 350], P.minamiIbaraki, [712, 430], [740, 495], [775, 525]],
      labels: [
        { stationId: 'osaka-monorail.osaka-airport', at: [380, 300], side: 'above' },
        { stationId: 'osaka-monorail.senri-chuo', at: [500, 262], side: 'above' },
        { stationId: 'osaka-monorail.minami-ibaraki', at: P.minamiIbaraki, side: 'left' },
        { stationId: 'osaka-monorail.kadomashi', at: [775, 525], side: 'right' },
      ],
      buttonAt: [290, 200],
    },
    {
      lineId: 'shinkansen',
      points: [P.jrKyoto, [770, 120], [620, 330], P.shinOsaka, [400, 425], [290, 440], [170, 450], [70, 460]],
      labels: [
        { stationId: 'shinkansen.kyoto', at: P.jrKyoto, side: 'above' },
        { stationId: 'shinkansen.shin-osaka', at: P.shinOsaka, side: 'left' },
        { stationId: 'shinkansen.shin-kobe', at: [400, 425], side: 'below' },
        { stationId: 'shinkansen.nishi-akashi', at: [290, 440], side: 'above' },
        { stationId: 'shinkansen.himeji', at: [170, 450], side: 'below' },
        { stationId: 'shinkansen.aioi', at: [70, 460], side: 'above' },
      ],
      buttonAt: [200, 360],
    },
  ],
}
