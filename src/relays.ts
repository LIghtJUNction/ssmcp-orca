export interface RelayEntry {
  id: string
  name: string
  url: string
  consoleUrl?: string
  mcpServer?: string
  builtin?: boolean
}

export interface RelayHealth {
  relayId: string
  ok: boolean
  status: number | null
  latencyMs: number
  checkedAt: number
  error?: string
}

export interface RelayState {
  relays: RelayEntry[]
  activeRelayId: string
  health: Record<string, RelayHealth>
}

export const DEFAULT_RELAYS: RelayEntry[] = [
  {
    id: 'primary',
    name: 'SSMCP Primary',
    url: 'https://ssmcp.lmm.best/mcp',
    consoleUrl: 'https://ssmcp.lmm.best/account/mounts',
    mcpServer: 'ssmcp',
    builtin: true,
  },
  {
    id: 'lmm-api',
    name: 'LMM API Hosted',
    url: 'https://api.lmm.best/mcp',
    consoleUrl: 'https://api.lmm.best/ssmcp/mounts',
    mcpServer: 'ssmcp-api',
    builtin: true,
  },
]

export function slugifyRelayId(raw: string): string {
  const slug = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
  return slug || 'custom-relay'
}

export function normalizeHttpsUrl(raw: string): string | null {
  const trimmed = raw.trim()
  if (!trimmed) return null
  try {
    const parsed = new URL(trimmed)
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null
    if (parsed.protocol === 'http:' && !['127.0.0.1', 'localhost', '::1'].includes(parsed.hostname)) {
      return null
    }
    return parsed.toString().replace(/\/+$/, '')
  } catch {
    return null
  }
}

export function deriveConsoleUrl(mcpUrl: string): string {
  try {
    const parsed = new URL(mcpUrl)
    return `${parsed.origin}/account/mounts`
  } catch {
    return mcpUrl
  }
}

export function sanitizeRelays(input: unknown): RelayEntry[] {
  let list: unknown[] = []
  if (typeof input === 'string') {
    try {
      const parsed = JSON.parse(input)
      if (Array.isArray(parsed)) list = parsed
    } catch {
      list = []
    }
  } else if (Array.isArray(input)) {
    list = input
  }

  const seen = new Set<string>()
  const out: RelayEntry[] = []
  for (const item of list) {
    if (!item || typeof item !== 'object') continue
    const rec = item as Record<string, unknown>
    const url = typeof rec.url === 'string' ? normalizeHttpsUrl(rec.url) : null
    if (!url) continue
    const name =
      typeof rec.name === 'string' && rec.name.trim()
        ? rec.name.trim().slice(0, 64)
        : new URL(url).host
    const rawId = typeof rec.id === 'string' && rec.id.trim() ? rec.id : name
    const id = slugifyRelayId(rawId)
    if (seen.has(id)) continue
    seen.add(id)
    const consoleUrl =
      typeof rec.consoleUrl === 'string' ? normalizeHttpsUrl(rec.consoleUrl) ?? undefined : undefined
    const mcpServer =
      typeof rec.mcpServer === 'string' && rec.mcpServer.trim()
        ? rec.mcpServer.trim().slice(0, 64)
        : undefined
    const entry: RelayEntry = {
      id,
      name,
      url,
      consoleUrl: consoleUrl ?? deriveConsoleUrl(url),
      builtin: rec.builtin === true,
    }
    if (mcpServer) entry.mcpServer = mcpServer
    out.push(entry)
  }
  return out.length > 0 ? out : DEFAULT_RELAYS.map((r) => ({ ...r }))
}

export function resolveActiveRelay(relays: RelayEntry[], activeRelayId: string): RelayEntry {
  return relays.find((r) => r.id === activeRelayId) ?? relays[0] ?? DEFAULT_RELAYS[0]
}

export function toPlainJson<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}
