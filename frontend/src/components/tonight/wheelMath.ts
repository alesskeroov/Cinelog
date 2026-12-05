import type { TonightCandidateDto } from '@/api/types'

// Çarxın həndəsəsi: dilim i yuxarıdan saat əqrəbi istiqamətində [i·s, (i+1)·s] dərəcədədir (s = 360/count).
// Çarx R dərəcə fırlananda, göstəricinin (yuxarıda) altında çarxın öz -R bucağı olur.

const mod360 = (deg: number) => ((deg % 360) + 360) % 360

/** Göstəricinin altındakı dilimin indeksi. */
export function indexAtPointer(rotation: number, count: number): number {
  return Math.floor(mod360(-rotation) / (360 / count)) % count
}

/**
 * `index` dilimini göstəricinin altına gətirən yeni bucaq. Həmişə irəli fırlanır (ən azı `turns` dövrə),
 * `jitter` (-0.3..0.3) dilimin ortasından sürüşdürür ki, həmişə düz ortada dayanmasın.
 */
export function targetRotation(current: number, index: number, count: number, jitter: number, turns = 5): number {
  const target = mod360(-(index + 0.5 + jitter) * (360 / count))
  return current + turns * 360 + mod360(target - mod360(current))
}

/** Namizədin sabit açarı: bazadakı Id, yoxdursa TMDB Id-si (populyar pillə). */
export const candidateKey = (c: TonightCandidateDto) => c.titleId ?? `tmdb:${c.mediaType}:${c.tmdbId}`
