import type { OrcaWorkerApi } from 'orca/worker'
import {
  DEFAULT_RELAYS,
  deriveConsoleUrl,
  normalizeHttpsUrl,
  resolveActiveRelay,
  sanitizeRelays,
  slugifyRelayId,
  toPlainJson,
  type RelayEntry,
  type RelayHealth,
  type RelayState,
} from './relays'

const STORAGE_RELAYS_KEY = 'relays_v1'
const STORAGE_ACTIVE_KEY = 'active_relay_id_v1'
const STORAGE_HEALTH_KEY = 'relay_health_v1'

let api: OrcaWorkerApi | null = null
let state: RelayState = {
  relays: DEFAULT_RELAYS.map((r) => ({ ...r })),
  activeRelayId: DEFAULT_RELAYS[0].id,
  health: {},
}

async function loadState(orca: OrcaWorkerApi): Promise<RelayState> {
  let settingsRelays: unknown = null
  let settingsActive: unknown = null
  try {
    const res = await orca.host.call('settings.get', {})
    const s = (res as { settings?: Record<string, unknown> })?.settings ?? {}
    settingsRelays = s.relays
    settingsActive = s.activeRelayId
  } catch (err) {
    orca.log(`settings.get unavailable: ${String(err)}`)
  }

  let storedRelays: unknown = null
  let storedActive: unknown = null
  let storedHealth: Record<string, RelayHealth> = {}
  try {
    const r = await orca.host.call('storage.get', { key: STORAGE_RELAYS_KEY })
    storedRelays = (r as { value?: unknown })?.value ?? null
    const a = await orca.host.call('storage.get', { key: STORAGE_ACTIVE_KEY })
    storedActive = (a as { value?: unknown })?.value ?? null
    const h = await orca.host.call('storage.get', { key: STORAGE_HEALTH_KEY })
    const hv = (h as { value?: unknown })?.value
    if (hv && typeof hv === 'object' && !Array.isArray(hv)) {
      storedHealth = hv as Record<string, RelayHealth>
    }
  } catch (err) {
    orca.log(`storage.get unavailable: ${String(err)}`)
  }

  const relays = sanitizeRelays(storedRelays ?? settingsRelays ?? DEFAULT_RELAYS)
  const candidateActive =
    typeof storedActive === 'string' && storedActive.trim()
      ? storedActive.trim()
      : typeof settingsActive === 'string' && settingsActive.trim()
        ? settingsActive.trim()
        : relays[0].id
  const active = resolveActiveRelay(relays, candidateActive)

  state = {
    relays,
    activeRelayId: active.id,
    health: storedHealth,
  }
  return toPlainJson(state)
}

async function persistState(orca: OrcaWorkerApi): Promise<void> {
  try {
    const clean = toPlainJson(state)
    await orca.host.call('storage.set', { key: STORAGE_RELAYS_KEY, value: clean.relays })
    await orca.host.call('storage.set', { key: STORAGE_ACTIVE_KEY, value: clean.activeRelayId })
    await orca.host.call('storage.set', { key: STORAGE_HEALTH_KEY, value: clean.health })
  } catch (err) {
    orca.log(`storage.set failed: ${String(err)}`)
  }
  try {
    await orca.host.call('settings.set', { key: 'activeRelayId', value: state.activeRelayId })
    await orca.host.call('settings.set', {
      key: 'relays',
      value: JSON.stringify(state.relays, null, 2),
    })
  } catch (err) {
    orca.log(`settings.set failed: ${String(err)}`)
  }
}

async function syncStatusBar(orca: OrcaWorkerApi): Promise<void> {
  const active = resolveActiveRelay(state.relays, state.activeRelayId)
  const h = state.health[active.id]
  const tone = !h ? 'neutral' : h.ok ? 'success' : 'warning'
  const suffix = h ? (h.ok ? ` (${h.latencyMs}ms)` : ' (!)') : ''
  const label = `SSMCP: ${active.name}${suffix}`.slice(0, 64)
  const tooltip = `${active.name} — ${active.url} (click to switch relay)`.slice(0, 256)
  try {
    await orca.host.call('statusBar.update', {
      id: 'active-relay',
      text: label,
      icon: 'cloud',
      tone,
      tooltip,
      visible: true,
    })
  } catch (err) {
    orca.log(`statusBar.update skipped: ${String(err)}`)
  }
}

function broadcast(orca: OrcaWorkerApi): void {
  try {
    orca.panels.post('relays.changed', toPlainJson(state))
  } catch {
    // No open panels.
  }
}

async function probeRelay(relay: RelayEntry): Promise<RelayHealth> {
  const started = Date.now()
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 5000)
  try {
    const resp = await fetch(relay.url, {
      method: 'GET',
      redirect: 'manual',
      signal: controller.signal,
      headers: { Accept: 'application/json, text/event-stream' },
    })
    const latencyMs = Math.max(1, Date.now() - started)
    const ok = resp.status >= 200 && resp.status < 500
    const health: RelayHealth = {
      relayId: relay.id,
      ok,
      status: resp.status,
      latencyMs,
      checkedAt: Date.now(),
    }
    if (!ok) health.error = `HTTP ${resp.status}`
    return toPlainJson(health)
  } catch (err) {
    const latencyMs = Math.max(1, Date.now() - started)
    return {
      relayId: relay.id,
      ok: false,
      status: null,
      latencyMs,
      checkedAt: Date.now(),
      error: err instanceof Error ? err.message : String(err),
    }
  } finally {
    clearTimeout(timer)
  }
}

