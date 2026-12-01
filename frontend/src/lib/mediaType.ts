/** API JSON-da gələn ad ("Movie" / "TvShow"). */
export type ApiMediaType = 'Movie' | 'TvShow'
/** İdxal route-undakı ad: /api/titles/tmdb/{movie|tv}/{id}. */
export type RouteMediaType = 'movie' | 'tv'

export function toRouteMediaType(type: ApiMediaType): RouteMediaType {
  return type === 'Movie' ? 'movie' : 'tv'
}
