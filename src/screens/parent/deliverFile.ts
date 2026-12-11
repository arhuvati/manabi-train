/** 共有シートに 必要な ところだけ（テストで 差しかえる） */
export type ShareTarget = {
  canShare?: (data: ShareData) => boolean
  share?: (data: ShareData) => Promise<void>
}

/**
 * 端末の 共有シート（iPad なら「ファイルに保存」など）で 渡す。
 * 共有できない 端末や、共有が 失敗したときは ダウンロードに 切りかえる。
 */
export async function deliverFile(
  file: File,
  nav: ShareTarget,
  download: (file: File) => void,
): Promise<'shared' | 'cancelled' | 'downloaded'> {
  if (nav.share && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file] })
      return 'shared'
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return 'cancelled'
    }
  }
  download(file)
  return 'downloaded'
}
