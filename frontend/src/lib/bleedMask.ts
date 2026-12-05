import type { CSSProperties } from 'react'

// Aşağıya uzun solma + yanlarda yumşaq kənar; ikisinin kəsişməsi (intersect) maska olur
const MASK =
  'linear-gradient(to bottom, #000 30%, transparent 100%), linear-gradient(to right, transparent, #000 10%, #000 90%, transparent)'

/** Banner kart kimi kəsilməsin: aşağı və yanlara doğru tam şəffaflığa solub səhifəyə qarışsın. */
export const bleedMask: CSSProperties = {
  maskImage: MASK,
  WebkitMaskImage: MASK,
  maskComposite: 'intersect',
  WebkitMaskComposite: 'source-in',
}
