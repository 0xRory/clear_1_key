export const MAX_IMAGE_BYTES = 10 * 1024 * 1024 // 10 MiB（含邊界）
export const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const
export const ACCEPT_ATTR = ACCEPTED_TYPES.join(',')

export type ImageRejectReason = 'type' | 'size' | 'decode'

export const REJECT_MESSAGES: Record<ImageRejectReason, string> = {
  type: '格式不支援：請選擇 JPEG、PNG 或 WebP 圖片。',
  size: '照片太大：請選擇 10 MB 以內的圖片。',
  decode: '無法讀取這張照片，檔案可能已損毀，請換一張再試。',
}

/** 同步檢查：MIME 與大小。通過回傳 null */
export function checkImageFile(file: Pick<File, 'type' | 'size'>): ImageRejectReason | null {
  if (!(ACCEPTED_TYPES as readonly string[]).includes(file.type)) return 'type'
  if (file.size > MAX_IMAGE_BYTES) return 'size'
  return null
}

/** 嘗試在瀏覽器中解碼圖片；能顯示才算有效 */
export type DecodeImage = (url: string) => Promise<void>

export const decodeWithImageElement: DecodeImage = (url) =>
  new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      if (img.naturalWidth > 0 && img.naturalHeight > 0) resolve()
      else reject(new Error('empty image'))
    }
    img.onerror = () => reject(new Error('decode failed'))
    img.src = url
  })

export type LoadResult = { ok: true; url: string } | { ok: false; reason: ImageRejectReason }

/**
 * 驗證並建立預覽用 Object URL。
 * 失敗時會立即釋放 URL；成功時由呼叫端負責在更換、移除、離開時 revoke。
 */
export async function loadPreviewImage(file: File, decode: DecodeImage = decodeWithImageElement): Promise<LoadResult> {
  const reason = checkImageFile(file)
  if (reason) return { ok: false, reason }
  if (file.size === 0) return { ok: false, reason: 'decode' }
  const url = URL.createObjectURL(file)
  try {
    await decode(url)
    return { ok: true, url }
  } catch {
    URL.revokeObjectURL(url)
    return { ok: false, reason: 'decode' }
  }
}
