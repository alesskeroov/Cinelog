const IMAGE_BASE = 'https://image.tmdb.org/t/p'

function build(size: string, path: string | null | undefined): string | null {
  return path ? `${IMAGE_BASE}/${size}${path}` : null
}

export const posterUrl = (path: string | null | undefined) => build('w342', path)
export const backdropUrl = (path: string | null | undefined) => build('w1280', path)
export const profileUrl = (path: string | null | undefined) => build('w185', path)
