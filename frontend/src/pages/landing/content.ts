/** Ana səhifə və giriş ekranlarının sabit məzmunu (TMDB yolları əl ilə seçilib — backend sorğusu lazım deyil). */
export type Film = { name: string; year: number; posterPath: string; backdropPath: string }

/** Hero söhbətində Fidanın göndərdiyi film */
export const HERO_FILM: Film = {
  name: 'Arrival', year: 2016, posterPath: '/x2FJsf1ElAgr63Y3PNPtJrcmpoe.jpg', backdropPath: '/8MUZz7oPXQftFTslZpRP3CVMOoq.jpg',
}

/** Giriş/qeydiyyat panelində növbə ilə dəyişən kino kadrları */
export const CINEMA_FILMS: Film[] = [
  { name: 'Arrival', year: 2016, posterPath: '/pEzNVQfdzYDzVK0XqxERIw2x2se.jpg', backdropPath: '/8MUZz7oPXQftFTslZpRP3CVMOoq.jpg' },
  { name: 'Dune: Part Two', year: 2024, posterPath: '/6izwz7rsy95ARzTR3poZ8H6c5pp.jpg', backdropPath: '/l6b9YZEokZl1nt7q0pprrur6btG.jpg' },
  { name: 'Interstellar', year: 2014, posterPath: '/yQvGrMoipbRoddT0ZR8tPoR7NfX.jpg', backdropPath: '/8sNiAPPYU14PUepFNeSNGUTiHW.jpg' },
  { name: 'Blade Runner 2049', year: 2017, posterPath: '/gajva2L0rPYkEWjzgFlBXCAVBE5.jpg', backdropPath: '/gNdLJU9TxrpGx4dkZidjys3fyy0.jpg' },
  { name: 'Parasite', year: 2019, posterPath: '/7IiTTgloJzvGI1TAYymCfbfl3vT.jpg', backdropPath: '/hiKmpZMGZsrkA3cdce8a7Dpos1j.jpg' },
  { name: 'Mad Max: Fury Road', year: 2015, posterPath: '/ulcAi4dKpAjHwYGS08vNyx9H6I9.jpg', backdropPath: '/uT895WNwm0aIJRtGizcQhrejWUo.jpg' },
]

/** "Haqqımda" bölməsindəki sevimli filmlər — yer tutucu, öz filmlərinlə dəyiş */
export const FAVORITE_FILMS: Film[] = CINEMA_FILMS.slice(0, 4)

/** Boş sətir → düymə göstərilmir. Məs. github: 'https://github.com/...', contact: 'mailto:...' */
export const ABOUT_LINKS: { github: string; contact: string } = { github: '', contact: '' }

/** null → çərçivədə böyük 👋 göstərilir */
export const ABOUT_PHOTO_URL: string | null = null
