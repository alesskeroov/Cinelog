import type { components } from './schema'

// Backend OpenAPI sxemindən avtomatik yaradılan tiplərin qısa adları
type S = components['schemas']
export type AuthResponse = S['AuthResponse']
export type UserDto = S['UserDto']
export type LoginRequest = S['LoginRequest']
export type RegisterRequest = S['RegisterRequest']
export type TitleDto = S['TitleDto']
export type TitleSummaryDto = S['TitleSummaryDto']
export type LogDto = S['LogDto']
export type MyLogDto = S['MyLogDto']
export type CreateLogRequest = S['CreateLogRequest']
export type UpdateLogRequest = S['UpdateLogRequest']
