/**
 * Seçilmiş şəkli brauzerdə mərkəzdən kvadrat kəsib kiçildir (256×256, WebP).
 * Beləcə serverə həmişə kiçik, eyni formatlı fayl gedir (1 MB limitindən xeyli az).
 */
export async function toSquareImage(file: File, size = 256): Promise<Blob> {
  const bitmap = await createImageBitmap(file)
  const side = Math.min(bitmap.width, bitmap.height)
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Canvas dəstəklənmir.')
  context.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side, 0, 0, size, size)
  bitmap.close()

  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/webp', 0.9))
  if (blob?.type === 'image/webp') return blob
  // Köhnə brauzer WebP yaratmırsa — JPEG
  return await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(b => (b ? resolve(b) : reject(new Error('Şəkil hazırlanmadı.'))), 'image/jpeg', 0.9))
}
