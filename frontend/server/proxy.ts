// Cloudflare Pages Functions üçün ortaq proxy: /api, /hubs, /uploads sorğularını Render-dəki API-yə ötürür.
// Brauzer üçün hər şey eyni ünvandır (*.pages.dev) — refresh cookie (SameSite=Lax) və SignalR CORS-suz işləyir.

export interface Env {
  API_ORIGIN: string
  PROXY_SECRET?: string
}

export async function proxyToApi({ request, env }: { request: Request; env: Env }): Promise<Response> {
  const url = new URL(request.url)
  const target = new URL(url.pathname + url.search, env.API_ORIGIN)

  const headers = new Headers(request.headers)
  // Real istifadəçi IP-si (API-dəki IP limitləri üçün); gizli açar olmadan API buna inanmır
  const clientIp = request.headers.get('CF-Connecting-IP')
  if (clientIp) headers.set('X-Client-IP', clientIp)
  if (env.PROXY_SECRET) headers.set('X-Proxy-Secret', env.PROXY_SECRET)
  else headers.delete('X-Proxy-Secret')

  // WebSocket (SignalR) Upgrade başlığı da daxil olmaqla sorğunu olduğu kimi ötürürük
  return fetch(new Request(target, { method: request.method, headers, body: request.body, redirect: 'manual' }))
}
