// Thin fetch wrapper. All requests go through the Vite dev proxy (/api -> API),
// or same-origin in production behind nginx.
export async function apiGet<T>(path: string): Promise<T> {
  const res = await fetch(path, { headers: { Accept: 'application/json' } })
  if (!res.ok) throw new Error(`Request failed: ${res.status} ${res.statusText}`)
  return res.json() as Promise<T>
}
