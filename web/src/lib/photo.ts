/** The longest side a reference photo is stored at. Plenty for a phone or a printed card. */
export const PHOTO_MAX_EDGE = 1600

/** Scales (width, height) down so the longer side fits `max`. Never scales up. */
export function fitWithin(width: number, height: number, max = PHOTO_MAX_EDGE) {
  const scale = Math.min(1, max / Math.max(width, height))
  return { width: Math.round(width * scale), height: Math.round(height * scale) }
}

/**
 * Shrinks a photo to a JPEG of at most PHOTO_MAX_EDGE px and returns it as
 * base64 (no data: prefix), ready for setRecipePhoto. Re-encoding also drops
 * the camera's metadata, location included. Rejects when the browser can't
 * read the file (e.g. HEIC outside Safari).
 */
export async function shrinkPhoto(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file)
  const { width, height } = fitWithin(bitmap.width, bitmap.height)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, width, height)
  bitmap.close()
  const dataUrl = canvas.toDataURL('image/jpeg', 0.85)
  return dataUrl.slice(dataUrl.indexOf(',') + 1)
}