async function selectRelay(orca: OrcaWorkerApi, id: string, notify = false): Promise<RelayState> {
  const target = state.relays.find((r) => r.id === id)
  if (!target) {
    throw new Error(`Unknown relay id: ${id}`)
  }
  state = { ...state, activeRelayId: target.id }
  await persistState(orca)
  await syncStatusBar(orca)
  broadcast(orca)
  if (notify) {
    try {
      await orca.host.call('notifications.show', {
        title: `SSMCP Relay: ${target.name}`,
        body: target.url,
      })
    } catch {
      // Optional notification permission.
    }
  }
  return toPlainJson(state)
}

export default async function activate(orca: OrcaWorkerApi) {
  api = orca
  await loadState(orca)
  await syncStatusBar(orca)

  orca.panels.handle('relays.getState', async () => {
    await loadState(orca)
    await syncStatusBar(orca)
    return toPlainJson(state)
  })

  orca.panels.handle('relays.select', async (input: unknown) => {
    const id = typeof (input as { id?: unknown })?.id === 'string' ? (input as { id: string }).id : ''
    return selectRelay(orca, id, false)
  })

  orca.panels.handle('relays.add', async (input: unknown) => {
    const payload = (input ?? {}) as { name?: unknown; url?: unknown; consoleUrl?: unknown }
    const name = typeof payload.name === 'string' ? payload.name.trim() : ''
    const url = typeof payload.url === 'string' ? normalizeHttpsUrl(payload.url) : null
    if (!name) throw new Error('Relay name is required.')
    if (!url) throw new Error('Relay URL must be a valid https:// (or localhost http://) URL.')
    const consoleUrl =
      typeof payload.consoleUrl === 'string' && payload.consoleUrl.trim()
        ? normalizeHttpsUrl(payload.consoleUrl)
        : deriveConsoleUrl(url)
    if (!consoleUrl) throw new Error('Console URL must be a valid https:// URL.')

    const baseId = slugifyRelayId(name)
    let id = baseId
    let n = 2
    while (state.relays.some((r) => r.id === id)) {
      id = `${baseId}-${n++}`
    }

    const entry: RelayEntry = {
      id,
      name: name.slice(0, 64),
      url,
      consoleUrl,
      builtin: false,
    }
    state = {
      ...state,
      relays: [...state.relays, entry],
      activeRelayId: entry.id,
    }
    await persistState(orca)
    await syncStatusBar(orca)
    broadcast(orca)
    return toPlainJson(state)
  })

  orca.panels.handle('relays.remove', async (input: unknown) => {
    const id = typeof (input as { id?: unknown })?.id === 'string' ? (input as { id: string }).id : ''
    if (state.relays.length <= 1) {
      throw new Error('At least one relay must remain configured.')
    }
    const nextRelays = state.relays.filter((r) => r.id !== id)
    if (nextRelays.length === state.relays.length) {
      return toPlainJson(state)
    }
    const nextHealth = { ...state.health }
    delete nextHealth[id]
    const nextActive = resolveActiveRelay(nextRelays, state.activeRelayId).id
    state = {
      relays: nextRelays,
      activeRelayId: nextActive,
      health: nextHealth,
    }
    await persistState(orca)
    await syncStatusBar(orca)
    broadcast(orca)
    return toPlainJson(state)
  })

  orca.panels.handle('relays.resetDefaults', async () => {
    state = {
      relays: DEFAULT_RELAYS.map((r) => ({ ...r })),
      activeRelayId: DEFAULT_RELAYS[0].id,
      health: {},
    }
    await persistState(orca)
    await syncStatusBar(orca)
    broadcast(orca)
    return toPlainJson(state)
  })

  orca.panels.handle('relays.checkHealth', async (input: unknown) => {
    const targetId =
      typeof (input as { id?: unknown })?.id === 'string' ? (input as { id: string }).id : null
    const targets = targetId
      ? state.relays.filter((r) => r.id === targetId)
      : state.relays
    const results = await Promise.all(targets.map((r) => probeRelay(r)))
    const nextHealth = { ...state.health }
    for (const h of results) {
      nextHealth[h.relayId] = h
    }
    state = { ...state, health: nextHealth }
    await persistState(orca)
    await syncStatusBar(orca)
    broadcast(orca)
    return toPlainJson(state)
  })

  orca.commands.register('ssmcp.switchNextRelay', async () => {
    await loadState(orca)
    if (state.relays.length === 0) return { ok: false }
    const idx = state.relays.findIndex((r) => r.id === state.activeRelayId)
    const next = state.relays[(idx + 1) % state.relays.length]
    await selectRelay(orca, next.id, true)
    return { activeRelayId: next.id, name: next.name, url: next.url }
  })

  orca.commands.register('ssmcp.checkHealth', async () => {
    await loadState(orca)
    const active = resolveActiveRelay(state.relays, state.activeRelayId)
    const health = await probeRelay(active)
    state = { ...state, health: { ...state.health, [active.id]: health } }
    await persistState(orca)
    await syncStatusBar(orca)
    broadcast(orca)
    try {
      await orca.host.call('notifications.show', {
        title: `SSMCP Health: ${active.name}`,
        body: health.ok
          ? `Reachable (${health.latencyMs} ms, HTTP ${health.status})`
          : `Unreachable: ${health.error ?? 'unknown error'}`,
      })
    } catch {
      // Optional notification permission.
    }
    return toPlainJson(health)
  })
}

export async function deactivate() {
  api = null
}
