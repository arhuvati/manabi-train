import { parseRuby } from '../domain/ruby'

/** {漢字|よみ} の記法を、漢字の上に小さく よみを出して表示する */
export function RubyText(props: { text: string; className?: string }) {
  return (
    <span className={props.className}>
      {parseRuby(props.text).map((seg, i) =>
        seg.ruby ? (
          <ruby key={i}>
            {seg.text}
            <rt>{seg.ruby}</rt>
          </ruby>
        ) : (
          <span key={i}>{seg.text}</span>
        ),
      )}
    </span>
  )
}
