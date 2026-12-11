# 地図データの出典

アプリの日本地図（`src/maps/japanMap.ts`）は、次のデータを加工して作っています。

- 国土地理院「地球地図日本」（2016年）
  https://www.gsi.go.jp/kankyochiri/gm_jpn.html
- jpn-atlas（上のデータを TopoJSON にしたもの、BSD-3-Clause）
  https://github.com/sugi2000/jpn-atlas

加工した内容：都道府県の形を簡略化、沖縄本島を 1.6 倍にして九州の左下の枠に移動、小笠原・八丈島・奄美・先島諸島・大東諸島などの遠い島を省略。
作り直すときは `npm run build:map`（`scripts/build-japan-map.mjs`）。
