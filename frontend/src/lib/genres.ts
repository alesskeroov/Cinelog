import type { TFunction } from 'i18next'
import { currentLanguage } from '@/i18n'

// TMDB janr Id-ləri. Film və serialın janr siyahıları fərqlidir (məs. serialda "Döyüş və macəra" birdir).
const MOVIE = [28, 12, 16, 35, 80, 99, 18, 10751, 14, 36, 27, 10402, 9648, 10749, 878, 10770, 53, 10752, 37]
const TV = [10759, 16, 35, 80, 99, 18, 10751, 10762, 9648, 10763, 10764, 10765, 10766, 10767, 10768, 37]

/** Seçilmiş növün janrları, Azərbaycan dilində əlifba sırası ilə. */
export function genreOptions(type: 'movie' | 'tv', t: TFunction) {
  return (type === 'movie' ? MOVIE : TV)
    .map(id => ({ id, name: t(`title.genres.${id}`) }))
    .sort((a, b) => a.name.localeCompare(b.name, currentLanguage()))
}

export const isGenreOf = (type: 'movie' | 'tv', id: number) => (type === 'movie' ? MOVIE : TV).includes(id)
